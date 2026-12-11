"""Marché marocain des assurances, d'après les publications de l'ACAPS (Autorité de contrôle des assurances et de la
prévoyance sociale, Maroc), pour la page de comparaison Tunisie-Maroc.

Deux documents sont lus :

* « Le secteur des assurances et de la réassurance en chiffres 2015-2025 » : tableau des primes par branche,
  taux de pénétration, densité, activité Takaful et micro-assurance ;
* « Rapport du secteur des assurances, exercice AAAA » : tableau 2 « Indicateurs clés des entreprises
  d'assurances » (primes émises par société), qui sert à calculer la concentration du marché.

Rien n'est estimé : une valeur n'est gardée que si elle est imprimée dans le PDF. Chaque série a un contrôle : somme
des branches égale au total publié, somme des sociétés égale au total publié, total Takaful égal à vie + non-vie,
densité recoupée avec les valeurs citées dans le texte. Un contrôle qui échoue est noté, jamais corrigé.
"""

from __future__ import annotations

import html
import re
import subprocess
import tempfile
from collections import Counter
from dataclasses import dataclass, field
from decimal import Decimal
from pathlib import Path
from typing import Any

from oat.secteur import layout_pages

VERSION = 1

PUBLICATIONS_URLS = ("https://www.acaps.ma/fr/publications", "https://www.acaps.ma/fr/statistiques")
# Rapport sectoriel publié en février 2026, lié depuis la presse et le moteur de recherche du site mais pas depuis
# les pages de liste : gardé comme point de départ, la découverte ajoute les éditions suivantes.
KNOWN_URLS = ("https://www.acaps.ma/sites/default/files/2026-02/ACAPS_Rapport%20Secteur%20assurance%202024.pdf",)

DECENNAL_RE = re.compile(r'href="([^"]*Situation_secteur_assurances_(\d{4})-(\d{4})\.pdf)"', re.I)
SECTEUR_RE = re.compile(r'href="([^"]*Rapport(?:%20|_|\s)*Secteur(?:%20|_|\s)*assurances?(?:%20|_|\s)*(\d{4})\.pdf)"',
                        re.I)


class StructureChanged(ValueError):
    """Le document n'a plus la forme attendue : rien n'est enregistré pour ce document."""


def discover(page_html: str, base: str = "https://www.acaps.ma") -> list[tuple[str, str, int]]:
    """(type, url absolue, année) des documents repérés : `decennal` (année de fin) ou `secteur` (exercice)."""
    out: list[tuple[str, str, int]] = []
    for m in DECENNAL_RE.finditer(page_html):
        out.append(("decennal", _abs(m.group(1), base), int(m.group(3))))
    for m in SECTEUR_RE.finditer(page_html):
        out.append(("secteur", _abs(m.group(1), base), int(m.group(2))))
    return sorted(set(out))


def _abs(href: str, base: str) -> str:
    href = html.unescape(href)
    return href if href.startswith("http") else base.rstrip("/") + "/" + href.lstrip("/")


# --- Primes par branche (document décennal) ------------------------------------------------------------------------

# code, motif du libellé imprimé, branche vie ?
BRANCHES: list[tuple[str, str, bool]] = [
    ("epargne_dirhams", r"pargne\s*-?\s*dirhams", True),
    ("epargne_uc", r"pargne\s*-?\s*UC", True),
    ("deces", r"^D[ée]c[èe]s", True),
    ("acceptations_vie", r"Acceptations\s+vie", True),
    ("automobile", r"Automobile", False),
    ("accidents_corporels", r"Accidents\s+corporels", False),
    ("accidents_travail", r"Accidents\s+de\s+travail", False),
    ("incendie", r"Incendie", False),
    ("assistance", r"Assistance", False),
    ("autres_non_vie", r"Autres\s+op[ée]rations", False),
    ("acceptations_non_vie", r"Acceptations\s+non[\s-]*vie", False),
    ("rc_generale", r"RC\s+G[ée]n[ée]rale", False),
    ("transport", r"Transport", False),
    ("risques_techniques", r"Risques?\s+techniques", False),
    ("evenements_catastrophiques", r"catastroph", False),
    ("credit_caution", r"Cr[ée]dit\s*-?\s*caution", False),
]
VIE = {c for c, _, v in BRANCHES if v}
# écart toléré entre la somme des branches arrondies au million et le total publié
TOLERANCE_MDH = 5


