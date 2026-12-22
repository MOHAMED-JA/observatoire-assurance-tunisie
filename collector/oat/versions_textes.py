"""Comparaison de deux versions d'un même texte réglementaire, article par article.

Les deux versions sont des copies lues dans des documents publiés (PDF ou page HTML). Leur mise en forme diffère :
apostrophes, espaces perdus à l'extraction, voyelles arabes, guillemets et renvois de note ajoutés autour des passages
modifiés. La comparaison porte donc sur les lettres et les chiffres seulement ; un écart de ponctuation ou d'espace
n'est jamais présenté comme une modification. Rien n'est interprété : le module dit ce qui diffère entre les deux
copies, pas pourquoi (texte modificatif ou erreur de copie)."""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable
from dataclasses import dataclass, replace
from difflib import SequenceMatcher
from typing import Any

from oat import textes

# --------------------------------------------------------------------------------------------- articles
SUFFIXES = {"bis": 1, "ter": 2, "quater": 3, "quinquies": 4, "مكرر": 1, "ثالثا": 2, "رابعا": 3}
_SUF = "|".join(sorted(SUFFIXES, key=len, reverse=True))
# En-tête d'article resté à l'intérieur du texte de l'article précédent : « Article 113 bis (Ajouté par… » ou
# « الفصل 2 : ». Une simple citation (« l'article 48 du présent code ») n'a ni majuscule ni ponctuation qui suit.
_TETE = {
    "fr": re.compile(rf"(?<![’'\w])Article\s+(\d{{1,3}})(?:\s*({_SUF})\b)?\s*(?:\((?:nouveau|\d)\)\s*)?"
                     r"(?=\((?:Ajout|Modif|Abrog)|\s?[.:]\s?[-–]?|[-–])"),
    "ar": re.compile(rf"(?<!\w)ا\s?لفصل\s*(\d{{1,3}})(?:\s*({_SUF}))?\s*(?:\(\s*جديد\s*\)\s*)?"
                     r"(?=\(\s*(?:نقح|أضيف|اضيف|ألغي|الغي)|\s?[.:]\s?[-–]?|[-–])"),
}
# en-tête sans ponctuation, isolé par un deux-points égaré en début de ligne : « : الفصل 81لا يجوز… »
_TETE_NUE = re.compile(rf"(?:^|(?<=\n))\s*:\s*الفصل\s*(\d{{1,3}})(?!\d)(?:\s*({_SUF}))?")
_ABROGES = re.compile(r"^\s*Articles\s+(\d{1,3})\s+à\s+(\d{1,3})\s*(\(\s*abrog[^)]*\))", re.I)
_SIGNATURE = re.compile(r"(?:Tunis,?\s+le|تونس\s*،?\s+في)\s+\S+\s+\S+\s+\d{4}")
_NUM = re.compile(rf"^\s*(\d{{1,3}})(?:\s*({_SUF}))?\s*$")


@dataclass(frozen=True)
class Article:
    num: str               # « 58 », « 58 bis »
    ordre: tuple[int, int]
    bloc: int              # position du bloc dans le texte
    texte: str
    suite: str = ""        # titres et paragraphes que l'extraction a séparés de l'article (saut de page, encadré)


def _ordre(num: str, suffixe: str | None) -> tuple[int, int]:
    return int(num), SUFFIXES[suffixe] if suffixe else 0


def _nom(m: re.Match[str]) -> str:
    return " ".join(p for p in (m.group(1), m.group(2)) if p)


def _tetes(x: str, langue: str) -> list[re.Match[str]]:
    ms = list(_TETE[langue].finditer(x))
    if langue == "ar":
        vus = {m.group(1) for m in ms}
        ms += [m for m in _TETE_NUE.finditer(x) if m.group(1) not in vus]
    return sorted(ms, key=lambda m: m.start())


