"""Conseil du Marché Financier : indicateurs d'activité trimestriels des sociétés d'assurance.

1. La liste (Drupal, filtre « Secteur d'assurance et de réassurance ») donne société, trimestre, année,
   date de publication et lien PDF. On ne devine jamais une URL : les noms de fichiers sont irréguliers.
2. Chaque PDF est converti en texte « mis en page » (pdftotext -layout), puis lu par un parseur générique
   piloté par un vocabulaire (sections, branches, unités) : les sociétés n'ont pas toutes la même présentation.
3. Garde-fous : unité obligatoire, ordre des colonnes lu dans les en-têtes, nombre de colonnes cohérent,
   somme des branches = total. Tout écart → le document est refusé ou la section mise en quarantaine.
"""

from __future__ import annotations

import re
import shutil
import subprocess
import unicodedata
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import Decimal
from urllib.parse import urlencode

from bs4 import BeautifulSoup, Tag

from oat.numbers import parse_fr_number
from oat.sources import StructureChanged

LIST_URL = "https://www.cmf.tn/"
SECTOR = "Secteur d'assurance et de réassurance"


def list_page_url(page: int = 0) -> str:
    params = {"q": "indicateurs-d-activit-", "field_secteur_value": SECTOR}
    if page:
        params["page"] = str(page)
    return LIST_URL + "?" + urlencode(params)


# ---------------------------------------------------------------------------- liste des publications

# Émetteurs présents dans la liste « Secteur d'assurance et de réassurance » du CMF sans être des assureurs.
NON_ASSUREURS = frozenset({"ELECTROSTAR"})


def is_insurer(societe: str) -> bool:
    return squash(societe).upper() not in {squash(n).upper() for n in NON_ASSUREURS}


@dataclass(frozen=True)
class Publication:
    societe: str
    trimestre: int
    annee: int
    date_publication: date
    url_pdf: str


def parse_listing(html: str) -> list[Publication]:
    soup = BeautifulSoup(html, "lxml")
    content = soup.find("div", class_="view-content")
    if content is None:
        if soup.find("form", id=re.compile("views-exposed-form-indicateurs")):
            return []  # page valide mais vide (au-delà de la dernière page)
        raise StructureChanged("cmf_indic_trim", "bloc « view-content » de la liste introuvable")
    out: list[Publication] = []
    for row in content.find_all("div", class_="views-row"):
        def field_text(name: str, _row: Tag = row) -> str | None:
            el = _row.find("div", class_=f"field-name-{name}")
            return el.get_text(" ", strip=True) if el else None

        societe = field_text("field-soci-t-")
        trim = field_text("field-trimestre")
        annee = field_text("field-ann-e-indicateurs")
        date_el = row.find("span", class_="date-display-single")
        link = row.find("a", href=re.compile(r"\.pdf$", re.I))
        if not (societe and trim and annee and date_el and link):
            extrait = row.get_text(" ", strip=True)[:120]
            raise StructureChanged("cmf_indic_trim", f"ligne de liste incomplète : {extrait}")
        m = re.match(r"(\d)", trim)
        if not m or not re.fullmatch(r"(19|20)\d{2}", annee):
            raise StructureChanged("cmf_indic_trim", f"trimestre/année illisibles : {trim!r} {annee!r}")
        iso = str(date_el.get("content", ""))[:10]
        out.append(Publication(societe.strip(), int(m.group(1)), int(annee), date.fromisoformat(iso),
                               str(link["href"]).strip()))
    return out


# ---------------------------------------------------------------------------- PDF → texte

def pdf_to_text(content: bytes) -> str:
    exe = shutil.which("pdftotext")
    if exe is None:
        raise RuntimeError("pdftotext (poppler-utils) est requis pour lire les PDF du CMF")
    res = subprocess.run([exe, "-layout", "-enc", "UTF-8", "-", "-"], input=content, capture_output=True,
                         timeout=120, check=False)
    if res.returncode != 0:
        raise StructureChanged("cmf_indic_trim", f"PDF illisible : {res.stderr.decode(errors='replace')[:200]}")
    return res.stdout.decode("utf-8", errors="replace")


# ---------------------------------------------------------------------------- vocabulaire