@dataclass
class Branches:
    page: int
    annees: list[int]
    valeurs: dict[str, dict[int, int]]          # code -> année -> millions de dirhams
    total: dict[int, int]
    controle: dict[int, bool] = field(default_factory=dict)  # somme des branches = total publié
    libelles: dict[str, str] = field(default_factory=dict)


def parse_branches(pages: list[str]) -> Branches:
    idx = next((i for i, p in enumerate(pages) if re.search(r"volution par branches", p)), None)
    if idx is None:
        raise StructureChanged("tableau « Évolution par branches » introuvable")
    lines = pages[idx].splitlines()
    head = next((k for k, line in enumerate(lines) if re.search(r"Branches\s+20\d\d", line)), None)
    if head is None:
        raise StructureChanged("ligne des années du tableau par branche introuvable")
    annees = [int(y) for y in re.findall(r"20\d\d", lines[head])]
    rows: list[list[Any]] = []
    pending: list[str] = []
    for line in lines[head + 1:]:
        s = line.strip()
        if "STRUCTURE" in s:
            break
        if not s:
            continue
        m = re.match(r"^(.*?)\s*((?:\d+\s+)*\d+)$", s)
        if m:
            own = m.group(1).strip()
            nums = [int(t) for t in m.group(2).split()]
            if pending and (not own or own[0].islower()):
                label, pending = " ".join([*pending, own]).strip(), []
            else:
                rows.extend([p, []] for p in pending)
                pending, label = [], own
            rows.append([label, nums])
        elif s[0].islower() and rows:
            rows[-1][0] += " " + s
        else:
            pending.append(s)
    rows.extend([p, []] for p in pending)

    def aligned(nums: list[int]) -> dict[int, int]:
        # une ligne plus courte (branche apparue en cours de période) occupe les dernières colonnes
        if len(nums) > len(annees):
            raise StructureChanged(f"ligne de {len(nums)} montants pour {len(annees)} exercices")
        return dict(zip(annees[len(annees) - len(nums):], nums, strict=True))

    total_row = next((r for r in rows if re.fullmatch(r"TOTAL", r[0].strip(), re.I)), None)
    if total_row is None or len(total_row[1]) != len(annees):
        raise StructureChanged("ligne TOTAL du tableau par branche introuvable ou incomplète")
    out = Branches(page=idx + 1, annees=annees, valeurs={}, total=aligned(total_row[1]))
    for label, nums in rows:
        if label.strip().upper() == "TOTAL":
            continue
        code = next((c for c, pat, _ in BRANCHES if re.search(pat, label, re.I)), None)
        if code is None:
            raise StructureChanged(f"branche inconnue : {label!r}")
        if code in out.valeurs:
            raise StructureChanged(f"branche lue deux fois : {label!r}")
        out.valeurs[code] = aligned(nums)
        out.libelles[code] = " ".join(label.split())
    for y in annees:
        somme = sum(v.get(y, 0) for v in out.valeurs.values())
        out.controle[y] = abs(somme - out.total[y]) <= TOLERANCE_MDH
    return out


# --- Taux de pénétration et micro-assurance (texte) ----------------------------------------------------------------