def _candidats(blocs: list[dict[str, Any]], langue: str) -> list[Article]:
    out: list[Article] = []
    ouvert = False  # l'article en cours a été ouvert par un paragraphe : les paragraphes qui suivent lui reviennent
    for i, b in enumerate(blocs):
        x = str(b.get("x") or "")
        tetes = _tetes(x, langue)
        if b.get("t") != "a":
            abroges = _ABROGES.match(x)
            if abroges:  # « Articles 177 à 179 (abrogés par… ) »
                out += [Article(str(k), (k, 0), i, abroges.group(3))
                        for k in range(int(abroges.group(1)), int(abroges.group(2)) + 1)]
                ouvert = False
            elif tetes and x[:tetes[0].start()].rstrip(" :")[-1:] in ("", "—"):
                m = tetes[0]
                out.append(Article(_nom(m), _ordre(m.group(1), m.group(2)), i, x[m.end():].strip()))
                ouvert = True
            elif ouvert and b.get("t") == "p":
                out[-1] = replace(out[-1], texte=f"{out[-1].texte}\n{x}".strip())
            elif out:
                ouvert = False
                out[-1] = replace(out[-1], suite=f"{out[-1].suite}\n{x}".strip())
            continue
        ouvert = False
        nm = _NUM.match(str(b.get("num") or ""))
        if nm is None:
            continue
        note = f"({b['note']}) " if b.get("note") else ""
        debut, num, cur = 0, _nom(nm), _ordre(nm.group(1), nm.group(2))
        premier = cur[0]
        for m in tetes:
            o = _ordre(m.group(1), m.group(2))
            if not cur < o <= (premier + 12, 9):  # l'en-tête oublié suit de près ; sinon c'est une citation
                continue
            out.append(Article(num, cur, i, (note + x[debut:m.start()]).strip()))
            note, debut, num, cur = "", m.end(), _nom(m), o
        out.append(Article(num, cur, i, (note + x[debut:]).strip()))
    return out


def articles(blocs: list[dict[str, Any]], langue: str) -> list[Article]:
    """Articles du corps du texte : la plus longue suite croissante de numéros. Les articles de la loi de
    promulgation, en tête, et des textes d'application, à la suite, se renumérotent à partir de 1 et sont donc
    écartés. À longueur égale, la suite qui commence le plus tard l'emporte (la loi de promulgation précède)."""
    c = _candidats(blocs, langue)
    n = len(c)
    if not n:
        return []
    for i in range(1, n - 1):  # chiffre perdu : « 100, 10, 102 » se lit 101
        attendu = c[i - 1].ordre[0] + 1
        if c[i].ordre[0] < 100 <= attendu and c[i + 1].ordre[0] == attendu + 1 \
                and str(attendu).startswith(str(c[i].ordre[0])):
            c[i] = replace(c[i], num=str(attendu), ordre=(attendu, 0))
    best, prev = [1] * n, [-1] * n
    for i in range(n):
        for j in range(i):
            if c[j].ordre < c[i].ordre and best[j] + 1 >= best[i]:
                best[i], prev[i] = best[j] + 1, j
    i = best.index(max(best))  # la première suite complète, sans déborder sur les annexes
    suite: list[Article] = []
    while i >= 0:
        suite.append(c[i])
        i = prev[i]
    fin = suite[0]
    m = _SIGNATURE.search(fin.texte)
    if m:  # après la signature, le document peut enchaîner sur un autre texte
        suite[0] = replace(fin, texte=fin.texte[:m.start()].strip(), suite=f"{fin.texte[m.start():]}\n{fin.suite}")
    return suite[::-1]


# ------------------------------------------------------------------------------------------ comparaison
_AR_MAP = str.maketrans({"أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي"})
_MODIF = (r"Modifi|Ajout|Abrog|Remplac|Compl[ée]t|Nouveau|(?:Alin[ée]a|Paragraphe)\s+\w+\s+(?:est\s+)?(?:ajout|modifi)"
          r"|Le\s+dernier\s+paragraphe\s+abrog|(?:\w+,\s+)?\w+\s+et\s+\w+\s+paragraphes\s+sont\s+ajout"
          r"|نقّ?ح|[أا]ضيف|[أا]لغ[يى]|جديد|تمّ?م|عوّ?ض")
_DATE = (r"(?:\bdu\s+(?:\d{1,2}\s*(?:er)?|premier)\s+\S+\s+\d{4}"
         r"|\bفي\s+(?:\d{1,2}|[أا]ول)\s*(?:من\s+)?[^\W\d]+\s*\d{4}"
         r"|\bفي\s+[().]*\s*\d{4}\s+[^\W\d]+\s+\d{1,2})")  # date dont l'ordre visuel a été gardé : « 2008 يرفيف 13 »
