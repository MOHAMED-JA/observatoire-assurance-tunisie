"""Indicateurs du secteur publiés par la FTUSA dans son rapport annuel « L'assurance tunisienne en AAAA ».

Trois lectures, toutes contrôlées, rien n'est estimé :

* le tableau « activité globale (affaires directes et acceptations) » : primes émises de chaque société sur trois
  exercices. Une colonne n'est retenue que si la somme des sociétés est égale au total imprimé par la FTUSA ;
  les rangs doivent se suivre (1, 2, 3…) sans trou. Quand le nom d'une société n'est pas dans la couche texte du
  PDF (dessiné en image), il est lu par OCR sur la page, et seulement s'il correspond à une société connue ;
* le taux de pénétration (primes / PIB), cité par la FTUSA ;
* la prime moyenne par habitant (densité), citée par la FTUSA.

Les parts de marché et le HHI qui en découlent sont calculés par l'observatoire et le disent."""

from __future__ import annotations

import re
import subprocess
import tempfile
import unicodedata
from collections.abc import Callable
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation
from pathlib import Path

VERSION = 3  # 2 : annexe « chiffre d'affaires par branche et par entreprise » ; 3 : pages tournées, tableau transposé

# Montant en dinars : groupes de trois chiffres séparés par une espace (« 3 819 632 341 »), au moins un million.
_AMOUNT = re.compile(r"(?<![\d,])\d{1,3}(?: \d{3}){2,}(?![\d,])")
# Dans une ligne de société, un petit montant (« 526 ») compte aussi ; les pourcentages ont une virgule.
_ROW_AMOUNT = re.compile(r"(?<![\d,.])\d{1,3}(?: \d{3})*(?![\d,])")
_RANK = re.compile(r"^\s*(\d{1,2})\s*[.\-)]?\s+(?=\S)")
_YEARS = re.compile(r"\b((?:19|20)\d{2})\b")
# Abréviations propres aux tableaux de la FTUSA (« ASS. BIAT », « ATTIJARI.ASSUR. », « G/CTAMA » = Groupe CTAMA).
_FTUSA_DROP = {"ASS", "ASSI", "ASSUR", "G", "GROUPE"}
_FTUSA_WORDS = {"TAK": "TAKAFUL", "MAGH": "MAGHREBIA"}   # « MAGH. » dans le rapport 2009
_FTUSA_NAMES = {"Z TAKAFUL": "ZITOUNA TAKAFUL", "CREDIT": "ASSURCREDIT"}   # annexe par branche : « Z.TAKAFUL »…


def amounts(text: str) -> list[int]:
    return [int(m.group().replace(" ", "")) for m in _AMOUNT.finditer(text)]


def row_amounts(text: str) -> list[int]:
    return [v for v in (int(m.group().replace(" ", "")) for m in _ROW_AMOUNT.finditer(text)) if v >= 100]


def label_key(label: str, company_key: Callable[[str], str]) -> str:
    """Nom du tableau FTUSA → clé de société (mêmes règles que le reste de la collecte, abréviations en plus)."""
    words = [_FTUSA_WORDS.get(w, w) for w in re.split(r"[^A-Za-z0-9]+", label.upper()) if w and w not in _FTUSA_DROP]
    name = " ".join(words)
    return company_key(_FTUSA_NAMES.get(name, name))


@dataclass
class Row:
    rang: int | None
    libelle: str | None
    montants: list[int]


@dataclass
class Table:
    page: int                     # numéro de page (1 = première)
    annees: list[int]             # exercice de chaque colonne de montants, de gauche à droite
    rows: list[Row]
    total_line: str
    columns: dict[int, list[int]] = field(default_factory=dict)   # exercice → montant de chaque ligne (contrôlé)
    problems: list[str] = field(default_factory=list)


def _split_row(line: str) -> Row | None:
    """« 13. ATTIJARI Assurances 112 230 707 3,52 … » → rang, libellé, montants. Une ligne de montants sans libellé
    (nom dessiné en image) donne un rang et un libellé vides."""
    if re.match(r"\s*TOTAL\b", line, re.I):
        total = amounts(line)
        return Row(None, None, total) if total else None
    m = _RANK.match(line)
    if m:
        rest = line[m.end():]
        first = re.search(r"\d", rest)
        name = rest[: first.start()] if first else rest
        name = re.sub(r"[\s\d,*-]+$", "", re.sub(r"\s+", " ", name)).strip(" -")
        if re.search(r"[A-Za-zÀ-ÿ]{2}", name):
            found = row_amounts(rest[len(name):] if first is None else rest[first.start():])
            return Row(int(m.group(1)), name, found) if found else None
    found = amounts(line)
    if not found or re.search(r"[A-Za-zÀ-ÿ]{2}", line):
        return None
    return Row(None, None, found)