def parse_penetration(pages: list[str]) -> tuple[int, dict[int, Decimal]]:
    """Ligne des exercices suivie de la ligne des taux (« 3,17% 3,5% … »), page « Taux de pénétration »."""
    for i, p in enumerate(pages):
        if not re.search(r"TAUX DE P[ÉE]N[ÉE]TRATION", p):
            continue
        lines = p.splitlines()
        for k, line in enumerate(lines[:-1]):
            years = [int(y) for y in re.findall(r"\b20\d\d\b", line)]
            if len(years) < 5 or re.search(r"\d+,\d+\s*%", line):
                continue
            nxt = next((x for x in lines[k + 1:k + 10] if x.strip()), "")
            rates = re.findall(r"(\d+(?:,\d+)?)\s*%", nxt)
            if len(rates) == len(years):
                return i + 1, {y: Decimal(r.replace(",", ".")) for y, r in zip(years, rates, strict=True)}
    raise StructureChanged("série du taux de pénétration introuvable")


def parse_micro(pages: list[str]) -> tuple[int, dict[int, Decimal]]:
    """Nombre de contrats de micro-assurance (millions), cité dans le texte : « atteint 2,8 millions, contre 2,3
    millions en 2024 ». L'exercice de la première valeur est celui de la phrase « En 2025, … »."""
    for i, p in enumerate(pages):
        flat = " ".join(p.split())
        # mise en page sur deux colonnes : un intertitre peut s'intercaler au milieu de la phrase
        m = re.search(r"En (20\d\d), le nombre de contrats de micro-assurance atteint (\d+(?:,\d+)?) millions?,"
                      r".{0,80}?contre (\d+(?:,\d+)?) millions? en (20\d\d)", flat)
        if m:
            return i + 1, {int(m.group(1)): Decimal(m.group(2).replace(",", ".")),
                           int(m.group(4)): Decimal(m.group(3).replace(",", "."))}
    raise StructureChanged("nombre de contrats de micro-assurance introuvable")


# --- Valeurs lues sur un graphique (positions des mots) ------------------------------------------------------------

Word = tuple[float, float, float, float, str]


def _pdftotext(content: bytes, page: int, mode: str | None) -> str:
    with tempfile.TemporaryDirectory() as d:
        pdf = Path(d) / "doc.pdf"
        pdf.write_bytes(content)
        args = ["pdftotext", "-f", str(page), "-l", str(page), *([mode] if mode else []), str(pdf), "-"]
        return subprocess.run(args, capture_output=True, timeout=120, check=True).stdout.decode("utf-8", "replace")


def prose(content: bytes, page: int) -> str:
    """Texte d'une page dans l'ordre de lecture (colonnes l'une après l'autre), sur une seule ligne."""
    return " ".join(_pdftotext(content, page, None).split())


