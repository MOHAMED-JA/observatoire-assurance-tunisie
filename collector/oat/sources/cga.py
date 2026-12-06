"""Comité Général des Assurances : statistiques annuelles du marché (tableaux HTML, en millions de dinars).

- id=53 primes nettes, id=54 indemnisations réglées, id=57 charges techniques : par branche, sur 5 ans ;
- id=139 primes nettes par entreprise d'assurance (2 dernières années), avec forme juridique et spécialité.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from decimal import Decimal

from bs4 import BeautifulSoup, Tag

from oat.numbers import parse_fr_number
from oat.sources import StructureChanged
from oat.sources.cmf import squash

CGA_BASE = "https://www.cga.gov.tn/index.php?id={id}&L=0"

# Pages « par branche » : id → (indicateur, mot-clé obligatoire du titre)
BRANCH_PAGES: dict[int, tuple[str, str]] = {
    53: ("primes_nettes_marche", "Evolution des primes nettes par catégories et branches"),
    54: ("indemnisations_marche", "Evolution des indemnisations réglées par catégories et branches"),
    57: ("charges_techniques_marche", "Evolution des charges techniques par catégories et branches"),
}
COMPANY_PAGE = 139

CGA_BRANCHES: list[tuple[str, re.Pattern[str]]] = [
    ("vie", re.compile(r"vie.*capitalisation")),
    ("non_vie", re.compile(r"assurancenonvie")),
    ("auto", re.compile(r"automobile")),
    ("sante", re.compile(r"maladie")),
    ("transport", re.compile(r"transport")),
    ("incendie", re.compile(r"incendie")),
    ("credit_export", re.compile(r"exportation|credit")),
    ("agricole", re.compile(r"agricole")),
    ("risques_divers", re.compile(r"autresrisquesdivers")),
    ("accidents_travail", re.compile(r"accidentsdetravail")),
    ("acceptations", re.compile(r"operationsacceptees")),
    ("total", re.compile(r"^total$")),
]
NON_VIE_LEAVES = {"auto", "sante", "transport", "incendie", "credit_export", "agricole", "risques_divers",
                  "accidents_travail", "acceptations"}


@dataclass(frozen=True)
class MarketValue:
    indicateur: str
    branche: str
    annee: int
    valeur: Decimal  # MDT


@dataclass(frozen=True)
class CompanyValue:
    societe: str
    groupe: str        # assurance directe / réassurance
    forme: str
    specialite: str
    annee: int
    valeur: Decimal    # MDT


@dataclass(frozen=True)
class SumIssue:
    cle: str
    somme: Decimal
    total: Decimal


def _cells(tr: Tag) -> list[str]:
    return [re.sub(r"\s+", " ", td.get_text(" ", strip=True)) for td in tr.find_all(["td", "th"])]


def _data_tables(soup: BeautifulSoup) -> list[Tag]:
    return [t for t in soup.find_all("table") if len(t.find_all("tr")) > 3]


def parse_branch_page(html: str, page_id: int) -> tuple[list[MarketValue], list[SumIssue]]:
    indicateur, title = BRANCH_PAGES[page_id]
    soup = BeautifulSoup(html, "lxml")
    if squash(title) not in squash(soup.get_text(" ", strip=True)):
        raise StructureChanged("cga_stats", f"titre « {title} » introuvable (id={page_id})")
    for table in _data_tables(soup):
        rows = [_cells(tr) for tr in table.find_all("tr")]
        header = rows[0]
        years = [int(c) for c in header[1:] if re.fullmatch(r"(19|20)\d{2}", c)]
        if len(years) < 2:
            continue
        out: list[MarketValue] = []
        seen: set[str] = set()
        for cells in rows[1:]:
            if not cells or not cells[0]:
                continue
            sq = squash(cells[0])
            branch = next((code for code, pat in CGA_BRANCHES if pat.search(sq)), None)
            if branch is None:
                raise StructureChanged("cga_stats", f"branche inconnue (id={page_id}) : {cells[0]!r}")
            if branch in seen:
                continue
            seen.add(branch)
            for year, raw in zip(years, cells[1:1 + len(years)], strict=True):
                v = parse_fr_number(raw)
                if v is not None:
                    out.append(MarketValue(indicateur, branch, year, v))
        if not {"total", "vie", "non_vie"} <= seen:
            raise StructureChanged("cga_stats", f"lignes TOTAL / VIE / NON VIE absentes (id={page_id})")
        return out, check_market_sums(out)
    raise StructureChanged("cga_stats", f"tableau par branche introuvable (id={page_id})")


def check_market_sums(values: list[MarketValue], tol: Decimal = Decimal("0.2")) -> list[SumIssue]:
    """Non-vie = somme de ses branches ; total = vie + non-vie (tolérance d'arrondi : 0,2 MD)."""
    by: dict[int, dict[str, Decimal]] = {}
    for v in values:
        by.setdefault(v.annee, {})[v.branche] = v.valeur
    issues = []
    for year, vals in sorted(by.items()):
        leaves = [vals[b] for b in NON_VIE_LEAVES if b in vals]
        if "non_vie" in vals and leaves:
            s = sum(leaves, Decimal(0))
            if abs(s - vals["non_vie"]) > tol * len(leaves):
                issues.append(SumIssue(f"{year}/non_vie", s, vals["non_vie"]))
        if {"total", "vie", "non_vie"} <= set(vals):
            s = vals["vie"] + vals["non_vie"]
            if abs(s - vals["total"]) > tol * 2:
                issues.append(SumIssue(f"{year}/total", s, vals["total"]))
    return issues


def parse_company_page(html: str) -> tuple[list[CompanyValue], dict[str, dict[int, Decimal]], list[SumIssue]]:
    """Renvoie (valeurs par société, totaux publiés {« TOTAL 1 »: {année: valeur}}, écarts de somme)."""
    soup = BeautifulSoup(html, "lxml")
    if "evolutiondesprimesnettesparentreprise" not in squash(soup.get_text(" ", strip=True)):
        raise StructureChanged("cga_stats", "titre « primes nettes par entreprise » introuvable (id=139)")
    for table in _data_tables(soup):
        rows = [_cells(tr) for tr in table.find_all("tr")]
        header = rows[0]
        if "forme juridique" not in " ".join(header).lower():
            continue
        years = [int(m.group(1)) for c in header if (m := re.search(r"Primes Nettes ((?:19|20)\d{2})", c))]
        if len(years) != 2:
            raise StructureChanged("cga_stats", f"colonnes « Primes Nettes AAAA » attendues : {header}")
        groupe = ""
        values: list[CompanyValue] = []
        totals: dict[str, dict[int, Decimal]] = {}
        for cells in rows[1:]:
            if len(cells) < 5 or not cells[0]:
                continue
            name = cells[0]
            if not any(cells[1:]):
                groupe = name.title()
                continue
            nums = [parse_fr_number(c) for c in cells[3:5]]
            if name.upper().startswith("TOTAL"):
                totals[name.upper()] = {y: n for y, n in zip(years, nums, strict=True) if n is not None}
                continue
            clean = re.sub(r"\s*\(\d+\)\s*$", "", name).strip()  # « UIB ASSURANCES (1) » → note de bas de page
            for y, n in zip(years, nums, strict=True):
                if n is not None:
                    values.append(CompanyValue(clean, groupe, cells[1], cells[2], y, n))
        if not values:
            raise StructureChanged("cga_stats", "aucune société lue (id=139)")
        return values, totals, check_company_totals(values, totals)
    raise StructureChanged("cga_stats", "tableau des primes par entreprise introuvable (id=139)")


def check_company_totals(values: list[CompanyValue], totals: dict[str, dict[int, Decimal]],
                         tol: Decimal = Decimal("1")) -> list[SumIssue]:
    issues = []
    direct = [v for v in values if "directe" in v.groupe.lower()]
    for year, published in totals.get("TOTAL 1", {}).items():
        s = sum((v.valeur for v in direct if v.annee == year), Decimal(0))
        if abs(s - published) > tol:
            issues.append(SumIssue(f"TOTAL 1/{year}", s, published))
    for year, published in totals.get("TOTAL 2", {}).items():
        s = sum((v.valeur for v in values if v.annee == year), Decimal(0))
        if abs(s - published) > tol:
            issues.append(SumIssue(f"TOTAL 2/{year}", s, published))
    return issues


def company_kind(specialite: str) -> str | None:
    sq = squash(specialite)
    if "reassurance" in sq and "nonresidents" not in sq:
        return "reassurance"
    if "multibranches" in sq or "multi" in sq:
        return "mixte"
    if "vie" in sq and "nonvie" not in sq:
        return "vie"
    if "nonvie" in sq or "iard" in sq or "credit" in sq or "exportation" in sq:
        return "non_vie"
    return None
