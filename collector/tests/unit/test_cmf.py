"""Parseur CMF : liste des publications et rapports trimestriels PDF (vraies publications du T3 2026)."""

from datetime import date
from decimal import Decimal
from functools import cache

import pytest

from oat.sources import StructureChanged, cmf
from tests.conftest import FIX


@cache
def text_of(name: str) -> str:
    return cmf.pdf_to_text((FIX / "cmf" / name).read_bytes())


def total(report: cmf.ParsedReport, ind: str, periode: str) -> Decimal:
    return next(c.valeur for c in report.cells if c.indicateur == ind and c.branche == "total" and c.periode == periode)


def test_list_page_url() -> None:
    assert "field_secteur_value=Secteur" in cmf.list_page_url(0)
    assert "page=3" in cmf.list_page_url(3) and "page=" not in cmf.list_page_url(0)


def test_parse_listing_page0() -> None:
    pubs = cmf.parse_listing((FIX / "cmf" / "liste_assurance_page0_2026-12-06.html").read_text(encoding="utf-8"))
    assert len(pubs) == 30
    star = next(p for p in pubs if p.societe == "STAR" and p.trimestre == 3)
    assert star.annee == 2026 and star.date_publication == date(2026, 10, 21)
    assert star.url_pdf.endswith("/star_indic_3eme_trim_2026.pdf")


def test_parse_listing_last_page_and_empty() -> None:
    pubs = cmf.parse_listing((FIX / "cmf" / "liste_assurance_page12_2026-12-06.html").read_text(encoding="utf-8"))
    assert [p.annee for p in pubs] == [2006, 2006, 2006, 2005]
    empty = '<form id="views-exposed-form-indicateurs-page"></form>'
    assert cmf.parse_listing(empty) == []
    with pytest.raises(StructureChanged):
        cmf.parse_listing("<html><body>maintenance</body></html>")


def test_parse_listing_incomplete_row() -> None:
    html = (FIX / "cmf" / "liste_assurance_page0_2026-12-06.html").read_text(encoding="utf-8")
    with pytest.raises(StructureChanged, match="incomplète"):
        cmf.parse_listing(html.replace("date-display-single", "date-x", 1))


@pytest.mark.parametrize(("name", "factor", "n_first", "cumul_n"), [
    ("star_indic_3eme_trim_2026.pdf", Decimal(1), True, Decimal("389955")),
    ("bna_assurances_indic_3eme_trim_2026.pdf", Decimal(1), True, Decimal("145081")),
    ("assurances_mag_indic_3eme_trim_2026.pdf", Decimal(1), True, Decimal("259562")),
    ("assurances_mag_vie_indic_3eme_trim_2026.pdf", Decimal(1), True, Decimal("117284")),
    ("astree_indic_3eme_trim_2026.pdf", Decimal("0.001"), True, Decimal("229614.140")),
    ("bh_assurance-indic_3eme_trim_2026.pdf", Decimal("0.001"), True, Decimal("193622.988")),
    ("tunis_re_indic_3eme_trim_2026.pdf", Decimal("0.001"), False, Decimal("182871.103")),
])
def test_parse_real_reports(name: str, factor: Decimal, n_first: bool, cumul_n: Decimal) -> None:
    text = text_of(name)
    assert cmf.detect_unit_factor(text) == factor
    assert cmf.detect_column_order(text, 2026) is n_first
    report = cmf.parse_report(text, 2026, 3)
    assert report.sections_suspectes == {}            # toutes les sommes de branches concordent
    assert total(report, "primes_emises", "2026-T3-cumul") == cumul_n
    periods = {c.periode for c in report.cells}
    assert {"2026-T3", "2025-T3", "2026-T3-cumul", "2025-T3-cumul", "2025"} <= periods
    cell = next(c for c in report.cells if c.periode == "2026-T3-cumul")
    assert cell.debut == date(2026, 1, 1) and cell.fin == date(2026, 9, 30) and cell.page >= 1