def find_table(pages: list[str], report_year: int) -> Table | None:
    """Tableau des primes par société de l'activité globale, sur une page qui annonce « le chiffre d'affaires
    global du secteur » ou sur la suivante. S'il y en a plusieurs, le plus grand total l'emporte (les tableaux par
    branche ont un total plus petit)."""
    found: list[Table] = []
    for start, p in enumerate(pages):
        if not re.search(r"chiffre d.affaires global", p, re.I):
            continue
        for i in (start, start + 1):
            if i < len(pages):
                t = _table_on_page(pages[i], i + 1, report_year)
                if t and all(t.page != f.page for f in found):
                    found.append(t)
    return max(found, key=lambda t: max(amounts(t.total_line) or [0])) if found else None


def _table_on_page(text: str, page: int, report_year: int) -> Table | None:
    rows: list[Row] = []
    years: list[int] = []
    for line in text.split("\n"):
        row = _split_row(line)
        if row is None:
            ys = [int(y) for y in _YEARS.findall(line)]
            if not rows and len(ys) >= 2 and ys == sorted(ys) and ys[-1] == report_year:
                years = ys
            continue
        biggest = max((max(r.montants) for r in rows), default=0)
        if row.rang is None and len(rows) >= 8 and max(row.montants) > 2 * biggest:
            return Table(page, years or [report_year], rows, line)
        rows.append(row)   # ligne sans libellé (nom dessiné en image) : rang à confirmer par OCR
    return None


def ocr_lines(content: bytes, page: int) -> list[str]:
    """Texte OCR (français) d'une page, ligne par ligne ; vide si Tesseract n'est pas installé."""
    from oat import ocr

    if not ocr.available():
        return []
    with tempfile.TemporaryDirectory() as tmp:
        pdf = Path(tmp) / "r.pdf"
        pdf.write_bytes(content)
        png = ocr._render(pdf, page, Path(tmp))
        text = ocr._tesseract(png, "fra", "lines") if png else ""
    return [ln for ln in text.split("\n") if ln.strip()]


def fill_names(table: Table, lines: list[str], known: Callable[[str], bool]) -> None:
    """Libellés absents de la couche texte, lus dans le texte OCR de la page : la ligne qui commence par le rang
    (« 12. ZITOUNA TAKAFUL ») ou, à défaut, celle qui précède le rang suivant. Le nom n'est gardé que s'il
    désigne une société connue ; sinon la ligne reste sans nom et l'exercice est écarté par le contrôle."""
    def name_of(line: str) -> str:
        line = re.sub(r"^\W{0,3}(?:\d{1,2}|[lLI|!])?\s*[.,]?\s*", "", line)
        words = []
        for w in line.split():
            if re.search(r"\d", w):
                break
            words.append(w)
        return " ".join(words).strip(" .,|")

    def rank_line(rang: int) -> int | None:
        num = "(?:1|[lLI|!])" if rang == 1 else str(rang)   # « 1. » souvent lu « L. » ou « |, »
        return next((j for j, ln in enumerate(lines) if re.match(rf"^\W{{0,2}}{num}\s*[.,]\s*[A-Za-z]", ln)), None)

    for idx, row in enumerate(table.rows):
        if row.libelle is not None:
            continue
        rang = idx + 1
        candidates = []
        j = rank_line(rang)
        if j is not None:
            candidates.append(lines[j])
        j = rank_line(rang + 1)
        if j:
            candidates.append(lines[j - 1])
        for c in candidates:
            name = name_of(c)
            if name and known(name):
                row.rang, row.libelle = rang, name
                break


def check(table: Table) -> None:
    """Rangs 1…n sans trou ; pour chaque colonne, somme des sociétés = total imprimé (à un dinar près par ligne,
    les montants étant arrondis). Une société absente d'un exercice (entrée plus tard) compte pour zéro, les
    montants étant alignés sur la colonne la plus récente."""
    ranks = [r.rang for r in table.rows]
    if ranks != list(range(1, len(ranks) + 1)):
        missing = sum(1 for r in table.rows if r.libelle is None)
        table.problems.append(f"rangs incomplets ({missing} société(s) sans nom lisible)" if missing
                              else "rangs non consécutifs")
        return
    totals = amounts(table.total_line)
    ncol = max(len(r.montants) for r in table.rows)
    annees = table.annees[-ncol:] if len(table.annees) >= ncol else \
        list(range(table.annees[-1] - ncol + 1, table.annees[-1] + 1))
    for k in range(ncol):
        off = ncol - k
        col = [r.montants[-off] if len(r.montants) >= off else 0 for r in table.rows]
        s = sum(col)
        if any(abs(s - t) <= len(col) for t in totals):
            table.columns[annees[k]] = col
        else:
            table.problems.append(f"{annees[k]} : somme des sociétés {s:,} ≠ total publié".replace(",", " "))


def _dec(s: str) -> Decimal | None:
    try:
        return Decimal(s.replace(" ", "").replace(",", "."))
    except InvalidOperation:
        return None


_PEN = re.compile(
    r"taux de p[ée]n[ée]tration de l.assurance tunisienne.{0,200}?pass[ée] de\s+(\d+[,.]\d+)\s*%\s*en\s+(\d{4})"
    r"\s+et\s+(?:de\s+)?(\d+[,.]\d+)\s*%\s*en\s+(\d{4})\s+à\s+(\d+[,.]\d+)\s*%\s*en\s+(\d{4})", re.I | re.S)