# mention de modification entre parenthèses (« (Ajouté par l'article 3 de la loi n° 2002-37…) ») ; dans les PDF
# arabes, la parenthèse fermante est souvent retournée ou perdue
_MENTION = re.compile(rf"\(\s*(?:{_MODIF})"
                      rf"(?:[^()]*(?:\([^()]*\)[^()]*)*\)|(?:(?!{_DATE}).){{0,260}}?{_DATE}\s*\.?\s*[()]?)",
                      re.I | re.S)
# notes de bas de page de l'éditeur reprises dans le corps : « L'expression est remplacée par art. 2 de la loi… »,
# « L'article 2 de la loi n° 2002-37… dispose que : "…" »
_NOTE = re.compile(
    r"(?:L[’']\s?(?:expression|appellation)|Le\s+titre\s+[IVX]+\s*\(|عوضت\s+(?:العبارة|عبارة)|نقح\s+عنوان|[أا]ضيف\s+العنوان)"
    rf"(?:(?!{_DATE}).){{0,320}}?{_DATE}(?:\s+et\s+l[’'][^.]{{0,60}})?\s*\.?"
    r"|\*?\s*L[’']\s?article\s+\d+\s+de\s+la\s+loi\s+n\s*°[^\"“«]{0,90}?(?:dispose|stipule)\b[^\"“«]{0,20}"
    r"(?:«[^»]*»|[\"“][^\"”]*[\"”])\s*\.?"
    r"|-?\s*حسب\s+مقتضيات\s+الفصل\s+\S+\s+من\s+القانون[^\"“«]{0,70}[\"“«][^\"”»]*[\"”»]\s*\.?", re.S)
_RENVOI = re.compile(r"[()]\s*[\d*]{1,2}\s*[()]|(?<=[\"”»])\s?\d(?=\s|$)")
# numéro d'une énumération (« 1) », « a- », « III – ») : ajouté ou retiré selon la copie, sans portée
_PUCE = re.compile(r"^[«\"“(]*(?:\d{1,2}|[a-hA-H]|[IVX]{1,4}|[أ-ي])[()°.\-–—/]+$")
_ELISION = re.compile(r"(?<=[’'])(?=\w)")


def _formes(s: str) -> list[str]:
    """Forme de comparaison de chaque caractère (vide pour un signe, plusieurs lettres pour « œ »)."""
    out = []
    for c in s:
        c = {"œ": "oe", "Œ": "oe"}.get(c, c).translate(_AR_MAP)
        out.append("".join(x for x in unicodedata.normalize("NFKD", c).lower().translate(_AR_MAP) if x.isalnum()))
    return out


def forme(s: str) -> str:
    """Lettres et chiffres seulement : sans accent, voyelle arabe, ponctuation ni espace ; alif, ya et ta marbouta
    unifiés."""
    return "".join(_formes(s.replace("ـ", "")))


def _sans_mentions(s: str) -> str:
    s = _RENVOI.sub(" ", _NOTE.sub(" ", _MENTION.sub(" ", s.replace("\ufeff", ""))))
    return re.sub(r"^[\s.:\-–—]+", "", re.sub(r"\.(?:\s*\.)+(?!\.)", ".", re.sub(r"[\"“]\s*[\"”]", " ", s)))


def mentions(texte: str) -> list[str]:
    """Mentions de modification citées telles quelles, dans l'ordre du texte, sans répétition."""
    reste = _MENTION.sub(lambda m: " " * len(m.group(0)), texte)
    trouve = [(m.start(), m.group(0)) for m in _MENTION.finditer(texte)] + \
             [(m.start(), m.group(0)) for m in _NOTE.finditer(reste)]
    propres = [re.sub(r"\s+", " ", x).strip(" -*").strip() for _, x in sorted(trouve) if re.search(r"\d{4}", x)]
    return list(dict.fromkeys(re.sub(r"^\(\s*|\s*[()]$", "", x) if x.startswith("(") else x for x in propres))


def _decoupe(f: str, vocabulaire: set[str]) -> list[str] | None:
    """Mots collés à l'extraction (« الشروطالعامةلعقود ») : découpage en mots connus, le moins nombreux possible."""
    n = len(f)
    meilleur: list[tuple[int, int] | None] = [None] * (n + 1)
    meilleur[0] = (0, -1)
    for j in range(1, n + 1):
        for i in range(max(0, j - 18), j - 1):
            prec = meilleur[i]
            if prec is None or f[i:j] not in vocabulaire or (i, j) == (0, n):
                continue
            cur = meilleur[j]
            if cur is None or prec[0] + 1 < cur[0]:
                meilleur[j] = (prec[0] + 1, i)
    if meilleur[n] is None:
        return None
    parts, j = [], n
    while j > 0:
        etat = meilleur[j]
        assert etat is not None
        parts.append(f[etat[1]:j])
        j = etat[1]
    return parts[::-1]


