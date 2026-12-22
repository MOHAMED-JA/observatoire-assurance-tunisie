"""Lois de finances : découpage en articles, articles qui touchent l'assurance, comparaison d'une loi à l'autre.

Le texte vient du PDF publié par le ministère des Finances (lignes rendues par `textes.pdf_pages`, en-têtes de
page retirés). Un article commence par « الفصل N » (ou « الفصل الأول ») en début de ligne ; une mention
« الفصل N من … » au fil du texte est un renvoi, pas un article. Les numéros se suivent : une ligne « الفصل N »
n'ouvre un article que si N suit le numéro précédent, ce qui écarte les renvois tombés en début de ligne. La loi
s'arrête à la formule de signature (« تونس في … ») : ce qui suit (arrêté de répartition des crédits, tableaux)
n'en fait pas partie. Les lignes sans ponctuation finale juste avant un article sont son intitulé (et, s'il y a
lieu, l'axe ou le titre de la loi qui commence).

Un article « touche l'assurance » s'il contient une expression précise de la liste `ASSURANCE` (« شركات
التأمين », « إعادة التأمين », fonds de garantie des victimes des accidents de la circulation…) : le mot
« تأمين » seul veut aussi dire « garantir, assurer l'approvisionnement » et ne suffit pas.

La comparaison rapproche chaque article de la loi la plus récente de celui de la loi précédente dont le texte est
le plus proche (mots communs, chiffres neutralisés pour que « 2025 » et « 2026 » se ressemblent) ; à défaut, d'un
article qui modifie la même disposition (même article du même code ou de la même loi). C'est un rapprochement
automatique, signalé comme tel : il ne dit pas qu'une mesure est reconduite à l'identique.

Les lois 2020 à 2024 sont lues dans l'édition française du JORT : mêmes règles, avec « Art. N - » (« Article
premier ») et « Tunis, le … ». Un « Article N : » écrit en toutes lettres est un texte cité, pas un article de la loi,
sauf si aucun « Art. N » n'existe (article 40 de la loi 2021)."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass, field
from typing import Any

from oat import textes

LF_VERSION = 4
SEUIL_PROCHE = 0.6     # mots communs (Jaccard) : texte presque identique
SEUIL_VOISIN = 0.35    # texte voisin : même sujet, rédaction différente

_TATWEEL = "ـ"
_HEAD = re.compile(r"^\s*الـ*فـ*صـ*ل\s+(الأول|\d{1,3})\s*(مكرر)?\s*[ـ\-–]?\s*(.*)$")
_END = re.compile(r"^\s*تونس\s+في\s+\d")
_HEAD_FR = re.compile(r"^\s*(?:Article\s+(?:premier|permier|1\s*er)|Art\.?\s*(\d{1,3}))(?!\s*(?:bis|ter|\())\s*"
                      r"[-–—:.]?\s*(.*)$", re.I)
_HEAD_FR_LONG = re.compile(r"^\s*Article\s+(\d{1,3})\s*[-–—:.]\s*(.*)$", re.I)
_END_FR = re.compile(r"^\s*Tunis,\s+le\s+\d")
_JORT_FR = re.compile(r"Journal\s+Officiel\s+de\s+la\s+R[ée]publique\s+Tunisienne\s+[—–-]", re.I)
_PARTIE = re.compile(r"^\s*(المحور|العنوان|الباب|القسم|الجزء)\s")
_PUNCT_END = re.compile(r"[.:؛!؟،,;]\W{0,3}$")
_ARABIC_PAREN = re.compile(r"(^|\s)(\d{1,2})\(")

# (code, expression arabe, expression française, libellé FR, libellé AR)
ASSURANCE: tuple[tuple[str, str, str, str, str], ...] = (
    ("entreprises", r"(?:مؤسس\S*|شركات?|منشآت)\s+(?:ال)?تأمين|التأمينات\s+التعاونية|تعاونيات\s+التأمين",
     r"(?:entreprises?|soci[ée]t[ée]s?|compagnies?)\s+d'assurances?|mutuelles?\s+d'assurances?",
     "Entreprises d'assurance", "مؤسسات التأمين"),
    ("contrats", r"عقو?د\s+(?:ال)?تأمين|أقساط\s+(?:ال)?تأمين|معاليم\s+(?:ال)?تأمين",
     r"contrats?\s+d'assurances?|primes?\s+d'assurances?|contribution\s+des\s+assur[ée]s",
     "Contrats et primes d'assurance", "عقود وأقساط التأمين"),
    ("reassurance", r"إعادة\s+(?:ال)?تأمين", r"r[ée]assurance", "Réassurance", "إعادة التأمين"),
    ("takaful", r"(?:ال)?تأمين\s+التكافلي|صناديق\s+المشتركين|تكافل", r"takaful|assurance\s+islamique",
     "Assurance takaful", "التأمين التكافلي"),
    ("vie", r"(?:ال)?تأمين\s+على\s+الحياة", r"assurances?[\s-]+vie", "Assurance vie", "التأمين على الحياة"),
    ("auto", r"ضمان\s+ضحايا\s+حوادث\s+المرور|تأمين\s+المسؤولية\s+المدنية|(?:ال)?تأمين\s+الحدودي",
     r"victimes\s+des\s+accidents\s+de\s+la\s+circulation|responsabilit[ée]\s+civile|assurance\s+fronti[èe]re",
     "Automobile et fonds de garantie (FGVAC)", "السيارات وصندوق ضمان ضحايا حوادث المرور"),
    ("controle", r"مجلة\s+التأمين|الهيئة\s+العامة\s+للتأمين|وسطاء\s+(?:ال)?تأمين",
     r"code\s+des\s+assurances|comit[ée]\s+g[ée]n[ée]ral\s+des\s+assurances|interm[ée]diaires?\s+d'assurances?",
     "Code des assurances et contrôle", "مجلة التأمين والرقابة"),
    ("social", r"(?:ال)?تأمين\s+على\s+(?:المرض|فقدان\s+مواطن\s+الشغل|الفقدان)",
     r"assurance[\s-]+(?:maladie|ch[ôo]mage|perte\s+d'emploi)",
     "Assurance maladie et perte d'emploi (régimes sociaux)", "التأمين على المرض وفقدان الشغل"),
)

# Textes que les articles modifient : (clé, expression arabe, libellé FR)
_CODES: tuple[tuple[str, str, str], ...] = (
    ("irpp_is", r"مجلة\s+الضريبة\s+على\s+دخل", "Code de l'IRPP et de l'IS"),
    ("tva", r"مجلة\s+الأداء\s+على\s+القيمة\s+المضافة", "Code de la TVA"),
    ("enregistrement", r"مجلة\s+معاليم\s+التسجيل", "Code des droits d'enregistrement et de timbre"),
    ("cdpf", r"مجلة\s+الحقوق\s+والإجراءات\s+الجبائية", "Code des droits et procédures fiscaux"),
    ("fiscalite_locale", r"مجلة\s+الجباية\s+المحلية", "Code de la fiscalité locale"),
    ("douanes", r"مجلة\s+الديوانة", "Code des douanes"),
    ("assurances", r"مجلة\s+التأمين", "Code des assurances"),
    ("comptabilite_publique", r"مجلة\s+المحاسبة\s+العمومية", "Code de la comptabilité publique"),
    ("investissement", r"قانون\s+الاستثمار", "Loi sur l'investissement"),
)
# la cible est lue sans être consommée (lookahead) : deux renvois rapprochés sont tous deux trouvés
_ART_OF = re.compile(r"الفصل\s+(\d{1,4})\s*(مكرر|ثالثا|رابعا|خامسا|سادسا)?\s*(?:\(\S+\)\s*)?من\s+(?=(.{0,90}))")
# (clé, expression française) : mêmes textes que `_CODES`, tels que les cite l'édition française du JORT
_CODES_FR: tuple[tuple[str, str], ...] = (
    ("irpp_is", r"code de l'imp[ôo]t sur le revenu"), ("tva", r"code de la taxe sur la valeur ajout[ée]e"),
    ("enregistrement", r"code des droits d'enregistrement"), ("cdpf", r"code des droits et proc[ée]dures fiscaux"),
    ("fiscalite_locale", r"code de la fiscalit[ée] locale"), ("douanes", r"code des douanes"),
    ("assurances", r"code des assurances"), ("comptabilite_publique", r"code de la comptabilit[ée] publique"),
)
_ART_OF_FR = re.compile(r"l'article\s+(\d{1,4})\s*(bis|ter|quater|quinquies|sexies|septies|octies|nonies|decies)?\s+"
                        r"(?:du|de\s+la|de)\s+(?=(.{0,60}))", re.I)
_LAW_FR = re.compile(r"^(loi(?:\s+organique)?|d[ée]cret-loi|d[ée]cret)\b[^\d]{0,30}?n\s*°\s*"
                     r"(\d{2,4})\s*-\s*(\d{1,4})", re.I)
_LAW = re.compile(r"^(?:ال)?(قانون(?:\s+الأساسي)?|مرسوم|أمر)\s+عدد\s+(\d{1,4})\s+لسنة\s+(\d{4})")


@dataclass
class Article:
    n: int
    texte: str
    titre: str = ""
    partie: str = ""
    assurance: list[str] = field(default_factory=list)
    cibles: list[str] = field(default_factory=list)

    def as_json(self) -> dict[str, Any]:
        return {"n": self.n, "titre": self.titre, "partie": self.partie, "texte": self.texte,
                "assurance": self.assurance, "cibles": self.cibles}


def _norm_line(s: str) -> str:
    s = unicodedata.normalize("NFKC", s).replace(_TATWEEL + " ", " ")
    s = "".join(ch for ch in s if not 0xE000 <= ord(ch) <= 0xF8FF)
    # « 1( » en tête d'alinéa arabe : la parenthèse est inversée par l'extraction
    return _ARABIC_PAREN.sub(lambda m: f"{m.group(1)}{m.group(2)})", s).strip()


def _split_heading(lines: list[str]) -> tuple[list[str], str, str]:
    """Sépare la fin d'un article des lignes d'intitulé qui annoncent l'article suivant."""
    k = len(lines)
    while k > 0 and _title_like(lines[k - 1]) and len(lines) - k < 4:
        k -= 1
    tail = lines[k:]
    if k > 0 and not _PUNCT_END.search(lines[k - 1]):
        return lines, "", ""  # l'article finit sur un tableau ou une liste : pas d'intitulé sûr
    if not tail or k == 0 or sum(len(x) for x in tail) > 300:
        # pas de ponctuation dans l'article (tableau) ou bloc trop long : pas d'intitulé reconnu
        if k == 0 and tail and sum(len(x) for x in tail) <= 300 and len(tail) < 4:
            return [], *_title_parts(tail)
        return lines, "", ""
    return lines[:k], *_title_parts(tail)


