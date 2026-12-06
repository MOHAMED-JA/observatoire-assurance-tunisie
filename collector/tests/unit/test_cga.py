"""Parseur CGA : statistiques annuelles du marché (vraies pages enregistrées le 06/12/2026)."""

from decimal import Decimal

import pytest

from oat.sources import StructureChanged, cga
from tests.conftest import FIX


def page(name: str) -> str:
    return (FIX / "cga" / name).read_text(encoding="utf-8", errors="replace")


@pytest.mark.parametrize(("page_id", "name", "total_2025"), [
    (53, "primes_nettes_id53_2026-12-06.html", Decimal("4242.6")),
    (54, "indemnisations_id54_2026-12-06.html", Decimal("2354.9")),
    (57, "charges_techniques_id57_2026-12-06.html", Decimal("1185.8")),
])
def test_branch_pages(page_id: int, name: str, total_2025: Decimal) -> None:
    values, issues = cga.parse_branch_page(page(name), page_id)
    assert len(values) == 60 and issues == []
    assert {v.annee for v in values} == {2021, 2022, 2023, 2024, 2025}
    assert next(v.valeur for v in values if v.branche == "total" and v.annee == 2025) == total_2025


def test_branch_page_wrong_title() -> None:
    with pytest.raises(StructureChanged, match="titre"):
        cga.parse_branch_page(page("primes_nettes_id53_2026-12-06.html"), 54)


def test_branch_page_unknown_branch() -> None:
    html = page("primes_nettes_id53_2026-12-06.html").replace("Assrance  Automobile", "Assrance  Velomoteur")
    with pytest.raises(StructureChanged, match="branche inconnue"):
        cga.parse_branch_page(html, 53)


def test_market_sums_detects_gap() -> None:
    # DEMO-TEST : valeurs fictives pour vérifier le contrôle total = vie + non-vie.
    vals = [cga.MarketValue("x", "vie", 2025, Decimal(10)), cga.MarketValue("x", "non_vie", 2025, Decimal(20)),
            cga.MarketValue("x", "auto", 2025, Decimal(20)), cga.MarketValue("x", "total", 2025, Decimal(50))]
    assert [i.cle for i in cga.check_market_sums(vals)] == ["2025/total"]


def test_company_page_and_real_total_issue() -> None:
    values, totals, issues = cga.parse_company_page(page("primes_par_societe_id139_2026-12-06.html"))
    assert len(values) == 48
    assert {v.annee for v in values} == {2024, 2025}
    star = next(v for v in values if v.societe == "STAR" and v.annee == 2025)
    assert star.valeur == Decimal("482.8") and "directe" in star.groupe.lower()
    assert "UIB ASSURANCES" in {v.societe for v in values}          # note « (1) » retirée
    # Anomalie réelle de la source : TOTAL 1 2025 publié (3819,6) ≠ somme des sociétés d'assurance directe.
    assert [i.cle for i in issues] == ["TOTAL 1/2025"]
    assert issues[0].total == Decimal("3819.6")
    assert "TOTAL 1" in totals


def test_company_page_wrong_title() -> None:
    with pytest.raises(StructureChanged):
        cga.parse_company_page("<html><body><table></table></body></html>")


@pytest.mark.parametrize(("spec", "kind"), [
    ("REASSURANCE", "reassurance"),
    ("ASSURANCE CONVENTIONNELLE MULTI - BRANCHES", "mixte"),
    ("ASSURANCE CONVENTIONNELLE VIE & CAPITALISATION", "vie"),
    ("ASSURANCE CONVENTIONNELLE NON VIE", "non_vie"),
    ("ASSURANCE EXPORTATIONS & CREDITS", "non_vie"),
    ("AUTRE", None),
])
def test_company_kind(spec: str, kind: str | None) -> None:
    assert cga.company_kind(spec) == kind