def _jetons(s: str, vocabulaire: set[str]) -> tuple[list[str], list[str]]:
    """Mots affichés et leur forme de comparaison ; un signe isolé reste attaché au mot précédent."""
    mots: list[str] = []
    formes: list[str] = []
    for mot in _ELISION.sub(" ", s.replace("ـ", "")).split():
        f = "" if _PUCE.match(mot) else forme(mot)
        if not f:
            if mots:
                mots[-1] += " " + mot
            else:
                mots.append(mot)
                formes.append("")
            continue
        parts = _decoupe(f, vocabulaire) if len(f) >= 14 and f not in vocabulaire else None
        if not parts:
            mots.append(mot)
            formes.append(f)
            continue
        fs, pos = _formes(mot), 0
        for k, p in enumerate(parts):
            debut, long = pos, 0
            while pos < len(mot) and (long < len(p) or k == len(parts) - 1 or not fs[pos]):
                long += len(fs[pos])
                pos += 1
            mots.append(mot[debut:pos])
            formes.append(p)
    return mots, formes


def vocabulaire(textes_: Iterable[str]) -> set[str]:
    """Mots courts et bien séparés des deux versions : ils servent à redécouper les mots collés."""
    compte: dict[str, int] = {}
    for t in textes_:
        for mot in _ELISION.sub(" ", t).split():
            f = forme(mot)
            if 2 <= len(f) <= 18:
                compte[f] = compte.get(f, 0) + 1
    return {f for f, k in compte.items() if k >= 2}


def _mots(t: str) -> set[str]:
    return {f for mot in _ELISION.sub(" ", t).split() if 3 <= len(f := forme(mot)) <= 12}


def _une_lettre(court: str, long: str) -> bool:
    if len(court) == len(long):
        return sum(x != y for x, y in zip(court, long, strict=True)) <= 1
    return len(long) == len(court) + 1 and any(long[:i] + long[i + 1:] == court for i in range(len(long)))


# un mot de sens négatif ou contraire n'est jamais une affaire de graphie (« par » / « pas »)
_SENS = {"pas", "ne", "ni", "non", "sans", "plus", "sauf", "لا", "لم", "لن", "غير", "دون"}


def _graphie(a: str, b: str) -> bool:
    """Deux formes voisines du même mot : lettre oubliée, doublée ou mal lue, accord. Un chiffre différent n'est
    jamais une affaire de graphie."""
    if re.sub(r"\D", "", a) != re.sub(r"\D", "", b) or {a, b} & _SENS:
        return False
    court, long = sorted((a, b), key=len)
    if len(court) < 4:  # « le/la », « et/est », « un/une »
        return len(court) >= 2 and len(long) <= 4 and _une_lettre(court, long)
    return SequenceMatcher(None, a, b, autojunk=False).ratio() >= 0.8


def couverture(passage: str, ailleurs: str, n: int = 12) -> float:
    """Part des suites de `n` lettres du passage que l'on retrouve dans `ailleurs`."""
    suites = [passage[i:i + n] for i in range(max(1, len(passage) - n + 1))]
    return sum(x in ailleurs for x in suites) / len(suites)


def _present(passage: str, ailleurs: str) -> bool:
    if len(passage) >= 40:
        return couverture(passage, ailleurs) >= 0.85
    return len(passage) >= 8 and passage in ailleurs


