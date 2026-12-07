"""Rapports annuels du CGA annoncés dans les actualités : vraies pages enregistrées le 07/12/2026."""

from datetime import date

import pytest

from oat.sources import StructureChanged
from oat.sources import cga_actualites as ca
from tests.conftest import read_bytes


def test_news_list_and_report_detection() -> None:
    links = ca.parse_news_list(read_bytes("cga/actualites_144.html").decode())
    assert len(links) == 20
    assert [(n.news_id, n.titre) for n in links if ca.is_report_title(n.titre)] == [(463, "Rapport annuel 2024")]
    archive = ca.parse_news_list(read_bytes("cga/archives_143_p4.html").decode())
    assert (299, "Rapport Annuel 2020") in [(n.news_id, n.titre) for n in archive if ca.is_report_title(n.titre)]
    assert len(ca.archive_pages(read_bytes("cga/archives_143_p4.html").decode())) == 5


def test_titles_excluded() -> None:
    assert not ca.is_report_title("Rapport annuel de l'accès à l'information 2024")
    assert not ca.is_report_title("Avenant au règlement CGA N°01/2021 relatif au reporting et au rapport annuel")


def test_report_page() -> None:
    link = next(n for n in ca.parse_news_list(read_bytes("cga/actualites_144.html").decode()) if n.news_id == 463)
    rep = ca.parse_report_page(read_bytes("cga/actualite_463_rapport_2024.html").decode(), link)
    assert rep.titre == "Rapport annuel du secteur des assurances 2024" and rep.annee == 2024
    assert rep.date_publication == date(2026, 2, 10)
    assert rep.url_document.startswith("https://drive.google.com/")


def test_structure_changed() -> None:
    with pytest.raises(StructureChanged):
        ca.parse_news_list("<html><body>vide</body></html>")
    link = ca.NewsLink(1, "Rapport annuel 2030", "https://www.cga.gov.tn/x")
    with pytest.raises(StructureChanged):
        ca.parse_report_page("<html></html>", link)


def test_reports_list_page() -> None:
    reps = ca.parse_reports_list(read_bytes("cga/rapports_id96_2026-12-07.html").decode())
    years = [r.annee for r in reps]
    assert years[0] == 2024 and years[-1] == 2006 and len(years) == 17 and 2007 not in years and 2009 not in years
    r22 = next(r for r in reps if r.annee == 2022)
    assert r22.titre == "Rapport annuel du secteur des assurances 2022"
    assert r22.url_document == "https://www.cga.gov.tn/fileadmin/contenus/pdf/RAP_CGA_FR_ANG_2022.pdf"
    assert next(r for r in reps if r.annee == 2024).url_document.startswith("https://drive.google.com/")


def test_reports_list_structure_changed() -> None:
    with pytest.raises(StructureChanged):
        ca.parse_reports_list("<html><a href='x.pdf'>Rapports Annuels de l'accès à l'information</a></html>")
