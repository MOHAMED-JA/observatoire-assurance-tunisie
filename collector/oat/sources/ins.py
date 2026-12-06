"""Institut National de la Statistique : indice des prix à la consommation (IPC).

Chemin : accueil → dernière publication « indice-des-prix-la-consommation-<mois>-<année> » → fichier XLSX
des résultats définitifs → ligne « ENSEMBLE »."""

from __future__ import annotations

import io
import re
from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal
from urllib.parse import urljoin

import openpyxl
from bs4 import BeautifulSoup

from oat.sources import StructureChanged

INS_BASE = "https://www.ins.tn/"
_PUB_RE = re.compile(r"/publication/indice-des-prix-la-consommation-([a-zéû]+)-(\d{4})$")


@dataclass(frozen=True)
class IpcResult:
    periode: date               # premier jour du mois observé
    glissement_annuel: Decimal  # %
    variation_mensuelle: Decimal  # %


def find_latest_publication(home_html: str, base: str = INS_BASE) -> str:
    soup = BeautifulSoup(home_html, "lxml")
    for a in soup.find_all("a", href=True):
        href = str(a["href"]).strip()
        if _PUB_RE.search(href):
            return urljoin(base, href)
    raise StructureChanged("ins_ipc", "lien vers la publication IPC introuvable sur l'accueil")


def find_xlsx(publication_html: str, base: str = INS_BASE) -> str:
    soup = BeautifulSoup(publication_html, "lxml")
    for a in soup.find_all("a", href=True):
        href = str(a["href"])
        if href.lower().endswith(".xlsx") and "ipc" in href.lower():
            return urljoin(base, href)
    raise StructureChanged("ins_ipc", "fichier XLSX de l'IPC introuvable dans la publication")


def _month_start(v: object) -> date | None:
    if isinstance(v, datetime):
        return date(v.year, v.month, 1)
    return None


def parse_ipc_xlsx(content: bytes) -> IpcResult:
    """Feuille « Resultat » : une ligne d'en-têtes donne le mois observé (même date sur plusieurs
    colonnes), la ligne suivante le mois de comparaison. On choisit la colonne comparée au même mois
    de l'année précédente (glissement annuel) et celle comparée au mois précédent (variation mensuelle)."""
    wb = openpyxl.load_workbook(io.BytesIO(content), read_only=True, data_only=True)
    if "Resultat" not in wb.sheetnames:
        raise StructureChanged("ins_ipc", f"feuille « Resultat » absente : {wb.sheetnames}")
    rows = list(wb["Resultat"].iter_rows(min_row=1, max_row=80, values_only=True))
    wb.close()

    header_idx = None
    for i, row in enumerate(rows[:-1]):
        dates = [_month_start(v) for v in row]
        observed = {d for d in dates if d}
        if len(observed) == 1 and sum(1 for d in dates if d) >= 2:
            header_idx = i
            break
    if header_idx is None:
        raise StructureChanged("ins_ipc", "ligne d'en-tête des mois introuvable")

    observed_month = next(d for d in (_month_start(v) for v in rows[header_idx]) if d)
    compare = [_month_start(v) for v in rows[header_idx + 1]]
    prev_year = date(observed_month.year - 1, observed_month.month, 1)
    prev_month = (date(observed_month.year - 1, 12, 1) if observed_month.month == 1
                  else date(observed_month.year, observed_month.month - 1, 1))
    try:
        col_year = compare.index(prev_year)
        col_month = compare.index(prev_month)
    except ValueError as exc:
        raise StructureChanged("ins_ipc", "colonnes de comparaison (N-1, M-1) introuvables") from exc

    for row in rows[header_idx + 2:]:
        if any(isinstance(v, str) and v.strip().upper() == "ENSEMBLE" for v in row):
            gy, gm = row[col_year], row[col_month]
            if not isinstance(gy, int | float) or not isinstance(gm, int | float):
                raise StructureChanged("ins_ipc", "valeurs de la ligne ENSEMBLE non numériques")
            return IpcResult(
                observed_month,
                Decimal(str(round(gy, 2))),
                Decimal(str(round(gm, 2))),
            )
    raise StructureChanged("ins_ipc", "ligne « ENSEMBLE » introuvable")


def parse_publication_date(publication_html: str) -> date | None:
    """« Date edition 05-12-2026 » sur la page de publication."""
    text = BeautifulSoup(publication_html, "lxml").get_text(" ", strip=True)
    m = re.search(r"Date edition\s+(\d{2})-(\d{2})-(\d{4})", text)
    return date(int(m.group(3)), int(m.group(2)), int(m.group(1))) if m else None
