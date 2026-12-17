"""États financiers takaful publiés en arabe (Al Baraka / الأمانة تكافل) : conversion au modèle codé français.

Les états arabes suivent le modèle des NCT 41 à 43 avec des codes arabes (« أصل 3 » pour AC3, « خصم 3 » pour PA3,
« مال ذاتي 6 » pour CP6, « أرعو 1 » pour PRG1, « أعع 1 » pour CHF1…). Le texte se lit de droite à gauche : code à
droite, montants à gauche, colonnes dans l'ordre inverse du modèle français. Chaque ligne codée est réécrite
« AC3 … montants » avec les colonnes remises dans l'ordre français (fonds des adhérents, opérateur, combiné de N
puis de N-1 ; brut, cessions, net, net N-1 pour les états techniques) : `etats_financiers.extract` fait ensuite
la lecture et tous ses contrôles comptables, comme pour un état en français.

La couche texte de certains exercices est arabe mais mal encodée (police aux glyphes décalés : « خصى » pour
« خصم », « يا ل راذٍ » pour « مال ذاتي ») ; les deux graphies sont reconnues. Les montants, eux, sont intacts."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from itertools import pairwise

_AR = re.compile(r"[\u0600-\u06ff]")
_MARKS = re.compile(r"[\u200e\u200f\u202a-\u202e\u2066-\u2069\u0640]")    # sens d'écriture, tatweel
_AMOUNT = re.compile(r"(?<![\d\w])-?\d{1,3}(?: \d{3})*(?![\d\w])|(?<![\w\d])-(?![\w\d])")

# codes arabes → préfixe du modèle français (graphie correcte | graphie de la couche texte mal encodée)
_CODES: list[tuple[re.Pattern[str], str]] = [
    (re.compile(r"أ\s?ص\s?ل\s*-?\s*(\d{1,4})(?!\d)"), "AC"),
    (re.compile(r"خ\s?ص\s?[مى]\s*(\d{1,4})(?!\d)"), "PA"),
    (re.compile(r"(?:م|ي)\s?ا\s?ل\s+(?:ذ\s?ا\s?[تئ]\s?ي|ر\s?ا\s?ذ\s?ٍ)\s*-?\s*(\d)(?![\d-])"), "CP"),
    (re.compile(r"أ\s?ص\s?[وى]\s?ل\s+ص\s?ا\s?ف\s?[يُب]\s?[ةح]\s*[-.]?\s*(\d)(?!\d)"), "AN"),
    (re.compile(r"أ\s?ر\s?ع\s?[وم]\s*(\d{1,3})(?!\d)"), "PRG"),
    (re.compile(r"أ\s?ع\s?ع\s?[وم]\s*(\d{1,3})(?!\d)"), "CHG"),
    (re.compile(r"أ\s?ر\s?ع\s*(\d{1,3})(?!\d)"), "PRF"),
    (re.compile(r"أ\s?ع\s?ع\s*(\d{1,3})(?!\d)"), "CHF"),
]

# lignes de total sans code, réécrites avec le libellé que le lecteur français reconnaît (espaces retirées ;
# article « ال » sous ses formes extraites : « األ », « ان », « نه »…)
_ART = "[الأإآنه]{0,4}"
_SUM = "(?:مجموع|يدًىع)"
_TOTALS: list[tuple[re.Pattern[str], str]] = [
    (re.compile(f"^{_SUM}{_ART}(?:موال|يىال){_ART}(?:ذاتية|زاذُح)و{_ART}(?:خصوم|خصىو)$"),
     "Total des capitaux propres et du passif"),
    (re.compile(f"^{_SUM}{_ART}(?:صول|صىل)$"), "Total de l'actif"),
    (re.compile(f"^{_ART}(?:نتيجة|ُرُدح){_ART}(?:صافية|صافُح){_ART}(?:سنة|سُح){_ART}(?:محاسبية|ًساسثُح)$"),
     "Résultat net de l'exercice"),
]


@dataclass
class Row:
    label: str                        # libellé arabe (droite → gauche), sans les montants
    amounts: list[tuple[int, str]]    # (position du bord droit, montant) de gauche à droite


def is_arabic_statement(text: str) -> bool:
    """Vrai si les premières pages sont des états en arabe (codes « أصل », « خصم »…)."""
    head = _MARKS.sub("", "\f".join(text.split("\f")[:8]))
    return len(_AR.findall(head)) > 2000 and len(re.findall(r"أ\s?ص\s?ل\s*\d", head)) >= 5


def code_of(label: str) -> str | None:
    s = _MARKS.sub("", label)
    for rx, prefix in _CODES:
        if m := rx.search(s):
            return f"{prefix}{m.group(1)}"
    return None


def total_of(label: str) -> str | None:
    s = re.sub(r"[\s|!.]", "", _MARKS.sub("", label))
    for rx, fr in _TOTALS:
        if rx.match(s):
            return fr
    return None


def text_rows(page: str) -> list[Row]:
    """Lignes d'une page de la couche texte : montants (à gauche des lettres arabes) et libellé."""
    out = []
    for raw in page.splitlines():
        ln = _MARKS.sub("", unicodedata.normalize("NFKC", raw))     # formes de présentation (« ﻣﺟﻣوع »)
        first_ar = m.start() if (m := _AR.search(ln)) else len(ln)
        amounts = [(m.end(), m.group(0)) for m in _AMOUNT.finditer(ln[:first_ar])]
        out.append(Row(ln[first_ar:].strip(), amounts))
    return out