def differences(ancien: str, recent: str, suite_ancien: str = "", suite_recent: str = "",
                vocab: set[str] | None = None) -> tuple[list[list[Any]], str]:
    """Segments [signe, texte] (0 commun, -1 seulement dans l'ancienne version, 1 seulement dans la récente) et
    statut : identique, graphie (seuls des mots presque identiques diffèrent) ou modifie. Un passage absent de
    l'article mais présent dans la `suite` que l'extraction en a séparée n'est pas un passage supprimé."""
    sa, sb = forme(_sans_mentions(suite_ancien)), forme(_sans_mentions(suite_recent))
    ta, tb = _sans_mentions(ancien), _sans_mentions(recent)
    ma, fa = _jetons(ta, (vocab or set()) | _mots(tb))
    mb, fb = _jetons(tb, (vocab or set()) | _mots(ta))
    segs: list[list[Any]] = []
    statut = "identique"

    def add(signe: int, mots: list[str]) -> None:
        texte = " ".join(mots)
        if not texte:
            return
        if segs and segs[-1][0] == signe:
            segs[-1][1] += " " + texte
        else:
            segs.append([signe, texte])

    for op, i1, i2, j1, j2 in SequenceMatcher(None, fa, fb, autojunk=False).get_opcodes():
        a, b = "".join(fa[i1:i2]), "".join(fb[j1:j2])
        if op == "equal" or a == b:  # même suite de lettres : seuls les espaces ou la ponctuation changent
            add(0, mb[j1:j2])
            continue
        if a and _present(a, sb):
            add(0, ma[i1:i2])
            a = ""
        if b and _present(b, sa):
            add(0, mb[j1:j2])
            b = ""
        if a:
            add(-1, ma[i1:i2])
        if b:
            add(1, mb[j1:j2])
        if a and b and _graphie(a, b):
            statut = "graphie" if statut == "identique" else statut
        elif a or b:
            statut = "modifie"
    return [[s, re.sub(r"(?<=[’'])\s(?=\w)", "", t)] for s, t in segs], statut


# --------------------------------------------------------------------------------------- texte entier
def actes(texte: str, langue: str) -> list[dict[str, Any]]:
    """Textes modificatifs nommés dans les mentions de l'article."""
    bloc = textes.Bloc(t="a", x="\n".join(m.replace("(", " ").replace(")", " ") for m in mentions(texte)))
    return textes.amendments([bloc], langue)


def comparer(ancien: list[dict[str, Any]], recent: list[dict[str, Any]], langue: str) -> list[dict[str, Any]]:
    """Comparaison des articles de deux versions, dans l'ordre des numéros. Statuts :

    - identique, graphie, modifie : article présent dans les deux copies (voir `differences`) ;
    - abroge : la copie récente ne garde que la mention d'abrogation ;
    - ajoute / absent : article d'une seule copie, dont le texte ne figure nulle part dans l'autre ;
    - apres_fin : article dont le numéro suit le dernier article de la copie ancienne. Le module ne tranche pas
      entre un article ajouté depuis et une copie ancienne incomplète ;
    - non_repere : le texte figure dans l'autre copie, mais son numéro d'article y est illisible : pas de verdict."""
    aa = {a.ordre: a for a in articles(ancien, langue)}
    bb = {b.ordre: b for b in articles(recent, langue)}
    vocab = vocabulaire(str(x.get("x") or "") for x in [*ancien, *recent])
    tout_a = forme(" ".join(str(x.get("x") or "") for x in ancien))
    tout_b = forme(" ".join(str(x.get("x") or "") for x in recent))
    dernier = max(aa, default=(0, 0))
    out: list[dict[str, Any]] = []
    for ordre in sorted(aa.keys() | bb.keys()):
        a, b = aa.get(ordre), bb.get(ordre)
        seul = b or a
        assert seul is not None
        d: dict[str, Any] = {"num": seul.num, "bloc": b.bloc if b else None}
        if a and b:
            segs, statut = differences(a.texte, b.texte, a.suite, b.suite, vocab)
            if statut == "modifie" and not any(s >= 0 for s, _ in segs) and mentions(b.texte):
                statut = "abroge"
        else:
            propre = "\n".join(" ".join(x.split()) for x in _sans_mentions(seul.texte).split("\n") if x.strip())
            f = forme(propre)
            if f and couverture(f, tout_a if b else tout_b) >= 0.5:
                statut = "non_repere"
            elif b:
                statut = "apres_fin" if ordre > dernier else "ajoute"
            else:
                statut = "absent"
            segs = [[(1 if b else -1) if statut != "non_repere" else 0, propre]]
        d["statut"] = statut
        d["segments"] = segs
        if b:
            avant = {(x["type"], x["annee"], x["numero"]) for x in actes(a.texte, langue)} if a else set()
            nouveaux = [x for x in actes(b.texte, langue) if (x["type"], x["annee"], x["numero"]) not in avant]
            if mentions(b.texte):
                d["mentions"] = mentions(b.texte)
            if nouveaux:
                d["actes"] = nouveaux
        out.append(d)
    return out
