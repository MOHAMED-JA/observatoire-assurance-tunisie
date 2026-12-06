"""FTUSA : veille sur les rapports annuels du marché (page « rapports-annuels »).

Les liens sont des images sans texte : l'année du rapport se lit dans le nom du fichier. Les chiffres du
rapport (PDF de plus de 10 Mo) ne sont pas extraits automatiquement : la FTUSA sert de source secondaire de
recoupement, consultée à la main quand un nouveau rapport est signalé."""

from __future__ import annotations

import re
from dataclasses import dataclass
from urllib.parse import unquote

from bs4 import BeautifulSoup

from oat.sources import StructureChanged

FTUSA_URL = "https://www.ftusanet.org/rapports-annuels/"
_REPORT = re.compile(r"(?:rapport|tunisienne)[^/]*?((?:19|20)\d{2})(?!\d)", re.I)


@dataclass(frozen=True)
class Report:
    annee: int
    url: str


def parse_reports(html: str) -> list[Report]:
    soup = BeautifulSoup(html, "lxml")
    by_year: dict[int, str] = {}
    for a in soup.find_all("a", href=re.compile(r"\.pdf$", re.I)):
        href = str(a["href"]).strip()
        name = unquote(href.rsplit("/", 1)[-1])
        m = _REPORT.search(name)
        if not m:
            continue
        year = int(m.group(1))
        by_year.setdefault(year, href.replace("http://ftusanet.org/", "https://www.ftusanet.org/"))
    if not by_year:
        raise StructureChanged("ftusa_rapport", "aucun lien vers un rapport annuel reconnu")
    return [Report(y, u) for y, u in sorted(by_year.items())]
