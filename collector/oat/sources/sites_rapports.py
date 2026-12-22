"""Rapports annuels et états financiers publiés sur le site officiel de chaque société (vérifié le 07/12/2026).

Les sociétés non cotées (Lloyd, MAE, CTAMA…) ne déposent pas leurs rapports au CMF : quand elles les publient,
c'est sur leur site. Le site officiel est celui de la liste de la CGA (jamais deviné). On y cherche les pages
« rapport annuel », « états financiers », « investisseurs » ou « documents utiles » (plan du site, puis liens de
la page d'accueil), et dans ces pages les PDF dont le nom ou le libellé désigne un rapport annuel ou des états
financiers, avec un exercice lisible. Rapports RSE, guides, constats et brochures sont écartés.
"""

from __future__ import annotations

import html as htmllib
import re
from dataclasses import dataclass
from urllib.parse import unquote, urljoin, urlsplit

from bs4 import BeautifulSoup

# Pages susceptibles de lister les rapports
_PAGE = re.compile(r"rapport|etats?[-_ ]financ|[ée]tats financiers|investisseur|communication[-_ ]financ|"
                   r"documents?[-_ ]utiles|publications?[-_ ]financ", re.I)
_NOT_PAGE = re.compile(r"extra[-_ ]?financ|(?<![a-z])rse(?![a-z])|actualit|news|/20\d\d/\d\d/", re.I)
# Documents retenus
_ANNUAL = re.compile(r"rapport[\s_-]*(?:annuel|d.?activit|de[\s_-]gestion|fran)|annual[\s_-]*report|"
                     r"(?:^|[\s_-])ra[\s_-]|(?:^|[\s_-])rap[\s_-]", re.I)
_STATEMENTS = re.compile(r"[ée]tats?[\s_-]*fin", re.I)
_EXCLUDE = re.compile(r"(?<![a-z])rse(?![a-z])|extra|durab|charte|guide|constat|bulletin|fiche|brochure|"
                      r"conditions|tarif", re.I)
_YEAR = re.compile(r"(?<!\d)((?:19|20)\d{2})(?!\d)")

_VIE = re.compile(r"(?<![a-z])vie(?![a-z])", re.I)

ANNUAL = "Rapport annuel"
STATEMENTS = "États financiers"


@dataclass(frozen=True)
class SiteReport:
    kind: str     # ANNUAL ou STATEMENTS
    annee: int
    url: str


def _same_site(url: str, base: str) -> bool:
    a, b = urlsplit(url).netloc.lower(), urlsplit(base).netloc.lower()
    return a.removeprefix("www.") == b.removeprefix("www.")


def sitemap_urls(xml: str) -> list[str]:
    return [htmllib.unescape(u.strip()) for u in re.findall(r"<loc>\s*([^<]+?)\s*</loc>", xml)]


def candidate_pages(home_html: str, base: str, sitemap: list[str], limit: int = 6) -> list[str]:
    """Pages du même site dont l'adresse ou le libellé annonce des rapports, dans l'ordre de découverte."""
    found: list[str] = []

    def add(url: str, label: str = "") -> None:
        url = url.split("#", 1)[0]
        if url.startswith("//"):
            url = "https:" + url
        if (url not in found and _same_site(url, base) and not url.lower().endswith((".pdf", ".xml"))
                and (_PAGE.search(unquote(url)) or _PAGE.search(label)) and not _NOT_PAGE.search(url)):
            found.append(url)

    for u in sitemap:
        add(u)
    soup = BeautifulSoup(home_html, "html.parser")
    for a in soup.find_all("a", href=True):
        add(urljoin(base, str(a["href"])), " ".join(a.get_text(" ").split()))
    strong = re.compile(r"rapport|etats?[-_ ]financ|[ée]tats financiers|investisseur|communication[-_ ]financ", re.I)
    found.sort(key=lambda u: 0 if strong.search(unquote(u)) else 1)   # pages explicites d'abord
    return found[:limit]


def parle_de_vie(url: str) -> bool:
    """Le nom du fichier désigne la société d'assurance vie (« RA-Maghrebia-Vie-2025.pdf »)."""
    return bool(_VIE.search(unquote(urlsplit(url).path.rsplit("/", 1)[-1])))


def report_links(page_html: str, base: str, this_year: int) -> list[SiteReport]:
    """PDF de rapports annuels ou d'états financiers d'une page, un par (type, exercice, société vie ou non)."""
    soup = BeautifulSoup(page_html, "html.parser")
    out: dict[tuple[str, int, bool], SiteReport] = {}
    for a in soup.find_all("a", href=True):
        url = urljoin(base, htmllib.unescape(str(a["href"]).strip()))
        name = unquote(urlsplit(url).path.rsplit("/", 1)[-1])
        if not name.lower().endswith(".pdf"):
            continue
        label = " ".join(a.get_text(" ").split())
        text = f"{name} {label}"
        if _EXCLUDE.search(name):
            continue
        kind = STATEMENTS if _STATEMENTS.search(text) else ANNUAL if _ANNUAL.search(text) else None
        if kind is None:
            continue
        # l'exercice se lit dans le nom du fichier (pas dans le dossier d'envoi « 2026-07/ »)
        years = [int(y) for y in _YEAR.findall(name) if 1990 <= int(y) <= this_year]
        if not years:
            continue
        out.setdefault((kind, max(years), parle_de_vie(url)), SiteReport(kind, max(years), url))
    return sorted(out.values(), key=lambda r: (-r.annee, r.kind))