_DENS = re.compile(
    r"prime\s+d.assurance\s+moyenne\s+par\s+habitant\s+est\s+pass[ée]e\s+de\s+(\d+(?:[,.]\d+)?)\s*(?:DT|dinars)"
    r"\s+en\s+(\d{4})(?:\s*\([^)]*\))?,?\s+et\s+(?:de\s+)?(\d+(?:[,.]\d+)?)\s*(?:DT|dinars)\s+en\s+(\d{4})"
    r"(?:\s*\([^)]*\))?\s+à\s+(\d+(?:[,.]\d+)?)\s*(?:DT|dinars)\s+en\s+(\d{4})", re.I | re.S)


def _triplets(m: re.Match[str]) -> list[tuple[int, Decimal]]:
    out = []
    for v, y in ((m.group(1), m.group(2)), (m.group(3), m.group(4)), (m.group(5), m.group(6))):
        d = _dec(v)
        if d is not None:
            out.append((int(y), d))
    return out


def penetration(pages: list[str]) -> dict[int, tuple[Decimal, int]]:
    """Taux de pénétration (primes / PIB, en %) cités par la FTUSA → {exercice: (taux, page)}.
    Une valeur hors de 0,5 – 10 % (faute de frappe du rapport, « 240 % ») est écartée."""
    out: dict[int, tuple[Decimal, int]] = {}
    for i, p in enumerate(pages):
        flat = re.sub(r"\s+", " ", p)
        for m in _PEN.finditer(flat):
            for y, v in _triplets(m):
                if Decimal("0.5") <= v <= 10:
                    out[y] = (v, i + 1)
    return out


def densite(pages: list[str]) -> dict[int, tuple[Decimal, int]]:
    """Prime moyenne par habitant (en dinars) citée par la FTUSA → {exercice: (valeur, page)} : phrase des rapports
    récents, ou ligne « Primes par habitant (en DT) » du tableau des rapports plus anciens."""
    out: dict[int, tuple[Decimal, int]] = {}
    for i, p in enumerate(pages):
        flat = re.sub(r"\s+", " ", p)
        for m in _DENS.finditer(flat):
            for y, v in _triplets(m):
                if 10 <= v <= 5000:
                    out[y] = (v, i + 1)
        lines = p.split("\n")
        for n, line in enumerate(lines):
            if not re.match(r"\s*Primes? par habitant\s*\(en (?:DT|dinars)\)", line, re.I):
                continue
            vals = [_dec(v) for v in re.findall(r"\d+[,.]\d+", line)]
            head = next((lines[k] for k in range(n - 1, max(n - 6, -1), -1) if len(_YEARS.findall(lines[k])) >= 2),
                        None)
            if head is None:
                continue
            ys = [int(y) for y in _YEARS.findall(head)]
            if len(ys) == len(vals):
                for y, cell in zip(ys, vals, strict=True):
                    if cell is not None and 10 <= cell <= 5000:
                        out.setdefault(y, (cell, i + 1))
    return out


_CA = re.compile(
    r"En\s+(\d{4}),?\s+le\s+chiffre\s+d.affaires\s+global\s+du\s+secteur\s+des\s+assurances\s*\([^)]*\)\s*s.(?:é|e)l(?:è|e)ve"
    r"\s+à\s+(\d{1,3}(?:[ .]\d{3})*,\d+)\s*MD\s+contre\s+(\d{1,3}(?:[ .]\d{3})*,\d+)\s*MD\s+en\s+(\d{4})\s+et\s+"
    r"(\d{1,3}(?:[ .]\d{3})*,\d+)\s*MD\s+en\s+(\d{4})", re.I | re.S)


def chiffre_affaires(pages: list[str]) -> dict[int, tuple[Decimal, int]]:
    """Primes émises du secteur (affaires directes et acceptations, en millions de dinars) citées par la FTUSA
    → {exercice: (MD, page)} : « En 2024, le chiffre d'affaires global … s'élève à 3 819,632 MD contre … »."""
    out: dict[int, tuple[Decimal, int]] = {}
    for i, p in enumerate(pages):
        flat = re.sub(r"\s+", " ", p)
        for m in _CA.finditer(flat):
            for y, v in ((m.group(1), m.group(2)), (m.group(4), m.group(3)), (m.group(6), m.group(5))):
                d = _dec(v.replace(".", ""))
                if d is not None and 100 <= d <= 100_000:
                    out.setdefault(int(y), (d, i + 1))
    return out


def layout_pages(content: bytes) -> list[str]:
    """Texte du PDF page par page, colonnes conservées (pdftotext -layout)."""
    with tempfile.TemporaryDirectory() as tmp:
        pdf = Path(tmp) / "r.pdf"
        pdf.write_bytes(content)
        out = subprocess.run(["pdftotext", "-layout", str(pdf), "-"], capture_output=True, timeout=180, check=True)
    pages = unicodedata.normalize("NFC", out.stdout.decode("utf-8", "replace")).split("\f")
    return pages[:-1] if pages and not pages[-1].strip() else pages