def test_star_details() -> None:
    r = cmf.parse_report(text_of("star_indic_3eme_trim_2026.pdf"), 2026, 3)
    assert total(r, "primes_emises", "2026-T3") == Decimal("118653")
    assert total(r, "primes_emises", "2025") == Decimal("484114")
    assert {c.branche for c in r.cells if c.indicateur == "primes_emises"} >= {"auto", "vie", "transport", "total"}


def test_unit_missing() -> None:
    with pytest.raises(StructureChanged, match="unité"):
        cmf.detect_unit_factor("Indicateurs d'activité\nPrimes émises 12 13 14 15")


def test_column_order_default_and_short_years() -> None:
    assert cmf.detect_column_order("pas d'en-tête", 2026) is True
    assert cmf.detect_column_order("Libellé   T3-25   T3-26", 2026) is False


def test_report_without_primes_section() -> None:
    # DEMO-TEST : rapport fabriqué sans section « primes émises » (valeurs fictives).
    text = ("Montants en DT\nLibellé  T3 2026  T3 2025  Cumul 2026  Cumul 2025\n"
            "Sinistres réglés\nTotal  1 000  1 000  3 000  3 000\n")
    with pytest.raises(StructureChanged, match="primes"):
        cmf.parse_report(text, 2026, 3)


def test_report_without_tables() -> None:
    with pytest.raises(StructureChanged, match="aucun tableau"):
        cmf.parse_report("Indicateurs en DT\nAucune donnée\n", 2026, 3)


def test_sum_mismatch_flags_section() -> None:
    # DEMO-TEST : rapport fabriqué pour vérifier le contrôle de somme (valeurs fictives, jamais publiées).
    text = ("Montants en DT\nLibellé  T3 2026  T3 2025  Cumul 2026  Cumul 2025\n"
            "Primes émises\n"
            "Automobile  1 000  1 000  3 000  3 000\n"
            "Groupe maladie  1 000  1 000  3 000  3 000\n"
            "Total  9 000  2 000  6 000  6 000\n")
    r = cmf.parse_report(text, 2026, 3)
    assert "primes_emises" in r.sections_suspectes


def test_map_columns_q1_and_q4() -> None:
    q1 = cmf._map_columns([Decimal(1), Decimal(2), Decimal(3)], 3, 2026, 1, True)
    assert [p for p, *_ in q1] == ["2026-T1", "2025-T1", "2025"]
    q4 = cmf._map_columns([Decimal(i) for i in range(4)], 4, 2026, 4, True)
    assert ("2026", date(2026, 1, 1), date(2026, 12, 31), Decimal(2)) in q4
    with pytest.raises(StructureChanged, match="disposition"):
        cmf._map_columns([Decimal(1)] * 2, 2, 2026, 3, True)


def test_unit_split_over_two_lines_maghrebia_vie_2024() -> None:
    # Vraie publication : « (Unité : 1000 » et « dinars) » sont sur deux lignes de l'en-tête.
    text = text_of("indic_1trim24_assurances_mag_vie.pdf")
    assert cmf.detect_unit_factor(text) == Decimal(1)
    r = cmf.parse_report(text, 2024, 1)
    assert r.sections_suspectes == {}
    assert total(r, "primes_emises", "2024-T1") == Decimal("31743")
    epargne = next(c.valeur for c in r.cells if c.indicateur == "primes_emises" and c.branche == "vie_epargne"
                   and c.periode == "2024-T1")
    assert epargne == Decimal("23557")


def test_non_insurers_of_the_listing_are_recognised() -> None:
    # ELECTROSTAR figure dans la liste « assurance » du CMF (2006 à 2010) sans être un assureur
    assert not cmf.is_insurer("ELECTROSTAR") and not cmf.is_insurer("Electrostar")
    assert cmf.is_insurer("STAR") and cmf.is_insurer("ASSURANCES SALIM") and cmf.is_insurer("CARTE")