def _title_like(s: str) -> bool:
    """Ligne qui peut être un intitulé : sans ponctuation finale, ni puce, ni ligne de tableau chiffrée."""
    if _PUNCT_END.search(s) or re.match(r"^\s*(?:[-–•*]|\d{1,2}[).]|[أبجد][).-])", s):
        return False
    digits = sum(ch.isdigit() for ch in re.sub(r"(?<!\d)(?:19|20)\d\d(?!\d)", "", s))  # une année n'est pas un montant
    return digits <= max(4, len(s) // 8)


def _title_parts(tail: list[str]) -> tuple[str, str]:
    last_part = -1
    for i, s in enumerate(tail):
        if _PARTIE.match(s):
            last_part = i
    if last_part >= 0:
        end = last_part + 1
        if end < len(tail) - 1 and len(tail[end].split()) <= 4:  # « العنوان الأول » / « الإصلاح الجبائي »
            end += 1
        return " — ".join(tail[end:]).strip(), " — ".join(tail[:end]).strip()
    return " ".join(tail).strip(), ""


def _head(line: str, langue: str, connus: set[int]) -> tuple[int, str] | None:
    """Numéro et début du texte si la ligne ouvre un article (« الفصل 3 … », « Art. 3 - … »).
    `connus` : numéros écrits « Art. N » dans la loi, pour écarter les « Article N : » cités."""
    if langue == "fr":
        m = _HEAD_FR.match(line)
        if m:
            return int(m.group(1) or 1), m.group(2).strip()
        m = _HEAD_FR_LONG.match(line)
        return (int(m.group(1)), m.group(2).strip()) if m and int(m.group(1)) not in connus else None
    m = _HEAD.match(line)
    if not m or re.match(r"^(?:من|\()", m.group(3).strip()):
        return None
    return (1 if m.group(1) == "الأول" else int(m.group(1))), m.group(3).strip()


def split_articles(lines: list[str], langue: str = "ar") -> list[Article]:
    """Articles d'une loi de finances, dans l'ordre ; les intitulés vont à l'article qu'ils annoncent."""
    end = _END_FR if langue == "fr" else _END
    connus = {int(m.group(1) or 1) for m in map(_HEAD_FR.match, lines) if m} if langue == "fr" else set()
    raw: list[tuple[int, list[str]]] = []
    pre: list[str] = []
    last = 0
    for line in map(_norm_line, lines):
        if not line or (langue == "fr" and _JORT_FR.search(line)):
            continue
        if raw and end.match(line):
            break
        head = _head(line, langue, connus)
        if head and head[0] == last + 1:
            last, rest = head
            raw.append((last, [rest] if rest else []))
            continue
        if raw:
            raw[-1][1].append(line)
        else:
            pre.append(line)
    arts: list[Article] = []
    _, titre, partie = _split_heading(pre) if pre else ([], "", "")
    current_part = partie
    for i, (n, body) in enumerate(raw):
        nxt_titre, nxt_partie = "", ""
        if i + 1 < len(raw):
            body, nxt_titre, nxt_partie = _split_heading(body)
        texte = " ".join(body).strip()
        texte = re.sub(r"\s+", " ", texte)
        arts.append(Article(n=n, texte=texte, titre=titre, partie=current_part,
                            assurance=assurance_codes(texte + " " + titre), cibles=cibles(texte)))
        titre = nxt_titre
        if nxt_partie:
            current_part = nxt_partie
    return arts


def decouper(content: bytes) -> list[Article]:
    pages, _ = textes.pdf_pages(content)
    lines = textes.strip_repeated(pages)
    francais = sum(1 for s in lines if _HEAD_FR.match(s)) > sum(1 for s in lines if _HEAD.match(_norm_line(s)))
    return split_articles(lines, "fr" if francais else "ar")


def _plain(s: str) -> str:
    """Sans voyelles brèves ni chadda (« مجّلة » -> « مجلة »), pour la recherche d'expressions."""
    return re.sub(r"[\u064b-\u0652\u0670]", "", s)


def assurance_codes(texte: str) -> list[str]:
    texte = _plain(texte)
    low = texte.lower().replace("’", "'")
    return [code for code, ar, fr, _, _ in ASSURANCE if re.search(ar, texte) or re.search(fr, low)]


def cibles(texte: str) -> list[str]:
    """Dispositions visées par l'article : « code:article » ou « loi:année-numéro:article »."""
    out: list[str] = []
    for m in _ART_OF.finditer(_plain(texte)):
        num = m.group(1) + (f" {m.group(2)}" if m.group(2) else "")
        target = m.group(3)
        key = None
        for code, pat, _ in _CODES:
            if re.match(r"\s*" + pat, target):
                key = f"{code}:{num}"
                break
        if key is None:
            law = _LAW.match(target.strip())
            if law:
                kind = {"قانون": "loi", "قانون الأساسي": "loi", "مرسوم": "decret_loi", "أمر": "decret"}.get(
                    re.sub(r"\s+", " ", law.group(1)), "loi")
                key = f"{kind}:{law.group(3)}-{law.group(2)}:{num}"
        if key and key not in out:
            out.append(key)
    for m in _ART_OF_FR.finditer(texte.replace("’", "'")):
        num, target = m.group(1) + (f" {m.group(2).lower()}" if m.group(2) else ""), m.group(3)
        key = next((f"{code}:{num}" for code, pat in _CODES_FR if re.match(pat, target, re.I)), None)
        law = _LAW_FR.match(target) if key is None else None
        if law:
            kind = "loi" if law.group(1).lower().startswith("loi") else (
                "decret_loi" if "loi" in law.group(1).lower() else "decret")
            year = law.group(2) if len(law.group(2)) == 4 else f"19{law.group(2)}"
            key = f"{kind}:{year}-{law.group(3)}:{num}"
        if key and key not in out:
            out.append(key)
    return out


def code_label(key: str) -> str:
    """Libellé français d'une clé de `cibles` (« Code de la TVA, art. 12 », « Loi n° 2017-66, art. 49 »)."""
    parts = key.split(":")
    labels = {c: lab for c, _, lab in _CODES}
    if parts[0] in labels:
        return f"{labels[parts[0]]}, art. {parts[1]}"
    kind = {"loi": "Loi", "decret_loi": "Décret-loi", "decret": "Décret"}.get(parts[0], parts[0])
    return f"{kind} n° {parts[1]}, art. {parts[2]}"


def _words(texte: str) -> set[str]:
    t = re.sub(r"\d+([.,]\d+)*", "#", _plain(texte))
    t = re.sub(r"[^\w#]+", " ", t)
    return {w for w in t.split() if len(w) > 2}


def _numbers(texte: str) -> list[str]:
    """Nombres d'un texte (montants, taux, années, numéros), séparateurs de milliers retirés."""
    return sorted(re.sub(r"[.,\s](?=\d{3}\b)", "", m.group(0))
                  for m in re.finditer(r"\d+(?:[.,\s]\d{3})*(?:,\d+)?", texte))


def numbers_differ(a: str, b: str, annees: tuple[int, int] | None = None) -> bool:
    """Les deux textes ne citent pas les mêmes nombres. Avec `annees` (celle de chaque loi), une année est aussi
    reconnue par son écart à l'année de sa loi : « 2026 » dans la loi 2026 vaut « 2025 » dans la loi 2025 (mesure
    reconduite), et une année citée telle quelle dans les deux (« 2022 ») est identique."""
    na, nb = set(_numbers(a)), set(_numbers(b))

    def rel(v: str, y: int | None) -> str | None:
        return f"@{int(v) - y}" if y is not None and len(v) == 4 and v.isdigit() and abs(int(v) - y) <= 5 else None

    ya, yb = annees if annees else (None, None)
    ra = {r for v in na if (r := rel(v, ya))}
    rb = {r for v in nb if (r := rel(v, yb))}
    left = [v for v in na if v not in nb and (rel(v, ya) is None or rel(v, ya) not in rb)]
    right = [v for v in nb if v not in na and (rel(v, yb) is None or rel(v, yb) not in ra)]
    return bool(left or right)


def similarity(a: str, b: str) -> float:
    wa, wb = _words(a), _words(b)
    if not wa or not wb:
        return 0.0
    return len(wa & wb) / len(wa | wb)


def comparer(recent: list[Article], ancien: list[Article], annees: tuple[int, int] | None = None) -> dict[str, Any]:
    """Rapproche les articles de deux lois de finances successives.

    Statuts (vus depuis la loi récente) : `proche` (texte presque identique), `voisin` (même sujet, rédaction
    différente), `meme_disposition` (modifie de nouveau un article déjà modifié par la loi précédente), `nouveau`
    (sans équivalent). `chiffres_differents` : les deux textes rapprochés ne contiennent pas les mêmes nombres
    (montants, taux ; années comptées par rapport à celle de chaque loi si `annees` est donné), ce que la mesure de
    ressemblance ignore. Les articles de la loi précédente restés sans
    correspondant sont listés à part."""
    lignes: list[dict[str, Any]] = []
    used: set[int] = set()
    words_old = {a.n: _words(a.texte) for a in ancien}
    for a in recent:
        wa = _words(a.texte)
        best_n, best = None, 0.0
        for b in ancien:
            wb = words_old[b.n]
            if not wa or not wb:
                continue
            s = len(wa & wb) / len(wa | wb)
            if s > best:
                best_n, best = b.n, s
        statut, avec, score = "nouveau", None, round(best, 2)
        communes: list[str] = []
        if best_n is not None and best >= SEUIL_PROCHE:
            statut, avec = "proche", best_n
        elif best_n is not None and best >= SEUIL_VOISIN:
            statut, avec = "voisin", best_n
        else:
            for b in ancien:
                communes = [c for c in a.cibles if c in b.cibles]
                if communes:
                    statut, avec = "meme_disposition", b.n
                    score = round(similarity(a.texte, b.texte), 2)
                    break
        chiffres = None
        if avec is not None:
            used.add(avec)
            other = next(b for b in ancien if b.n == avec)
            chiffres = numbers_differ(a.texte, other.texte, annees)
        lignes.append({"n": a.n, "statut": statut, "avec": avec, "score": score if avec else None,
                       "cibles_communes": communes, "chiffres_differents": chiffres})
    sans_suite = [b.n for b in ancien if b.n not in used]
    return {"lignes": lignes, "sans_suite": sans_suite}