def bbox_words(content: bytes, page: int) -> list[Word]:
    out = _pdftotext(content, page, "-bbox")
    return [(float(a), float(b), float(c), float(e), html.unescape(w)) for a, b, c, e, w in re.findall(
        r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', out)]


def numbers(words: list[Word]) -> list[tuple[float, float, int]]:
    """Nombres d'un graphique, écrits avec ou sans espace des milliers (« 1 310 », « 141 943 », « 84920 ») : mots
    voisins sur une même ligne regroupés. Renvoie (x du centre, y, valeur)."""
    nums = sorted((w for w in words if re.fullmatch(r"\d{1,6}", w[4])), key=lambda w: (round(w[1]), w[0]))
    out: list[tuple[float, float, int]] = []
    group: list[Word] = []

    def flush() -> None:
        if group and all(len(g[4]) == 3 for g in group[1:]) and (len(group) == 1 or len(group[0][4]) <= 3):
            out.append(((group[0][0] + group[-1][2]) / 2, group[0][1], int("".join(g[4] for g in group))))
        group.clear()

    for w in nums:
        if group and abs(w[1] - group[-1][1]) < 2 and 0 <= w[0] - group[-1][2] < 6 and len(w[4]) == 3:
            group.append(w)
        else:
            flush()
            group.append(w)
    flush()
    return out


def chart_by_year(words: list[Word], first: int, last: int) -> dict[int, list[tuple[float, int]]]:
    """Valeurs étiquetées au-dessus de chaque exercice de l'axe horizontal (ligne de base commune des années) :
    année -> [(y, valeur)] du haut vers le bas. Les étiquettes hors de l'axe sont écartées."""
    axis = [w for w in words if re.fullmatch(r"20\d\d", w[4]) and first <= int(w[4]) <= last]
    if not axis:
        return {}
    # ligne de base : celle qui porte le plus d'exercices (un exercice cité dans un encadré est écarté)
    rows = Counter(round(w[1]) for w in axis)
    base = max(rows, key=lambda y: (rows[y], y))
    axis = sorted((w for w in axis if abs(w[1] - base) < 3), key=lambda w: w[0])
    years = [int(w[4]) for w in axis]
    if years != list(range(first, last + 1)):
        raise StructureChanged(f"axe des exercices incomplet : {years}")
    centers = [(w[0] + w[2]) / 2 for w in axis]
    step = (centers[-1] - centers[0]) / max(1, len(centers) - 1)
    out: dict[int, list[tuple[float, int]]] = {y: [] for y in years}
    texte = [w for w in words if re.search(r"[^\d\s.,%+-]", w[4])]
    for x, y, v in numbers(words):
        # une valeur prise dans une phrase ou un encadré (« 1 715 DH », « en 2015 ») n'est pas une étiquette
        if y >= base - 2 or any(abs(t[1] - y) < 2 and min(abs(t[0] - x), abs(t[2] - x)) < 40 for t in texte):
            continue
        k = min(range(len(centers)), key=lambda j: abs(centers[j] - x))
        if abs(centers[k] - x) <= step * 0.45:
            out[years[k]].append((y, v))
    for labels in out.values():
        labels.sort()
    return out


def parse_densite(content: bytes, pages: list[str]) -> tuple[int, dict[int, int]]:
    """Densité (dirhams par habitant) lue sur le graphique « Évolution de la densité d'assurance », une étiquette par
    exercice, recoupée avec les valeurs que le texte de la page cite (« 885 dirhams en 2015 à 1 715 dirhams »)."""
    idx = next((i for i, p in enumerate(pages) if re.search(r"VOLUTION DE LA DENSIT", p)), None)
    if idx is None:
        raise StructureChanged("graphique de la densité introuvable")
    flat = prose(content, idx + 1)
    m = re.search(r"pass[ée]e de ([\d ]+) dirhams en (20\d\d) [àa] ([\d ]+) dirhams en (20\d\d)", flat)
    if not m:
        raise StructureChanged("densité : valeurs de début et de fin absentes du texte")
    y0, y1 = int(m.group(2)), int(m.group(4))
    by_year = chart_by_year(bbox_words(content, idx + 1), y0, y1)
    out: dict[int, int] = {}
    for y, vals in by_year.items():
        if len(vals) != 1:
            raise StructureChanged(f"densité {y} : {len(vals)} étiquette(s) au lieu d'une")
        out[y] = vals[0][1]
    if out.get(y0) != int(m.group(1).replace(" ", "")) or out.get(y1) != int(m.group(3).replace(" ", "")):
        raise StructureChanged("densité : le graphique ne correspond pas aux valeurs citées dans le texte")
    return idx + 1, out


def parse_takaful(content: bytes, pages: list[str]) -> tuple[int, dict[int, tuple[int, int, int]]]:
    """Chiffre d'affaires Takaful (milliers de dirhams) : pour chaque exercice, total, vie et investissement,
    non-vie ; gardé seulement si total = vie + non-vie."""
    idx = next((i for i, p in enumerate(pages) if re.search(r"VOLUTION DE L.ACTIVIT[ÉE] TAKAFUL", p)), None)
    if idx is None:
        raise StructureChanged("graphique de l'activité Takaful introuvable")
    words = bbox_words(content, idx + 1)
    years = sorted({int(w[4]) for w in words if re.fullmatch(r"20\d\d", w[4])})
    if not years:
        raise StructureChanged("Takaful : axe des exercices absent")
    out: dict[int, tuple[int, int, int]] = {}
    for y, vals in chart_by_year(words, years[0], years[-1]).items():
        v = sorted(v for _, v in vals)
        found = next(((t, a, b) for t in v for a in v for b in v if a != t and b != t and a > b and a + b == t), None)
        if found is None:
            raise StructureChanged(f"Takaful {y} : total différent de la somme vie + non-vie ({v})")
        out[y] = found
    return idx + 1, out


# --- Primes par société (rapport sectoriel annuel) -----------------------------------------------------------------

@dataclass
class Societes:
    page: int
    annee: int
    lignes: list[tuple[str, Decimal]]   # nom imprimé, primes émises (millions de dirhams)
    total: Decimal
    controle: bool


def _amount(s: str) -> Decimal:
    return Decimal(s.replace(" ", "").replace(" ", "").replace(",", "."))


AMOUNT = r"-?\d{1,3}(?:[  ]\d{3})*,\d"


def parse_societes(pages: list[str], annee: int) -> Societes:
    """Tableau 2 « Indicateurs clés des entreprises d'assurances » : première colonne (total des primes émises
    brutes), noms sur une ou plusieurs lignes, ligne « TOTAL ASSUREURS »."""
    idx = next((i for i, p in enumerate(pages) if re.search(r"Tableau 2\s*:\s*Indicateurs cl[ée]s des entreprises", p)),
               None)
    if idx is None:
        raise StructureChanged("tableau 2 (indicateurs par entreprise) introuvable")
    lines = pages[idx].splitlines()
    start = next(k for k, line in enumerate(lines) if re.search(r"Tableau 2\s*:", line))
    rows: list[list[Any]] = []
    pending: list[str] = []
    total: Decimal | None = None
    started = False
    for line in lines[start + 1:]:
        s = " ".join(line.split())
        if not s:
            continue
        m = re.match(rf"^(.*?)\s*({AMOUNT})(?:\s+{AMOUNT})*$", s)
        if m:
            name = m.group(1).strip()
            value = _amount(m.group(2))
            if re.fullmatch(r"TOTAL ASSUREURS", name, re.I):
                total = value
                break
            started = True
            if not name:
                name, pending = " ".join(pending), []
                rows.append([name, value, True])        # nom à compléter par la ligne suivante
            else:
                pending = []
                rows.append([name, value, False])
        elif started and rows and rows[-1][2] and s.isupper():
            rows[-1][0] = f"{rows[-1][0]} {s}"
            rows[-1][2] = False
        elif started and s.isupper():
            pending.append(s)
    if total is None or not rows:
        raise StructureChanged("tableau 2 : ligne « TOTAL ASSUREURS » introuvable")
    lignes = [(" ".join(n.split()), v) for n, v, _ in rows]
    somme = sum((v for _, v in lignes), Decimal(0))
    return Societes(page=idx + 1, annee=annee, lignes=lignes, total=total,
                    controle=abs(somme - total) <= Decimal("1.0"))


def concentration(lignes: list[tuple[str, Decimal]], total: Decimal) -> tuple[Decimal, Decimal, int]:
    """(HHI de 0 à 10 000, part des trois premières en %, nombre de sociétés), sur les primes publiées."""
    parts = sorted((v / total * 100 for _, v in lignes if v > 0), reverse=True)
    hhi = sum((p * p for p in parts), Decimal(0))
    return hhi.quantize(Decimal(1)), sum(parts[:3], Decimal(0)).quantize(Decimal("0.01")), len(parts)


__all__ = ["Branches", "Societes", "StructureChanged", "concentration", "discover", "layout_pages",
           "parse_branches", "parse_densite", "parse_micro", "parse_penetration", "parse_societes", "parse_takaful"]