def squash(s: str) -> str:
    """Minuscules, sans accents, sans espaces ni ponctuation : rend « Prim e s Em is e s » lisible."""
    s = unicodedata.normalize("NFKD", s.lower())
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"[^a-z0-9]", "", s)


# Sections (indicateur de base). L'ordre compte : la première correspondance gagne.
SECTIONS: list[tuple[str, re.Pattern[str]]] = [
    ("nb_sinistres_declares", re.compile(r"sinistresdeclares.*nombre|nombre.*sinistres")),
    ("primes_acquises", re.compile(r"primesacquises")),
    ("primes_cedees", re.compile(r"primescedees|^retrocession")),
    ("primes_emises", re.compile(r"primesemises|primesetacceptees|^primes$|^acceptation")),
    ("commissions", re.compile(r"commissions")),
    ("sinistres_regles", re.compile(r"sinistresregles")),
    ("charges_sinistres", re.compile(r"chargesdesinistres|chargedesinistres")),
    ("produits_placements", re.compile(r"produitsdesplacements|produitsdeplacements|produitdesplacements|"
                                       r"produitsfinanciers")),
]
# Sections connues mais non exploitées : elles interrompent la section en cours.
IGNORED_SECTIONS = re.compile(r"chargesdacquisition|^net$|soldederetrocession|provisions")
# Fin des tableaux : au-delà, ce sont des notes méthodologiques (ne jamais y lire de chiffres).
STOP_MARKERS = re.compile(r"basesretenues|faitssaillants|^commentaires|^remarque")
_PREFIXES = re.compile(r"^(acceptation|retrocession)")

BRANCHES: list[tuple[str, re.Pattern[str]]] = [
    ("total", re.compile(r"^total(general|des?primes)?$|^totalgeneral")),
    ("non_vie", re.compile(r"(total)?nonvie")),
    ("vie_prevoyance", re.compile(r"prevoyance")),
    ("vie_epargne", re.compile(r"epargne")),
    ("vie", re.compile(r"^(total)?vie(etcapitalisation)?$")),
    ("auto", re.compile(r"^auto")),
    ("sante", re.compile(r"sante|maladie|groupe")),
    ("transport", re.compile(r"transport|maritime")),
    ("aviation", re.compile(r"aviation")),
    ("risques_techniques", re.compile(r"engineering|risquestechniques")),
    ("accidents_rd", re.compile(r"^accidents")),
    ("incendie_rd", re.compile(r"incendie|iard|risquesdivers|multirisque")),
    ("takaful", re.compile(r"takaful")),
    ("autres", re.compile(r"^autres")),
]
LEAF_BRANCHES = {"vie", "auto", "sante", "transport", "aviation", "risques_techniques", "accidents_rd",
                 "incendie_rd", "takaful", "autres"}

_NUM = re.compile(r"^-?\(?\d{1,3}(?:[  ]\d{3})*(?:,\d+)?\)?$|^-$")


def detect_unit_factor(text: str) -> Decimal:
    """Facteur pour convertir en milliers de dinars (kTND)."""
    sq = squash(text[:6000])
    # « (Unité : 1000 | dinars) » : libellé coupé sur deux lignes d'un en-tête de tableau
    if re.search(r"1000dinars|1000dt|milledinars|milliersdedinars|enkdt|kdt|ktnd|enmilliersde|unite1000", sq):
        return Decimal(1)
    if re.search(r"endt|entnd|endinars|\btnd\b", sq) or re.search(r"\b(TND|DT)\b", text[:6000]):
        return Decimal("0.001")
    raise StructureChanged("cmf_indic_trim", "unité (DT / KDT / 1000 dinars) introuvable")


def match_section(sq: str) -> str | None:
    for code, pat in SECTIONS:
        if pat.search(sq):
            return code
    return None


def match_branch(sq: str) -> str | None:
    for code, pat in BRANCHES:
        if pat.search(sq):
            return code
    return None


# ---------------------------------------------------------------------------- lecture d'un PDF

@dataclass(frozen=True)
class Cell:
    indicateur: str    # ex. primes_emises
    branche: str       # ex. auto, total
    periode: str       # 2026-T3 | 2026-T3-cumul | 2025
    debut: date
    fin: date
    valeur: Decimal    # kTND (ou nombre)
    page: int


