"""Liste APE et rapports annuels du CMF : vrais fichiers enregistrés le 07/12/2026."""

from datetime import date

import pytest

from oat.sources import StructureChanged
from oat.sources import cmf_emetteurs as ce
from oat.sources.cmf import pdf_to_text
from tests.conftest import read_bytes

KNOWN = {"STAR": 1, "ASTREE": 2, "TUNIS RE": 3, "MAGHREBIA": 4, "MAGHREBIA VIE": 5, "BH": 6, "BNA": 7,
         "UIB": 8, "AL BARAKA": 9, "COMAR": 10, "CARTE VIE": 11, "BIAT": 12}
ALIASES = {1: {"STAR"}, 2: {"ASTREE"}, 3: {"TUNIS RE", "TUNIS - RE"}, 8: {"UIB ASSURANCES"},
           9: {"AL BARAKA ASSURANCES"}, 12: {"ASSURANCES BIAT"}}


@pytest.fixture(scope="module")
def ape() -> ce.ApeList:
    return ce.parse_ape(pdf_to_text(read_bytes("cmf/liste_ape_2026-11-18.pdf")))


def test_ape_sections_and_date(ape: ce.ApeList) -> None:
    assert ape.mise_a_jour == date(2026, 11, 18)
    assert sum(e.cotee for e in ape.entries) == 75
    listed = sorted(e.nom for e in ape.insurers() if e.cotee)
    assert len(listed) == 7
    assert 'Société Tunisienne d\'Assurances et de Réassurances "STAR"' in listed  # nom court après les espaces
    carte_vie = next(e for e in ape.insurers() if "CARTE VIE" in e.keys)          # nom sur deux lignes
    assert not carte_vie.cotee


def test_listing_statuses_ignore_homonym_banks(ape: ce.ApeList) -> None:
    statuses, conflicts = ce.listing_statuses(ape, KNOWN)
    by_id = {s.company_id: s.cotee for s in statuses}
    assert conflicts == []
    assert all(by_id[i] for i in (1, 2, 3, 4, 5, 6, 7))
    # « Union Internationale de Banques "UIB" » et « Al Baraka Bank » sont cotées / APE mais ne sont pas
    # des assureurs : UIB Assurances et Al Baraka Assurances restent « non cotées ».
    assert by_id[8] is False and by_id[9] is False and by_id[10] is False and by_id[12] is False


def test_ape_structure_changed() -> None:
    with pytest.raises(StructureChanged):
        ce.parse_ape("Mise à jour le 01/01/2026\nune page sans les sections attendues")


def test_find_ape_link() -> None:
    html = read_bytes("cmf/rapports_annuels_p0.html").decode()
    assert ce.find_ape_link(html) == "https://www.cmf.tn/sites/default/files/pdfs/cmf/acteurs/Liste APE 18-11-2026.pdf"
    assert ce.find_ape_link("<html><a href='/x.pdf'>Autre</a></html>") is None


def test_reports_and_company_matching() -> None:
    star = ce.parse_reports(read_bytes("cmf/rapports_annuels_star.html").decode())
    assert len(star) == 13 and star[0].annee == 2025 and star[0].url.endswith("star_rapport_annuel_2025.pdf")
    assert any(r.annee is None for r in star)          # exercice absent de la fiche CMF : jamais deviné
    page0 = read_bytes("cmf/rapports_annuels_p0.html").decode()
    assert len(ce.parse_reports(page0)) == 30
    options = ce.company_options(page0)
    matched = {o for o in options if ce.match_company(o, KNOWN, ALIASES)}
    assert {"STAR", "ASTREE", "Tunis RE", "TUNIS RE ", "BNA  Assurance", "ASSURANCE BIAT"} <= matched
    assert not {"UIB", "AL BARAKA", "BH", "BNA", "BIAT"} & matched   # banques homonymes écartées
    assert ce.company_filter_url("STAR").endswith("field_soci_t_rapp_value=STAR&field_ann_e_rapport_soc_tid=All")
    assert ce.list_page_url(2).endswith("&page=2")


def test_reports_page_structure_changed() -> None:
    with pytest.raises(StructureChanged):
        ce.parse_reports("<html><body>maintenance</body></html>")
    with pytest.raises(StructureChanged):
        ce.company_options("<html></html>")
