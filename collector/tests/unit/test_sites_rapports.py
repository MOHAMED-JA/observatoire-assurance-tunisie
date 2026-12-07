"""Rapports publiés sur les sites officiels : vraies pages enregistrées le 07/12/2026."""

from oat.sources import sites_rapports as sr
from tests.conftest import read_bytes


def _read(name: str) -> str:
    return read_bytes(f"sites/{name}").decode("utf-8")


def test_maghrebia_annual_reports() -> None:
    reps = sr.report_links(_read("maghrebia_rapport-annuel_2026-12-07.html"),
                           "https://www.maghrebia.com.tn/site/fr/rapport-annuel.113.html", 2026)
    assert [r.annee for r in reps] == list(range(2025, 2012, -1))
    assert {r.kind for r in reps} == {sr.ANNUAL}
    assert reps[0].url == "https://www.maghrebia.com.tn/documents/Rapport-annuel/RA-Maghrebia-2025.pdf"


def test_comar_statements_and_reports() -> None:
    reps = sr.report_links(_read("comar_etats-financiers_2026-12-07.html"),
                           "https://www.comar.tn/etats-financiers", 2026)
    got = {(r.kind, r.annee) for r in reps}
    assert (sr.ANNUAL, 2025) in got and (sr.STATEMENTS, 2025) in got and (sr.STATEMENTS, 2019) in got
    assert not any("RSE" in r.url.upper() for r in reps)                       # rapport RSE écarté
    assert all("2026-" not in r.url.rsplit("/", 1)[-1] for r in reps)          # dossier d'envoi ≠ exercice


def test_zitouna() -> None:
    reps = sr.report_links(_read("zitouna_rapports-annuels_2026-12-07.html"),
                           "https://zitounatakaful.com/fr/rapports-annuels", 2026)
    assert [r.annee for r in reps] == [2022, 2021, 2019]


def test_candidate_pages_from_sitemap() -> None:
    urls = sr.sitemap_urls(read_bytes("sites/comar_sitemap_2026-12-07.xml").decode())
    pages = sr.candidate_pages("", "https://www.comar.tn/", urls)
    assert pages[0] == "http://www.comar.tn/etats-financiers"                   # page explicite d'abord
    assert all("comar.tn" in p for p in pages) and len(pages) <= 6


def test_candidate_pages_from_home_links() -> None:
    home = ('<a href="/fr/investisseurs">Investisseurs</a><a href="https://autre.tn/rapport">x</a>'
            '<a href="/fr/rapports-rse">RSE</a><a href="/fr/produits">Produits</a>')   # DEMO-TEST
    assert sr.candidate_pages(home, "https://www.exemple.tn/", []) == ["https://www.exemple.tn/fr/investisseurs"]