def _columns(rows: list[Row], n: int) -> list[int]:
    """Positions (bord droit) des `n` colonnes de montants : lignes qui en ont exactement `n`, médiane."""
    full = [r for r in rows if len(r.amounts) == n]
    if not full:
        return []
    return [sorted(r.amounts[i][0] for r in full)[len(full) // 2] for i in range(n)]


def _cells(row: Row, cols: list[int]) -> list[str | None] | None:
    """Montants rangés par colonne (None : case vide) ; None si la ligne n'entre pas dans les colonnes. Le numéro
    de note, imprimé entre les montants et le libellé, est retiré ; une ligne qui a exactement autant de montants
    que de colonnes est rangée dans l'ordre (montants serrés, séparés d'une seule espace)."""
    amounts = list(row.amounts)
    while len(amounts) > len(cols) and re.fullmatch(r"\d{1,2}", amounts[-1][1]):
        amounts.pop()
    if len(amounts) == len(cols):
        return ["0" if t == "-" else t for _, t in amounts]
    cells: list[str | None] = [None] * len(cols)
    width = min((b - a for a, b in pairwise(cols)), default=20)
    for end, txt in amounts:
        k = min(range(len(cols)), key=lambda i: abs(cols[i] - end))
        if abs(cols[k] - end) > width / 2:
            continue                       # numéro de note, hors des colonnes de montants
        if cells[k] is not None:
            return None
        cells[k] = "0" if txt == "-" else txt
    return cells


def convert_page(rows: list[Row], ncols: int) -> list[str]:
    """Lignes codées au format français, colonnes inversées (ordre du modèle français)."""
    cols = _columns(rows, ncols)
    if len(cols) != ncols:
        return []
    out: list[str] = []
    pending: tuple[str, str] | None = None        # ligne codée sans montant (montants sur la ligne voisine)
    prev_cells: list[str | None] | None = None
    for row in rows:
        code = code_of(row.label)
        name = None if code else total_of(row.label)
        cells = _cells(row, cols) if row.amounts else None
        if cells is not None and not any(c is not None for c in cells):
            cells = None
        if code or name:
            head = code or ""
            label = name or "poste"
            if cells is None:
                # montants imprimés sur la ligne précédente sans code (libellé sur deux lignes), jamais un
                # sous-total « مجموع » (le poste sans montant est alors un en-tête : somme de ses sous-postes)
                if prev_cells is not None and out and out[-1] == "":
                    cells, out[-1] = prev_cells, ""
                else:
                    pending = (head, label)
                    prev_cells = None
                    out.append(_fmt(head, label, None))
                    continue
            out.append(_fmt(head, label, cells))
            pending, prev_cells = None, None
        elif cells is not None and pending is not None and out and out[-1].startswith(pending[0]) \
                and not _subtotal(row.label):
            out[-1] = _fmt(pending[0], pending[1], cells)
            pending, prev_cells = None, None
        else:
            prev_cells = None if _subtotal(row.label) else cells
            out.append("")
            pending = None
    return [ln for ln in out if ln]


def _subtotal(label: str) -> bool:
    """Ligne de sous-total (« مجموع فرعي 3 ») : jamais les montants d'un poste voisin."""
    flat = re.sub(r"[\s|!.]", "", _MARKS.sub("", label))
    return bool(re.match(_SUM, flat) or re.search("فرعي|فشعٍ", flat))


def _fmt(code: str, label: str, cells: list[str | None] | None) -> str:
    s = f"{code:<8}{label:<42}"
    for c in reversed(cells or []):
        s += f"{c or '':>18}"
    return s


_PAGE_KIND = [("actif", 6, re.compile(r"أ\s?ص\s?ل\s*\d")), ("passif", 6, re.compile(r"خ\s?ص\s?[مى]\s*\d")),
              ("technique", 4, re.compile(r"أ\s?[رع]\s?ع"))]


def convert(text: str, max_pages: int = 10) -> str:
    """Texte des états arabes réécrit au modèle codé français (une page convertie par page d'origine)."""
    pages = text.split("\f")
    out = []
    for p in pages[:max_pages]:
        clean = _MARKS.sub("", unicodedata.normalize("NFKC", p))
        best = max(_PAGE_KIND, key=lambda k: len(k[2].findall(clean)))
        if len(best[2].findall(clean)) < 4:
            out.append("")
            continue
        out.append("\n".join(convert_page(text_rows(p), best[1])))
    # date de clôture imprimée en tête du document d'origine (en chiffres), reprise pour l'exercice
    m = re.search(r"31\s*[/.-]\s*12\s*[/.-]\s*((?:19|20)\d{2})", " ".join(pages[:4]))
    if m and out:
        out[0] = f"Etats financiers arrêtés au 31/12/{m.group(1)}\n" + out[0]
    return "\f".join(out + pages[max_pages:])
