"""Lecture des états financiers NCT 26 publiés au CMF (textes réels extraits par pdftotext -layout)."""

from decimal import Decimal
from pathlib import Path

import pytest

from oat.etats_financiers import RATIOS, extract, ratio_parts, split_lines

EF = Path(__file__).resolve().parents[1] / "fixtures" / "cmf" / "ef"


def read(name: str) -> str:
    return (EF / f"{name}.txt").read_text("utf-8")


def test_star_2024_full_statements() -> None:
    e = extract(read("star_efd311224"))
    assert e.exercice == 2024 and e.unite == 1 and e.problems == []
    v = e.values
    assert v["TA"] == Decimal("1571835370")
    assert v["CP"] == Decimal("400084737") and v["RN"] == Decimal("29813006")
    assert v["PLAC"] == Decimal("1112770497") and v["PT"] == Decimal("981457298")
    assert v["PA"] == Decimal("428865079") and v["RT"] == Decimal("14305796")
    assert e.pages["TA"] == 2 and e.pages["PA"] == 4


def test_unit_inferred_when_not_printed() -> None:
    e = extract(read("comar_efd311225"))
    assert e.problems == [] and "unité déduite de l'ordre de grandeur du bilan" in e.notes
    assert e.values["RN"] == Decimal("82150543")


def test_merged_columns_are_split() -> None:
    # « 500 000 148 258 747 » : amortissement et net collés par un seul espace
    e = extract(read("bh_assurance_efd311224"))
    assert e.values["PLAC"] == Decimal("358971526") and e.problems == []


def test_life_insurer_six_column_balance_sheet() -> None:
    e = extract(read("attijari_assurance_fd311225"))
    assert e.problems == [] and e.values["TA"] == Decimal("1023451730")
    assert e.values["PA"] == e.values["CA"] == Decimal("168582816")


def test_takaful_technical_statements_not_read() -> None:
    e = extract(read("zitouna_takaful_efd311225"))
    assert "PA" not in e.values and e.values["TA"] == Decimal("487208108")
    assert "états de résultat technique non lisibles" in e.notes


def test_inconsistent_equity_is_a_problem() -> None:
    e = extract(read("uib_assurances_fd311225"))
    assert e.problems and "capitaux propres" in e.problems[0]


def test_ratios_from_biat_2025() -> None:
    v = extract(read("biat_assurances_efd311225")).values
    parts = {r.code: ratio_parts(r, v) for r in RATIOS}
    roe = parts["roe"]
    assert roe is not None and roe[0] == v["RN"] and roe[1] == v["CP"]
    sp = parts["sp"]
    assert sp is not None and Decimal("0.5") < sp[0] / sp[1] < Decimal("1.2")
    assert ratio_parts(next(r for r in RATIOS if r.code == "roe"), {}) is None


def test_no_statement_gives_nothing() -> None:
    e = extract("Rapport du commissaire aux comptes\nAucun état chiffré.\n")
    assert e.values == {} and e.exercice is None


@pytest.mark.parametrize("raw,expected", [("1 234 567", "1234567"), ("(12 500)", "-12500"), ("1.234.567", "1234567")])
def test_numbers(raw: str, expected: str) -> None:
    lines = split_lines(f"   AC1 Actifs incorporels      {raw}\n")
    assert lines[0].tokens[0].value == Decimal(expected)