@dataclass
class ParsedReport:
    cells: list[Cell] = field(default_factory=list)
    avertissements: list[str] = field(default_factory=list)
    sections_suspectes: dict[str, str] = field(default_factory=dict)  # indicateur → motif


_Q_START = {1: (1, 1), 2: (4, 1), 3: (7, 1), 4: (10, 1)}
_Q_END = {1: (3, 31), 2: (6, 30), 3: (9, 30), 4: (12, 31)}


def _split_row(line: str) -> tuple[str, list[str]] | None:
    """« Automobile      54 995     53 146 … » → (« Automobile », [« 54 995 », …])."""
    parts = [p.strip() for p in re.split(r"\s{2,}", line.strip()) if p.strip()]
    values: list[str] = []
    while parts and _NUM.match(parts[-1]):
        values.insert(0, parts.pop())
    if not values:
        return None
    return " ".join(parts), values


def _to_decimal(raw: str) -> Decimal:
    neg = raw.startswith("(") and raw.endswith(")")
    v = parse_fr_number(raw.strip("()"))
    if v is None:
        return Decimal(0)
    return -v if neg else v


_YEAR4 = re.compile(r"(?<!\d)((?:19|20)\d{2})(?!\d)")
_YEAR2 = re.compile(r"\bT\d-(\d{2})\b")


def detect_column_order(text: str, annee: int) -> bool:
    """True si la colonne de l'année N précède celle de N-1 (cas général) ; False si inversé (ex. Tunis Ré).

    On lit la première ligne d'en-tête de tableau, c'est-à-dire la première ligne qui cite à la fois N et N-1
    (la phrase d'introduction ne cite que N)."""
    for line in text.splitlines():
        years = [(m.start(), int(m.group(1))) for m in _YEAR4.finditer(line)]
        years += [(m.start(), 2000 + int(m.group(1))) for m in _YEAR2.finditer(line)]
        years = sorted(y for y in years if y[1] in (annee, annee - 1))
        if {y for _, y in years} == {annee, annee - 1}:
            return years[0][1] == annee
    return True


def parse_report(text: str, annee: int, trimestre: int) -> ParsedReport:
    factor = detect_unit_factor(text)
    n_first = detect_column_order(text, annee)
    report = ParsedReport()
    pages = text.split("\f")

    raw_rows: list[tuple[str, str, list[str], int]] = []  # (section, branche, valeurs, page)
    section: str | None = None
    pending_header = False  # en-tête de section vu, sans valeurs encore
    stop = False
    for page_no, page in enumerate(pages, start=1):
        if stop:
            break
        for line in page.splitlines():
            if not line.strip():
                continue
            split = _split_row(line)
            label = split[0] if split else line.strip()
            sq = squash(label)
            if STOP_MARKERS.search(sq):
                section = None
                stop = True
                break
            # « dont revenus financiers » : sous-total informatif, ignoré
            if sq.startswith("dont"):
                continue
            new_section = match_section(sq) if sq else None
            if new_section is None and sq and IGNORED_SECTIONS.search(sq):
                section, pending_header = None, False
                continue
            if new_section:
                section = new_section
                pending_header = True
                if split:
                    # « Acceptation Incendie  21 523 828 … » : préfixe de section suivi d'une branche
                    rest = _PREFIXES.sub("", sq)
                    sub_branch = match_branch(rest) if rest != sq and rest else None
                    raw_rows.append((section, sub_branch or "total", split[1], page_no))
                    pending_header = False
                continue
            if section is None or split is None:
                continue
            branch = match_branch(sq) if sq else None
            if branch is None:
                if pending_header:
                    branch = "total"  # ligne de valeurs (ou suite du libellé) juste sous l'en-tête
                else:
                    if sq:
                        report.avertissements.append(f"libellé non reconnu ignoré : {label!r}")
                    continue
            raw_rows.append((section, branch, split[1], page_no))
            pending_header = False

    if not raw_rows:
        raise StructureChanged("cmf_indic_trim", "aucun tableau d'indicateurs reconnu dans le PDF")

    counts = [len(v) for _, _, v, _ in raw_rows]
    ncol = max(set(counts), key=counts.count)
    seen: set[tuple[str, str]] = set()
    for sec, br, vals, page_no in raw_rows:
        if len(vals) != ncol:
            report.avertissements.append(f"ligne {sec}/{br} ignorée : {len(vals)} colonnes au lieu de {ncol}")
            continue
        if (sec, br) in seen:
            continue  # première occurrence retenue (les tableaux répétés ne réécrivent pas)
        seen.add((sec, br))
        nums = [_to_decimal(v) for v in vals]
        if sec != "nb_sinistres_declares":
            nums = [x * factor for x in nums]
        for periode, debut, fin, value in _map_columns(nums, ncol, annee, trimestre, n_first):
            report.cells.append(Cell(sec, br, periode, debut, fin, value, page_no))

    if not any(c.indicateur == "primes_emises" for c in report.cells):
        raise StructureChanged("cmf_indic_trim", "section « primes émises » introuvable")
    _check_sums(report)
    return report


