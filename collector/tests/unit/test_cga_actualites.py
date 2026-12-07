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
