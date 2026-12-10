"""Textes juridiques : extraction du texte (PDF français ou arabe, pages HTML), découpage en titres, articles et
paragraphes, référence officielle (type, numéro, année, date) et textes modificatifs cités dans le corps.

Le texte est repris tel que publié par la source. Rien n'est réécrit : seules la mise en page (coupures de ligne,
en-têtes et numéros de page répétés) et l'ordre de lecture des PDF arabes sont rétablis."""

from __future__ import annotations

import io
import re
import unicodedata
from collections import Counter
from collections.abc import Iterable
from dataclasses import dataclass, field
from itertools import pairwise
from typing import Any

import pdfplumber

AR_CHAR = re.compile(r"[؀-ۿﭐ-﷿ﹰ-﻿]")
LTR_CHAR = re.compile(r"[0-9A-Za-zÀ-ɏ]")
BIDI_MARKS = {"‪", "‫", "‬", "‭", "‮", "‎", "‏", "⁦", "⁧", "⁩"}
# Version de l'extraction : à augmenter quand elle change, pour que les documents déjà lus soient relus.
# 2 : filigranes inclinés ignorés (code des assurances du CGA)
EXTRACTEUR = 6
MIN_CHARS_PAGE = 80  # en dessous, la page est une image (scan) ou vide

MOIS_FR = {"janvier": 1, "fevrier": 2, "février": 2, "mars": 3, "avril": 4, "mai": 5, "juin": 6, "juillet": 7,
           "aout": 8, "août": 8, "septembre": 9, "octobre": 10, "novembre": 11, "decembre": 12, "décembre": 12}
MOIS_AR = {"جانفي": 1, "يناير": 1, "فيفري": 2, "فبراير": 2, "مارس": 3, "أفريل": 4, "افريل": 4, "أبريل": 4,
           "ماي": 5, "مايو": 5, "جوان": 6, "يونيو": 6, "جويلية": 7, "جويليه": 7, "يوليو": 7, "أوت": 8, "اوت": 8,
           "أغسطس": 8, "سبتمبر": 9, "أكتوبر": 10, "اكتوبر": 10, "نوفمبر": 11, "ديسمبر": 12}


# ---------------------------------------------------------------------------------------------- modèle
@dataclass
class Bloc:
    """`t` : « h » titre (niveau `n`), « a » article (numéro `num`), « p » paragraphe hors article."""

    t: str
    x: str
    n: int | None = None
    num: str | None = None
    note: str | None = None  # « Modifié par la loi n° 2005-80 du 9 août 2005 », lu après le numéro d'article

    def as_json(self) -> dict[str, Any]:
        d: dict[str, Any] = {"t": self.t, "x": self.x}
        if self.n is not None:
            d["n"] = self.n
        if self.num is not None:
            d["num"] = self.num
        if self.note:
            d["note"] = self.note
        return d


@dataclass(frozen=True)
class Reference:
    type: str | None = None
    numero: int | None = None
    annee: int | None = None
    date: str | None = None
    code: str | None = None  # « assurances », « irpp_is »… pour les codes
    cle_force: str | None = None  # clé de rapprochement imposée (notes communes, référence lue dans le texte)

    @property
    def cle(self) -> str | None:
        if self.cle_force:
            return self.cle_force
        if self.code:
            return f"code:{self.code}"
        if self.type and self.annee and self.numero is not None:
            return f"{self.type}:{self.annee}:{self.numero}"
        if self.type and self.numero is not None and self.type == "norme":
            return f"norme:{self.numero}"
        if self.type and self.date:
            return f"{self.type}:{self.date}"
        return None


@dataclass
class Extraction:
    langue: str
    blocs: list[Bloc] = field(default_factory=list)
    pages: int = 0
    lisible: bool = True
    motif: str | None = None

    @property
    def nb_articles(self) -> int:
        return sum(1 for b in self.blocs if b.t == "a")

    def plain(self) -> str:
        return "\n".join(b.x for b in self.blocs)


# ---------------------------------------------------------------------------------------------- PDF
def _is_ltr(t: str) -> bool:
    return bool(LTR_CHAR.search(t))


def _bidi(tokens: list[str], digits: bool = True) -> str:
    """Ligne arabe lue de droite à gauche : les suites de chiffres ou de lettres latines doivent être remises
    dans leur sens (« 2026 » et non « 6202 »), avec la ponctuation placée entre deux de leurs éléments."""
    res: list[str] = []
    i = 0
    while i < len(tokens):
        if tokens[i] != " " and _is_ltr(tokens[i]) and (digits or not tokens[i].isdigit()):
            j = i
            while j + 1 < len(tokens) and (
                _is_ltr(tokens[j + 1])
                or (tokens[j + 1] in "./-,:%" and j + 2 < len(tokens) and _is_ltr(tokens[j + 2]))
                or (tokens[j + 1] == " " and j + 2 < len(tokens) and _is_ltr(tokens[j + 2])
                    and not AR_CHAR.search(tokens[j + 2]))
            ):
                j += 1
            res.extend(reversed(tokens[i:j + 1]))
            i = j + 1
        else:
            res.append(tokens[i])
            i += 1
    return "".join(res)


