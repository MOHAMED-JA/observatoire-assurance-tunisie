"""Bourse de Tunis (tunis-stockexchange.com) : fiches des sociétés cotées.

Le site officiel de la Bourse de Tunis publie pour chaque émetteur une fiche HTML (`/informations-<nom>`) :
code ISIN, marché, compartiment, mode de cotation, mnémonique, chiffres clés sur trois exercices (capitaux
propres, primes émises, résultat technique, résultat net, dividende par action) et ratios boursiers (BPA,
rendement du dividende, PBR, PER). Les cours en séance passent par un flux authentifié réservé au site :
ils ne sont pas lus ici.

La liste des émetteurs (`/emetteurs?page=N`) donne le lien de chaque fiche ; seules les fiches dont le secteur
est « ASSURANCE » sont retenues."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from decimal import Decimal, InvalidOperation
from urllib.parse import urljoin

from bs4 import BeautifulSoup, Tag

from oat.sources import StructureChanged

ROOT = "https://tunis-stockexchange.com/"
LIST_URL = ROOT + "emetteurs"


def list_url(page: int) -> str:
    return LIST_URL if page == 0 else f"{LIST_URL}?page={page}"


@dataclass(frozen=True)
class IssuerLink:
    nom: str
    url: str


def parse_issuers(html: str) -> tuple[list[IssuerLink], bool]:
    """Fiches de la page de liste, et présence d'une page suivante."""
    soup = BeautifulSoup(html, "html.parser")
    links: dict[str, IssuerLink] = {}
    for a in soup.find_all("a", href=True):
        href = str(a["href"])
        name = " ".join(a.get_text(" ", strip=True).split())
        if re.fullmatch(r"/informations-[a-z0-9\-]+", href) and name:
            links.setdefault(href, IssuerLink(name, urljoin(ROOT, href)))
    if not links and soup.select_one(".pager") is None:
        raise StructureChanged("bourse_tunis", "aucune fiche d'émetteur dans la liste de la Bourse de Tunis")
    nxt = soup.select_one('.pager a[rel="next"], .pager__item--next a, li.pager-next a')
    return list(links.values()), nxt is not None


def _num(text: str) -> Decimal | None:
    t = text.replace("\xa0", " ").replace(" ", " ").strip().rstrip("%").strip()
    if not t or t in {"-", "—", "N/A", "NC", "n.d."}:
        return None
    t = t.replace(" ", "").replace(",", ".")
    try:
        return Decimal(t)
    except InvalidOperation:
        return None


@dataclass
class IssuerSheet:
    nom: str
    url: str
    secteur: str | None
    isin: str | None
    marche: str | None
    compartiment: str | None
    mode_cotation: str | None
    mnemonique: str | None
    # (poste, exercice) → valeur ; postes des chiffres clés en dinars, ratios tels que publiés
    chiffres: dict[tuple[str, int], Decimal] = field(default_factory=dict)
    ratios: dict[tuple[str, int], Decimal] = field(default_factory=dict)

    @property
    def assurance(self) -> bool:
        return bool(self.secteur and "ASSURANCE" in self.secteur.upper())


KEY_FIGURES = {
    "capitaux propres": "capitaux_propres",
    "primes émises": "primes_emises",
    "résultat technique": "resultat_technique",
    "résultat net": "resultat_net",
    "dividende par action": "dividende_action",
}
RATIOS = {"bpa": "bpa", "dividend yield": "rendement_dividende", "pbr": "pbr", "per": "per"}


def _field(soup: BeautifulSoup, label: str) -> str | None:
    for strong in soup.find_all("strong"):
        if strong.get_text(" ", strip=True).lower().startswith(label.lower()):
            td = strong.find_parent("td")
            cell = td.find_next_sibling("td") if td else None
            if cell:
                return " ".join(cell.get_text(" ", strip=True).split()) or None
    return None


def _year_table(table: Tag, mapping: dict[str, str]) -> dict[tuple[str, int], Decimal]:
    rows = [[c.get_text(" ", strip=True) for c in r.find_all(["th", "td"])] for r in table.find_all("tr")]
    if not rows:
        return {}
    years = [int(y) if re.fullmatch(r"(19|20)\d{2}", y) else None for y in rows[0][1:]]
    out: dict[tuple[str, int], Decimal] = {}
    for row in rows[1:]:
        label = re.sub(r"\(\d\)", "", row[0]).strip().lower()
        key = next((v for k, v in mapping.items() if label.startswith(k)), None)
        if key is None:
            continue
        for y, cell in zip(years, row[1:], strict=False):
            val = _num(cell)
            if y is not None and val is not None:
                out[(key, y)] = val
    return out


def parse_sheet(html: str, url: str) -> IssuerSheet:
    soup = BeautifulSoup(html, "html.parser")
    nom = _field(soup, "Dénomination sociale")
    if nom is None:
        raise StructureChanged("bourse_tunis", f"fiche sans dénomination sociale : {url}")
    sheet = IssuerSheet(nom=nom, url=url, secteur=_field(soup, "Secteur d"), isin=_field(soup, "Code ISIN"),
                        marche=_field(soup, "Marché de la Cote"), compartiment=_field(soup, "Compartiment"),
                        mode_cotation=_field(soup, "Mode de cotation"), mnemonique=None)
    for table in soup.find_all("table"):
        head = table.find("tr")
        cell = head.find(["th", "td"]) if head else None
        first = cell.get_text(" ", strip=True).lower() if cell else ""
        if first.startswith("chiffres clés"):
            sheet.chiffres = _year_table(table, KEY_FIGURES)
        elif first == "ratio":
            sheet.ratios = _year_table(table, RATIOS)
        elif first.startswith("mnémonique") and sheet.mnemonique is None:
            for r in table.find_all("tr")[1:]:
                cells = [c.get_text(" ", strip=True) for c in r.find_all("td")]
                if len(cells) >= 3 and cells[2].lower() == "action":
                    sheet.mnemonique = cells[0]
                    break
    return sheet
