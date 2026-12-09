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


def test_balance_total_recomputed_when_not_printed() -> None:
    # BH Assurance 2025 : aucune ligne « total » ; AC1 à AC7 = CP + PA1 à PA7 = 611 172 463 DT (rapport du
    # commissaire aux comptes : « total bilan de 611 172 463 DT »)
    e = extract(read("bh_assurance_efd311225"))
    assert e.values["TA"] == Decimal("611172463") and e.problems == []
    assert any("recalculé" in n for n in e.notes)
    # frais : la ligne de chiffres sous CHV44 est le sous-total de CHV4, pas le montant de CHV5 (vide)
    assert e.values["FG"] == Decimal("50633753")


def test_amount_printed_above_its_label() -> None:
    # Lloyd Vie 2025 : « 35 006 » au-dessus de PRNT2, « 10 297 » au-dessus de CHNT3
    e = extract(read("lloyd_vie_efd311225"))
    assert e.values["RNT"] == Decimal("24709")
    # « 1 373 879 184 202 564 » : amortissements et net collés sur la ligne « Total »
    assert e.values["TA"] == Decimal("184202564") and e.problems == []


def test_spaced_letters_in_total_label() -> None:
    # Hayett 2025 : « TOTAL DES C APITAUX PROPRES ET DU PASSIF », unité absente déduite du bilan
    e = extract(read("hayett_assurances_efd311225"))
    assert e.values["TA"] == Decimal("631233004") and e.unite == 1


def test_semestre_bna_2026_read_with_the_semester_column() -> None:
    # états intermédiaires au 30/06/2026 : colonnes 30/06/2026, 30/06/2025, 31/12/2025
    e = extract(read("bna_assurances_efi30062026"), fin="30/06")
    assert e.exercice == 2026 and e.unite == 1 and e.problems == []
    assert e.values["CA"] == Decimal("99917715") and e.values["RN"] == Decimal("8482386")
    assert e.values["TA"] == Decimal("679320211")
    # lu comme un exercice, le document serait daté de la colonne de comparaison (31/12/2025)
    assert extract(read("bna_assurances_efi30062026")).exercice == 2025


def test_semestre_star_2026_controls_fail() -> None:
    # deux lignes CP5 (résultat en instance d'affectation et résultat reporté) : le contrôle des capitaux
    # propres échoue, le document ira en quarantaine
    e = extract(read("star_efi_30062026"), fin="30/06")
    assert e.exercice == 2026 and e.problems