def _covered(space: dict[str, Any], glyphs: list[dict[str, Any]]) -> bool:
    """Espace posé sur une lettre (justification de certains PDF arabes) : ce n'est pas une séparation."""
    width = max(0.1, space["x1"] - space["x0"])
    for g in glyphs:
        overlap = min(space["x1"], g["x1"]) - max(space["x0"], g["x0"])
        if overlap > width * 0.5:
            return True
    return False


def _line_text(chars: list[dict[str, Any]], rtl: bool, explicit_spaces: bool = False,
               digits: bool = True) -> str:
    """Les glyphes sont pris un par un, dans l'ordre visuel : une ligature (لا، لأ) garde ainsi l'ordre logique
    de ses deux lettres, ce que l'extraction par mot inverse. Quand le PDF contient ses propres espaces, un
    écart entre deux glyphes n'en crée un que s'il est très large (texte justifié, lettres espacées)."""
    ordered = sorted(chars, key=lambda c: -c["x0"] if rtl else c["x0"])
    size = max((c["size"] for c in ordered), default=10.0)
    threshold = size * (1.0 if explicit_spaces else 0.25)
    glyphs = [c for c in ordered if not c["text"].isspace() and c["text"] not in BIDI_MARKS]
    if not explicit_spaces:
        gaps = sorted(max(0.0, (a["x0"] - b["x1"]) if rtl else (b["x0"] - a["x1"])) for a, b in pairwise(glyphs))
        wide = [g for g in gaps if g > threshold]
        if gaps and len(wide) > len(gaps) * 0.4:  # lettres espacées (ligne justifiée) : seuls les grands écarts
            # séparent les mots
            threshold = max(threshold, wide[len(wide) // 2] * 1.8)
    out: list[str] = []
    prev: dict[str, Any] | None = None
    for c in ordered:
        t = c["text"]
        if t in BIDI_MARKS:
            continue
        if t.isspace():
            if out and out[-1] != " " and not _covered(c, glyphs):
                out.append(" ")
            continue
        if prev is not None and out and out[-1] != " " and unicodedata.category(t[0]) != "Mn":
            gap = (prev["x0"] - c["x1"]) if rtl else (c["x0"] - prev["x1"])
            if gap > threshold:
                out.append(" ")
        out.append(t)
        prev = c
    if not rtl:
        return "".join(out)
    line = _bidi(out, digits)
    first = re.search(r"[()]", line)
    if first and first.group(0) == ")":  # parenthèses données dans leur forme visuelle
        line = line.translate(str.maketrans("()", ")("))
    return line


def _gutter(chars: list[dict[str, Any]], width: float) -> float | None:
    """Mise en page sur deux colonnes (JORT) : bande verticale presque vide au milieu de la page."""
    if len(chars) < 300 or width <= 0:
        return None
    bins = [0] * 100
    for c in chars:
        for b in range(max(0, int(c["x0"] / width * 100)), min(99, int(c["x1"] / width * 100)) + 1):
            bins[b] += 1
    filled = sorted(b for b in bins if b)
    if not filled:
        return None
    seuil = max(5, filled[len(filled) // 2] * 0.12)
    band = [b for b in range(35, 66) if bins[b] <= seuil]
    if not band:
        return None
    # la plus longue suite de colonnes vides
    best: list[int] = []
    cur: list[int] = []
    for b in band:
        if cur and b != cur[-1] + 1:
            cur = []
        cur.append(b)
        if len(cur) > len(best):
            best = list(cur)
    left = sum(1 for c in chars if c["x1"] / width * 100 < best[0])
    right = sum(1 for c in chars if c["x0"] / width * 100 > best[-1])
    if min(left, right) < len(chars) * 0.2:
        return None
    return (best[0] + best[-1] + 1) / 2 / 100 * width


def _group_lines(chars: list[dict[str, Any]]) -> list[list[dict[str, Any]]]:
    lines: list[list[dict[str, Any]]] = []
    cur: list[dict[str, Any]] = []
    top: float | None = None
    for c in sorted(chars, key=lambda c: (c["top"], c["x0"])):
        if top is None or abs(c["top"] - top) <= max(2.0, c["size"] * 0.45):
            cur.append(c)
            top = c["top"] if top is None else top
        else:
            lines.append(cur)
            cur = [c]
            top = c["top"]
    if cur:
        lines.append(cur)
    return lines


def _clean(s: str) -> str:
    s = unicodedata.normalize("NFKC", s).replace("ـ", "")  # tatouil (allongement décoratif)
    # marques de sens et caractères à usage privé (glyphes décoratifs de certaines polices arabes)
    s = "".join(ch for ch in s if ch not in BIDI_MARKS and unicodedata.category(ch) != "Co")
    return re.sub(r"\s+", " ", s).strip()


def _straight(c: dict[str, Any]) -> bool:
    m = c.get("matrix") or (1, 0, 0, 1)
    return bool(abs(m[1]) < 0.05 * abs(m[0] or 1) and abs(m[2]) < 0.05 * abs(m[3] or 1))


def page_lines(page: Any, digits: bool = True) -> list[str]:
    # glyphes inclinés ou tournés : filigrane (« REPUBLIQUE TUNISIENNE » en diagonale), jamais le texte courant
    chars = [c for c in page.chars if c.get("upright", True) and c["text"] and _straight(c)]
    if not chars:
        return []
    full = "".join(c["text"] for c in chars)
    rtl_page = len(AR_CHAR.findall(full)) > len(LTR_CHAR.findall(full))
    spaces = sum(1 for c in chars if c["text"].isspace())
    explicit = spaces >= (len(chars) - spaces) * 0.06
    cut = _gutter([c for c in chars if not c["text"].isspace()], float(page.width))
    columns = [chars]
    if cut is not None:
        right = [c for c in chars if (c["x0"] + c["x1"]) / 2 >= cut]
        left = [c for c in chars if (c["x0"] + c["x1"]) / 2 < cut]
        columns = [right, left] if rtl_page else [left, right]
    out: list[str] = []
    for col in columns:
        for ln in _group_lines(col):
            txt = "".join(c["text"] for c in ln)
            rtl = len(AR_CHAR.findall(txt)) > len(LTR_CHAR.findall(txt))
            s = _clean(_line_text(ln, rtl, explicit, digits))
            if s:
                out.append(s)
    return out


def _readable(text: str) -> bool:
    """Police sans table Unicode : le texte extrait est fait de codes (cid:…) ou de signes sans lettres."""
    if not text:
        return False
    if text.count("(cid:") > 5:
        return False
    letters = sum(1 for ch in text if ch.isalpha())
    if letters < len(text) * 0.5:
        return False
    words = re.findall(r"\w+", text)
    if not words:
        return False
    # Un texte français ou arabe contient des mots outils ; un texte « chiffré » par une police n'en a pas.
    common = {"de", "la", "le", "les", "des", "du", "et", "en", "à", "par", "pour", "au", "aux", "est",
              "في", "من", "على", "إلى", "أو", "التي", "الذي", "عن", "مع", "هذا", "هذه", "عدد", "و"}
    hits = sum(1 for w in words if w.lower() in common)
    return hits >= max(3, len(words) * 0.03)


def pdf_pages(content: bytes, digits: bool = True) -> tuple[list[list[str]], int]:
    """Lignes de chaque page, dans l'ordre de lecture. Les pages-images restent vides. `digits=False` laisse les
    chiffres des lignes arabes dans l'ordre donné par le PDF (certains producteurs les posent déjà à l'endroit)."""
    pages: list[list[str]] = []
    with pdfplumber.open(io.BytesIO(content)) as pdf:
        n = len(pdf.pages)
        for page in pdf.pages:
            pages.append(page_lines(page, digits))
            page.flush_cache()
    return pages, n


_YEAR_AR = re.compile(r"(?:لسنة|سنة|مؤرخ في \d{1,2} \S+)\s*(\d{4})")


def year_plausibility(text: str) -> float | None:
    """Part des années plausibles (1850-2035) après « لسنة » ou dans une date ; None si aucune."""
    years = [int(y) for y in _YEAR_AR.findall(text)]
    if len(years) < 2:
        return None
    return sum(1 for y in years if 1850 <= y <= 2035) / len(years)


def arabic_quality(text: str) -> str | None:
    """Défauts d'encodage fréquents des PDF arabes produits par traitement de texte : lettres doublées (« عييدد »),
    lettres isolées (espacement artificiel). Renvoie le motif ou None si le texte est sain."""
    ar = len(AR_CHAR.findall(text))
    if ar < 200:
        return None
    if text.count("يي") / ar * 1000 > 5:
        return "police"
    # glyphes permutés (ل rendu م) : « عمى » remplace « على », mot parmi les plus fréquents de la langue
    good, bad = len(re.findall(r"(?<!\S)على(?!\S)", text)), len(re.findall(r"(?<!\S)و?عمى(?!\S)", text))
    if bad >= 3 and bad * 3 >= good:
        return "police"
    tokens = re.findall(r"[\u0600-\u06FF]+", text)
    if tokens and sum(1 for t in tokens if len(t) == 1) / len(tokens) > 0.12:
        return "police"
    return None


_PAGE_NUM = re.compile(r"^(?:[-–—]\s*)?(?:page\s*)?\d{1,4}(?:\s*/\s*\d{1,4})?(?:\s*[-–—])?$", re.I)


def strip_repeated(pages: list[list[str]]) -> list[str]:
    """Retire numéros de page et en-têtes ou pieds de page répétés (même ligne sur au moins 40 % des pages)."""
    def norm(s: str) -> str:
        return re.sub(r"\d+", "#", s).strip().lower()

    counts: Counter[str] = Counter()
    for lines in pages:
        edge = lines[:3] + lines[-3:]
        counts.update({norm(s) for s in edge})
    big = len(pages) >= 3
    repeated = {k for k, v in counts.items() if big and v >= max(3, len(pages) * 0.4) and len(k) < 140}
    out: list[str] = []
    for lines in pages:
        for i, s in enumerate(lines):
            if _PAGE_NUM.match(s):
                continue
            # « Article 12 » en haut de page se normalise comme « Article 245 » : un intitulé d'article n'est
            # jamais un en-tête répété
            if (i < 3 or i >= len(lines) - 3) and norm(s) in repeated and article_header(s, "fr") is None \
                    and article_header(s, "ar") is None:
                continue
            out.append(s)
    return out


def extract_pdf(content: bytes, langue_hint: str | None = None, use_ocr: bool = False) -> Extraction:
    """Texte structuré d'un PDF. Avec `use_ocr`, un document numérisé (images) ou à la police mal encodée est lu
    par OCR (Tesseract) : motif « ocr », le texte pouvant contenir des erreurs de reconnaissance."""
    ext = _extract_pdf(content, langue_hint)
    if use_ocr and not ext.lisible and ext.motif in ("scan", "police"):
        from oat import ocr

        lang = {"fr": "fra", "ar": "ara"}.get(langue_hint or "") if ext.motif == "police" else None
        pages, tlang = ocr.text_pages(content, lang)
        lines = strip_repeated(pages)
        langue = "ar" if tlang == "ara" else "fr"
        if sum(len(s) for s in lines) >= MIN_CHARS_PAGE and _readable("\n".join(lines)):
            return Extraction(langue=langue, blocs=structure((("line", s) for s in lines), langue),
                              pages=ext.pages or len(pages), motif="ocr")
    return ext


def _extract_pdf(content: bytes, langue_hint: str | None = None) -> Extraction:
    pages, n = pdf_pages(content)
    lines = strip_repeated(pages)
    text = "\n".join(lines)
    langue = langue_hint or detect_lang(text)
    if langue == "ar":
        score = year_plausibility(text)
        if score is not None and score < 0.7:
            alt_pages, _ = pdf_pages(content, digits=False)
            alt = strip_repeated(alt_pages)
            alt_score = year_plausibility("\n".join(alt))
            if alt_score is not None and alt_score > score:
                pages, lines, score = alt_pages, alt, alt_score
                text = "\n".join(lines)
        if score is not None and score < 0.7:
            return Extraction(langue=langue, pages=n, lisible=False, motif="chiffres")
    ext = Extraction(langue=langue, pages=n)
    filled = sum(1 for p in pages if sum(len(s) for s in p) >= MIN_CHARS_PAGE)
    if filled == 0:
        ext.lisible, ext.motif = False, "scan"
        return ext
    if not _readable(text) or (langue == "ar" and arabic_quality(text)):
        ext.lisible, ext.motif = False, "police"
        return ext
    ext.blocs = structure((("line", s) for s in lines), langue)
    if filled < n * 0.5:
        ext.motif = "partiel"
    return ext


def detect_lang(text: str) -> str:
    return "ar" if len(AR_CHAR.findall(text)) > len(LTR_CHAR.findall(text)) else "fr"


# ---------------------------------------------------------------------------------------------- HTML
def html_items(container: Any) -> list[tuple[str, str]]:
    """Éléments d'un bloc HTML (BeautifulSoup) : titres h2-h4 et paragraphes, listes et tableaux aplatis."""
    items: list[tuple[str, str]] = []
    for el in container.find_all(["h1", "h2", "h3", "h4", "h5", "p", "li", "tr"]):
        if el.find_parent(["li", "tr"]) is not None and el.name not in ("li", "tr"):
            continue  # déjà lu avec l'élément parent
        if el.name == "p" and el.find_parent("li") is not None:
            continue
        if el.name == "tr":
            cells = [_clean(td.get_text(" ")) for td in el.find_all(["td", "th"])]
            s = " | ".join(c for c in cells if c)
        else:
            s = _clean(el.get_text(" "))
        if not s:
            continue
        if el.name in ("h1", "h2"):
            items.append(("h1", s))
        elif el.name == "h3":
            items.append(("h2", s))
        elif el.name in ("h4", "h5"):
            items.append(("h3", s))
        else:
            strong = el.find(["strong", "b"]) if el.name == "p" else None
            if strong is not None and _clean(strong.get_text(" ")) == s and len(s) < 160:
                items.append(("strong", s))
            else:
                items.append(("para", s))
    return items


# ---------------------------------------------------------------------------------------------- structure
_ART_FR = re.compile(
    r"^(?:article|art\.)\s*(premier|1\s*er|unique|\d+(?:[-.]\d+)*(?:\s*(?:bis|ter|quater|quinquies|sexies|septies|"
    r"octies|nonies|decies))?)\s*"
    # « (nouveau) », « (Modifié par la loi n° 2004-3 du 20 janvier 2004) », « (Ajouté par …) », ou deux à la suite
    r"(?:\((?:nouveau|nouvelle|new|modifi[ée]|abrog[ée]|ajout[ée]|compl[ée]t[ée]|ins[ée]r[ée]|r[ée]dig[ée])"
    r"[^()]{0,160}\)\s*){0,2}(?:[-–—:.]+\s*|$)",
    re.I,
)
_ORD_UNITS = ["الأول", "الثاني", "الثالث", "الرابع", "الخامس", "السادس", "السابع", "الثامن", "التاسع", "العاشر"]
_ORD_TEENS = ["الحادي عشر", "الثاني عشر", "الثالث عشر", "الرابع عشر", "الخامس عشر", "السادس عشر", "السابع عشر",
              "الثامن عشر", "التاسع عشر", "العشرون"]
ORDINAUX_AR = {w: str(i) for i, w in enumerate(_ORD_UNITS + _ORD_TEENS, start=1)}
_HARAKAT = re.compile(r"[\u064B-\u0652\u0670\u0640]")
_ART_AR = re.compile(
    r"^(?:ال)?فصل\s*(" + "|".join(sorted(ORDINAUX_AR, key=len, reverse=True))
    + r"|الوحيد|\d+(?:\s*[-.]\s*\d+)*(?:\s*(?:مكرر|ثالثا|رابعا|خامسا|سادسا|سابعا))?)\s*"
    r"(?:\((?:جديد|جديدة)\)\s*)?(?:([-–—:.]+)\s*|$|\s+(?=[\u0600-\u06FF(]))"
)
_HEAD_FR = re.compile(r"^(livre|titre|chapitre|section|sous\s*-?\s*section|partie|annexe)\b\s*[\wIVXLC]*", re.I)
_HEAD_AR = re.compile(r"^(الكتاب|العنوان|الباب|القسم الفرعي|القسم|الجزء|الملحق|الفرع)\b")
_HEAD_LEVEL = {"livre": 1, "partie": 1, "titre": 1, "annexe": 1, "chapitre": 2, "section": 3, "sous-section": 3,
               "الكتاب": 1, "الجزء": 1, "العنوان": 1, "الملحق": 1, "الباب": 2, "القسم": 3, "القسم الفرعي": 3,
               "الفرع": 3}
_BULLET = re.compile(
    r"^(?:[-–—•*▪●]|\d{1,2}\s*[.)-]\s|[a-zA-Z]\)\s|[IVX]{1,4}\s*[.-]\s|[أبتثجحخدذرزسشصضطظعغفقكلمنهوي]\s*[)-]\s)"
)


def article_header(s: str, langue: str) -> tuple[str, str, bool] | None:
    """(numéro, suite de la ligne, séparateur présent). En arabe, « الفصل 2 » suivi du texte sans tiret est
    admis ; il n'est retenu comme début d'article qu'après une fin de phrase (voir `structure`)."""
    if langue == "ar":
        s = _HARAKAT.sub("", s)  # « الأوّل » : la chadda empêcherait de reconnaître le numéro
    m = (_ART_AR if langue == "ar" else _ART_FR).match(s)
    if not m:
        return None
    strict = langue != "ar" or bool(m.group(2)) or m.end() == len(s)
    num = re.sub(r"\s+", " ", m.group(1)).strip()
    if langue != "ar":
        low = num.lower().replace(" ", "")
        num = "1" if low in ("premier", "1er") else num
    else:
        num = ORDINAUX_AR.get(num, "1" if num == "الوحيد" else num)
    return num, s[m.end():].strip(), strict


_ART_NOTE = re.compile(r"\(([^()]{3,200})\)")


def article_note(s: str, langue: str) -> str | None:
    """Mentions entre parenthèses qui suivent le numéro d'article (« (nouveau) (modifié par la loi n° 2005-80 …) »),
    jointes par « ; ». Le texte de l'article ne les contient pas : elles servent aussi à dater la version."""
    if langue == "ar":
        return None
    m = _ART_FR.match(s)
    if not m:
        return None
    notes = [n.strip() for n in _ART_NOTE.findall(s[m.start(1) + len(m.group(1)):m.end()])]
    return "; ".join(n for n in notes if n) or None


def heading_level(s: str, langue: str) -> int | None:
    if len(s) > 160:
        return None
    m = (_HEAD_AR if langue == "ar" else _HEAD_FR).match(s)
    if not m:
        return None
    key = re.sub(r"\s*-\s*|\s+", "-", m.group(1).lower()) if langue != "ar" else m.group(1)
    return _HEAD_LEVEL.get(key, 2)


def is_caps_heading(s: str, langue: str) -> bool:
    """Intitulé en capitales (« I- BENEFICES INDUSTRIELS ET COMMERCIAUX ») dans un texte français."""
    if langue == "ar" or len(s) > 110 or _ends_sentence(s):
        return False
    letters = [ch for ch in s if ch.isalpha()]
    return len(letters) >= 4 and sum(1 for ch in letters if ch.isupper()) >= len(letters) * 0.9


def _ends_sentence(s: str) -> bool:
    return bool(re.search(r"[.;:!?»)\]]\s*$|[.،؛:]\s*$", s))


def structure(items: Iterable[tuple[str, str]], langue: str) -> list[Bloc]:
    """Assemble les lignes (PDF) ou éléments (HTML) en titres, articles et paragraphes.

    Un article regroupe ses paragraphes séparés par « \n ». Une ligne de PDF est jointe à la précédente sauf
    fin de phrase suivie d'une énumération ou d'un nouvel alinéa reconnaissable."""
    blocs: list[Bloc] = []
    article: Bloc | None = None
    para: list[str] = []
    pending_head: Bloc | None = None

    def flush_para() -> None:
        nonlocal para
        if not para:
            return
        text = para[0]
        for s in para[1:]:
            if langue != "ar" and re.search(r"[a-zà-ü]-$", text) and re.match(r"^[a-zà-ü]", s):
                text = text[:-1] + s  # césure en fin de ligne
            else:
                text = f"{text} {s}"
        para = []
        if article is not None:
            article.x = f"{article.x}\n{text}" if article.x else text
        else:
            blocs.append(Bloc("p", text))

    for kind, s in items:
        if kind in ("h1", "h2", "h3"):
            flush_para()
            article = None
            pending_head = Bloc("h", s, n=int(kind[1]))
            blocs.append(pending_head)
            continue
        head = article_header(s, langue)
        if head is not None and not head[2] and kind == "line" and para and not _ends_sentence(para[-1]):
            head = None  # « الفصل 12 من هذه المجلة… » en début de ligne : renvoi, pas un nouvel article
        if head is not None:
            flush_para()
            num, rest, _ = head
            article = Bloc("a", "", num=num, note=article_note(s, langue))
            blocs.append(article)
            pending_head = None
            if rest:
                para = [rest]
                if kind != "line":
                    flush_para()
            continue
        level = heading_level(s, langue)
        if level is not None and (kind != "para" or len(s) < 120):
            flush_para()
            article = None
            pending_head = Bloc("h", s, n=level)
            blocs.append(pending_head)
            continue
        if pending_head is not None and kind in ("line", "strong") and len(s) < 120 and not para \
                and not _ends_sentence(s) and len(pending_head.x) < 60:
            pending_head.x = f"{pending_head.x} — {s}"  # « CHAPITRE II » puis son intitulé à la ligne
            continue
        pending_head = None
        if kind == "line" and is_caps_heading(s, langue) and (not para or _ends_sentence(para[-1])):
            flush_para()
            article = None
            pending_head = Bloc("h", s, n=3)
            blocs.append(pending_head)
            continue
        if kind == "strong" and article is None and len(s) < 160 and not _ends_sentence(s):
            flush_para()
            blocs.append(Bloc("h", s, n=3))
            continue
        if kind == "line":
            new_line = bool(_BULLET.match(s)) or s[:1].isupper() or langue == "ar"
            if para and ((_ends_sentence(para[-1]) and new_line) or _BULLET.match(s)):
                flush_para()
            para.append(s)
        else:
            flush_para()
            para = [s]
            flush_para()
    flush_para()
    return [b for b in blocs if b.x or b.t == "a"]


# ---------------------------------------------------------------------------------------------- références
_KINDS_FR: list[tuple[str, str]] = [
    ("loi", r"loi(?:\s+organique)?(?!\s+de\s+finances?\s+pour)"),
    ("decret_loi", r"d[ée]cret[-\s]loi"),
    ("decret", r"d[ée]cret(?:\s+(?:gouvernemental|pr[ée]sidentiel|beylical))?"),
    ("arrete", r"arr[êe]t[ée]"),
    ("circulaire", r"circulaire"),
    ("reglement", r"r[èe]glement"),
    ("decision", r"d[ée]cision"),
    ("note_commune", r"note\s+commune"),
    ("avis", r"avis|communiqu[ée]"),
]
_KINDS_AR: list[tuple[str, str]] = [
    ("loi", r"(?:ال)?قانون(?:\s+(?:ال)?أساسي)?"),
    ("decret_loi", r"(?:ال)?مرسوم"),
    ("decret", r"(?:ال)?أمر(?:\s+(?:ال)?(?:حكومي|رئاسي))?"),
    ("circulaire", r"(?:ال)?منشور"),
    ("reglement", r"(?:ال)?ترتيب"),
    ("decision", r"(?:ال)?مقرر"),
    ("note_commune", r"(?:ال)?مذكرة\s+(?:ال)?عامة"),
    ("arrete", r"(?:ال)?قرار"),
    ("avis", r"(?:ال)?بلاغ|(?:ال)?رأي"),
]
# Codes reconnus à leur intitulé (FR, AR) : la clé sert à rapprocher les versions des différentes sources.
CODES: dict[str, tuple[str, str]] = {
    "assurances": (r"code\s+des\s+assurances", r"مجلة\s+(?:ال)?تأمين"),
    "irpp_is": (r"code\s+de\s+l.imp[ôo]t\s+sur\s+le\s+revenu|code\s+de\s+l.irpp", r"مجلة\s+(?:ال)?ضريبة\s+على\s+دخل"),
    "obligations_contrats": (r"code\s+des\s+obligations\s+et\s+(?:des\s+)?contrats",
                             r"مجلة\s+(?:ال)?التزامات\s+و\s*(?:ال)?عقود"),
    "commerce_maritime": (r"code\s+de\s+commerce\s+maritime", r"مجلة\s+(?:ال)?تجارة\s+(?:ال)?بحرية"),
}
CODE_TITLES = {
    "assurances": ("Code des assurances", "مجلة التأمين"),
    "irpp_is": ("Code de l'impôt sur le revenu des personnes physiques et de l'impôt sur les sociétés",
                "مجلة الضريبة على دخل الأشخاص الطبيعيين والضريبة على الشركات"),
    "obligations_contrats": ("Code des obligations et des contrats", "مجلة الالتزامات والعقود"),
    "commerce_maritime": ("Code de commerce maritime", "مجلة التجارة البحرية"),
}

_NUM = r"n\s*[°ºo]?\s*\.?\s*(\d{1,4})\s*([-/–_])\s*(\d{1,4})"
_DATE_FR = r"(?:du|en\s+date\s+du)\s*(1\s*er|\d{1,2})\s+([a-zéû]+)\s+(\d{4})"
_DATE_AR = r"(?:(?:ال)?مؤرخة?\s+في|بتاريخ)\s+(\d{1,2})\s+(\S+)\s+(\d{4})"
_DATE_NUM = r"(?:du|en\s+date\s+du|مؤرخة?\s+في|بتاريخ|في)\s*(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})"
_NUM_YEAR = r"n\s*[°ºo]?\s*\.?\s*(\d{1,4})\s+(?:pour\s+l.ann[ée]e|de\s+l.ann[ée]e|de|ann[ée]e)\s+(\d{4})"


def _yy(v: int) -> int:
    return v if v >= 1000 else (1900 + v if v > 30 else 2000 + v)


def _split_number(kind: str, a: str, sep: str, b: str, date_year: int | None) -> tuple[int, int]:
    """(année, numéro) d'après « 92-24 », « 2015-26 », « 03/2018 », « 1/19 »."""
    ia, ib = int(a), int(b)
    if len(a) == 4 and 1800 <= ia <= 2100:
        return ia, ib
    if len(b) == 4 and 1800 <= ib <= 2100:
        return ib, ia
    if sep == "/" or kind in ("reglement", "decision", "circulaire", "note_commune"):
        first = (_yy(ib), ia)
        second = (_yy(ia), ib)
    else:
        first = (_yy(ia), ib)
        second = (_yy(ib), ia)
    if date_year is not None and first[0] != date_year and second[0] == date_year:
        return second
    return first


def _date_fr(m: re.Match[str]) -> str | None:
    day = 1 if "er" in m.group(1) else int(m.group(1))
    month = MOIS_FR.get(m.group(2).lower())
    return f"{int(m.group(3)):04d}-{month:02d}-{day:02d}" if month and 1 <= day <= 31 else None


def _date_num(m: re.Match[str]) -> str | None:
    day, month, year = int(m.group(1)), int(m.group(2)), int(m.group(3))
    return f"{year:04d}-{month:02d}-{day:02d}" if 1 <= month <= 12 and 1 <= day <= 31 else None


def _find_date(tail: str, langue: str) -> tuple[int, str | None] | None:
    """Première date du texte (« du 9 mars 1992 », « du 18/05/2018 », « مؤرخ في 9 مارس 1992 ») : (position, ISO)."""
    found = []
    m = re.search(_DATE_AR if langue == "ar" else _DATE_FR, tail)
    if m:
        found.append((m.start(), _date_ar(m) if langue == "ar" else _date_fr(m)))
    n = re.search(_DATE_NUM, tail)
    if n:
        found.append((n.start(), _date_num(n)))
    return min(found, key=lambda t: t[0]) if found else None


def _date_ar(m: re.Match[str]) -> str | None:
    month = MOIS_AR.get(m.group(2))
    day = int(m.group(1))
    return f"{int(m.group(3)):04d}-{month:02d}-{day:02d}" if month and 1 <= day <= 31 else None


def detect_code(text: str) -> str | None:
    low = text.lower()
    for key, (fr, ar) in CODES.items():
        if re.search(fr, low) or re.search(ar, text):
            return key
    return None


def parse_reference(title: str, langue: str, body: str = "") -> Reference:
    """Type, numéro, année et date du texte, lus dans son intitulé puis, à défaut, au début du texte."""
    head: list[str] = []
    for line in body[:1500].split("\n"):
        if _VISA.match(line) or re.match(r"^\s*(?:le\s+pr[ée]sident|au\s+nom\s+du\s+peuple|باسم\s+الشعب)", line, re.I):
            break
        head.append(line)
    for text in (title, " ".join(head)[:500]):
        text = _HARAKAT.sub("", _clean(text))
        if not text:
            continue
        ref = _parse_ar(text) if langue == "ar" or detect_lang(text) == "ar" else _parse_fr(text)
        if ref.type and (ref.numero is not None or ref.date) and (ref.annee is None or 1850 <= ref.annee <= 2035):
            return ref
    return Reference()


def _parse_fr(text: str) -> Reference:
    low = text.lower()
    nc = re.search(r"\bnc\s*(\d{2})\b|norme\s+comptable\s+(?:n\s*°\s*)?(\d{2})\b", low)
    if nc:
        return Reference(type="norme", numero=int(nc.group(1) or nc.group(2)))
    hits = sorted(((m.start(), m.end(), kind) for kind, pat in _KINDS_FR for m in re.finditer(rf"\b(?:{pat})\b", low)),
                  key=lambda h: h[0])
    for _start, end, kind in hits:
        tail = low[end:end + 160]
        dm = _find_date(tail, "fr")
        date = dm[1] if dm else None
        nm = re.search(_NUM, tail[:90])
        if nm and (dm is None or nm.start() < dm[0] + 60):
            year, num = _split_number(kind, nm.group(1), nm.group(2), nm.group(3),
                                      int(date[:4]) if date else None)
            return Reference(type=kind, numero=num, annee=year, date=date)
        ny = re.search(_NUM_YEAR, tail[:90])
        if ny:
            return Reference(type=kind, numero=int(ny.group(1)), annee=int(ny.group(2)), date=date)
        if dm and dm[0] < 70 and date:
            return Reference(type=kind, annee=int(date[:4]) if date else None, date=date)
    return Reference()


def _parse_ar(text: str) -> Reference:
    hits = sorted(((m.start(), m.end(), kind) for kind, pat in _KINDS_AR for m in re.finditer(pat, text)),
                  key=lambda h: (h[0], -h[1]))
    for _start, end, kind in hits:
        tail = text[end:end + 160]
        k = kind
        if kind == "arrete" and re.search(r"الهيئة العامة للتأمين|لجنة التحاليل المالية|هيئة", tail[:60]):
            k = "decision"
        dm = _find_date(tail, "ar")
        date = dm[1] if dm else None
        nm = re.search(r"عدد\s*(\d{1,4})\s*(?:لسنة\s*(\d{4})|([-/])\s*(\d{2,4}))?", tail[:90])
        if nm:
            if nm.group(2):
                year, num = int(nm.group(2)), int(nm.group(1))
            elif nm.group(4):
                year, num = _split_number(k, nm.group(1), nm.group(3), nm.group(4),
                                          int(date[:4]) if date else None)
            elif date:
                year, num = int(date[:4]), int(nm.group(1))
            else:
                continue
            return Reference(type=k, numero=num, annee=year, date=date)
        if dm and dm[0] < 70 and date:
            return Reference(type=k, annee=int(date[:4]), date=date)
    return Reference()


# ---------------------------------------------------------------------------------------------- modificatifs
_AMEND_FR = re.compile(r"\b(modifi|compl[ée]t|abrog|ajout|remplac|ins[ée]r|nouvelle\s+r[ée]daction|tel\s+que)\w*",
                       re.I)
_REF_FR = re.compile(
    r"\b(loi(?:\s+organique)?|l\.?\s*f\.?(?:\s*c\.?|\s+compl[ée]mentaire)?|lfc|d[ée]cret[-\s]loi|d\.?\s*l\.?|"
    r"d[ée]cret(?:\s+gouvernemental|\s+pr[ée]sidentiel)?|arr[êe]t[ée])\s*(?:n\s*[°º]?\s*)?(\d{2,4})\s*-\s*(\d{1,4})",
    re.I,
)
_AMEND_AR = re.compile(r"(نقح|أضيف|ألغي|تمم|عوض|أدرج|تنقيح|إضافة|إلغاء|إتمام)\w*")
_REF_AR = re.compile(
    r"(ق\s*\.\s*م|قانون\s+المالية|القانون(?:\s+الأساسي)?|قانون(?:\s+أساسي)?|الأمر(?:\s+الحكومي)?|أمر|المرسوم|مرسوم)"
    r"[^،؛()\n]{0,25}?عدد\s*(\d{1,4})(?:\s*لسنة\s*(\d{4}))?"
    r"(?:[^،؛()\n]{0,25}?في\s*(?:(\d{4})/\d{1,2}/\d{1,2}|\d{1,2}/\d{1,2}/(\d{4})|\d{1,2}\s+\S+\s+(\d{4})))?"
)
_VISA = re.compile(r"^\s*(?:vu\b|وعلى|بعد الاطلاع|على\s+معنى|و\s*على)", re.I)


def _kind_of(label: str) -> str:
    low = label.lower().replace(" ", "")
    if low.startswith(("lf", "l.f", "loi", "ق", "قانون", "القانون")):
        return "loi"
    if low.startswith(("décret-loi", "decret-loi", "décretloi", "decretloi", "d.l", "dl", "مرسوم", "المرسوم")):
        return "decret_loi"
    if low.startswith(("décret", "decret", "أمر", "الأمر")):
        return "decret"
    return "arrete"


def amendments(blocs: Iterable[Bloc], langue: str) -> list[dict[str, Any]]:
    """Textes modificatifs cités dans le corps (« modifié par la loi n° 2008-08 », « نقح بالقانون عدد … »).

    Les visas (« Vu … ») citent les textes de référence et non les modifications : ils sont exclus."""
    found: dict[tuple[str, int, int], dict[str, Any]] = {}
    for b in blocs:
        for para in ([f"({b.note})"] if b.note else []) + b.x.split("\n"):
            if _VISA.match(para):
                continue
            verb = _AMEND_AR if langue == "ar" else _AMEND_FR
            for vm in verb.finditer(para):
                seg = para[vm.start():vm.start() + 260]
                close = seg.find(")")
                if close > 0:
                    seg = seg[:close]
                if langue == "ar":
                    for m in _REF_AR.finditer(seg):
                        year_s = m.group(3) or m.group(4) or m.group(5) or m.group(6)
                        if not year_s:
                            continue
                        key = (_kind_of(m.group(1)), int(year_s), int(m.group(2)))
                        found.setdefault(key, {"type": key[0], "annee": key[1], "numero": key[2]})
                else:
                    for m in _REF_FR.finditer(seg):
                        a, b2 = m.group(2), m.group(3)
                        year, num = _split_number(_kind_of(m.group(1)), a, "-", b2, None)
                        if not 1900 <= year <= 2100:
                            continue
                        key = (_kind_of(m.group(1)), year, num)
                        found.setdefault(key, {"type": key[0], "annee": key[1], "numero": key[2]})
    return sorted(found.values(), key=lambda d: (d["annee"], d["numero"]))


def toc(blocs: list[Bloc]) -> list[dict[str, Any]]:
    """Table des matières : titres (index du bloc) ; les articles en dépendent pour la navigation."""
    return [{"i": i, "n": b.n or 1, "x": b.x[:160]} for i, b in enumerate(blocs) if b.t == "h"]
