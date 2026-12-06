"""Tests de contrat : si la structure d'une source change, le parseur doit refuser (StructureChanged)
au lieu de produire une valeur. Les pages altérées sont dérivées des vraies pages enregistrées."""

import io

import openpyxl
import pytest

from oat.sources import StructureChanged, bct, ins
from tests.conftest import read_bytes, read_latin1


def test_indicateurs_without_update_date() -> None:
    html = read_latin1("bct/indicateurs_2026-12-06.html").replace("Mis à jour le", "Actualisé")
    with pytest.raises(StructureChanged, match="Mis à jour"):
        bct.parse_indicateurs(html)


def test_indicateurs_renamed_row() -> None:
    html = read_latin1("bct/indicateurs_2026-12-06.html").replace("Taux d'intérêt directeur", "Taux pivot")
    with pytest.raises(StructureChanged, match="TAUX_DIRECTEUR"):
        bct.parse_indicateurs(html)


def test_indicateurs_bad_date() -> None:
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(read_latin1("bct/indicateurs_2026-12-06.html"), "lxml")
    for tr in soup.find_all("tr"):
        tds = tr.find_all("td")
        if tds and tds[0].get_text(" ", strip=True).lower().startswith("taux d'intérêt directeur"):
            tds[1].string = "4 déc."
    with pytest.raises(StructureChanged, match="date illisible"):
        bct.parse_indicateurs(str(soup))


def test_cours_heading_changed() -> None:
    html = read_latin1("bct/cours_2026-12-06.html").replace("Opérations en Compte", "Opérations")
    with pytest.raises(StructureChanged):
        bct.parse_cours(html)


def test_cours_currency_missing() -> None:
    with pytest.raises(StructureChanged, match="absentes"):
        bct.parse_cours(read_latin1("bct/cours_2026-12-06.html"), wanted=("EUR", "XXX"))


def test_cours_missing_date() -> None:
    html = read_latin1("bct/cours_2026-12-06.html").replace("Journée du", "Séance")
    with pytest.raises(StructureChanged, match="Journée"):
        bct.parse_cours(html)


def test_monthly_title_missing() -> None:
    with pytest.raises(StructureChanged, match="titre"):
        bct.parse_monthly_table(read_latin1("bct/tmm_2026-12-06.html"), "TMM", "Titre inexistant")


def test_monthly_table_missing() -> None:
    with pytest.raises(StructureChanged, match="mois"):
        bct.parse_monthly_table("<html><body>Taux moyen</body></html>", "TMM", "Taux moyen")


def test_ins_home_without_link() -> None:
    with pytest.raises(StructureChanged):
        ins.find_latest_publication("<html><a href='/autre'>x</a></html>")


def test_ins_publication_without_xlsx() -> None:
    with pytest.raises(StructureChanged):
        ins.find_xlsx("<html><a href='/note.pdf'>x</a></html>")


def _workbook_bytes(mutate: str) -> bytes:
    wb = openpyxl.load_workbook(io.BytesIO(read_bytes("ins/ipc_2026-11.xlsx")))
    ws = wb["Resultat"]
    if mutate == "rename_sheet":
        ws.title = "Feuille1"
    elif mutate == "no_ensemble":
        for row in ws.iter_rows():
            for c in row:
                if isinstance(c.value, str) and c.value.strip().upper() == "ENSEMBLE":
                    c.value = "TOTAL"
    elif mutate == "no_header":
        for row in ws.iter_rows(max_row=12):
            for c in row:
                if hasattr(c.value, "year"):
                    c.value = "date"
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


@pytest.mark.parametrize("mutate", ["rename_sheet", "no_ensemble", "no_header"])
def test_ipc_structure_changes(mutate: str) -> None:
    with pytest.raises(StructureChanged):
        ins.parse_ipc_xlsx(_workbook_bytes(mutate))