def _map_columns(nums: list[Decimal], ncol: int, n: int, q: int,
                 n_first: bool) -> list[tuple[str, date, date, Decimal]]:
    qs, qe = date(n, *_Q_START[q]), date(n, *_Q_END[q])
    qs1, qe1 = date(n - 1, *_Q_START[q]), date(n - 1, *_Q_END[q])
    t_n = (f"{n}-T{q}", qs, qe)
    t_n1 = (f"{n - 1}-T{q}", qs1, qe1)
    c_n = (f"{n}-T{q}-cumul", date(n, 1, 1), qe)
    c_n1 = (f"{n - 1}-T{q}-cumul", date(n - 1, 1, 1), qe1)
    a_n1 = (f"{n - 1}", date(n - 1, 1, 1), date(n - 1, 12, 31))
    if ncol == 5:
        layout = [t_n, t_n1, c_n, c_n1, a_n1] if n_first else [t_n1, t_n, c_n1, c_n, a_n1]
    elif ncol == 4:
        layout = [t_n, t_n1, c_n, c_n1] if n_first else [t_n1, t_n, c_n1, c_n]
    elif ncol == 3 and q == 1:
        layout = [t_n, t_n1, a_n1] if n_first else [t_n1, t_n, a_n1]
    else:
        raise StructureChanged("cmf_indic_trim", f"disposition de {ncol} colonnes non prise en charge (T{q})")
    out = [(p, d, f, v) for (p, d, f), v in zip(layout, nums, strict=True)]
    if q == 4:  # au 4e trimestre, le cumul de l'année est l'exercice complet
        out += [(str(y), date(y, 1, 1), date(y, 12, 31), v) for p, _d, _f, v in out
                for y in [int(p[:4])] if p.endswith("-T4-cumul")]
    return out


def _check_sums(report: ParsedReport, rel_tol: Decimal = Decimal("0.005")) -> None:
    """Pour chaque indicateur et période : somme des branches élémentaires = total (si les deux existent)."""
    by: dict[tuple[str, str], dict[str, Decimal]] = {}
    for c in report.cells:
        by.setdefault((c.indicateur, c.periode), {})[c.branche] = c.valeur
    for (ind, per), vals in by.items():
        total = vals.get("total")
        leaves = {b: v for b, v in vals.items() if b in LEAF_BRANCHES}
        if "vie_prevoyance" in vals or "vie_epargne" in vals:
            leaves.pop("vie", None)
            leaves.update({b: vals[b] for b in ("vie_prevoyance", "vie_epargne") if b in vals})
        if total is None or len(leaves) < 2:
            continue
        s = sum(leaves.values(), Decimal(0))
        tol = max(Decimal(2), abs(total) * rel_tol)
        if abs(s - total) > tol:
            # Certaines sociétés ne détaillent qu'une partie des branches : on ne publie pas la section.
            report.sections_suspectes[ind] = (f"somme des branches {s} ≠ total {total} ({per})")


def parse_doc_date(text: str) -> datetime | None:  # pragma: no cover - utilitaire de diagnostic
    m = re.search(r"(\d{2})/(\d{2})/(\d{4})", text)
    return datetime(int(m.group(3)), int(m.group(2)), int(m.group(1))) if m else None
