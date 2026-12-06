import pytest

from oat.referentiel import BASES, BRANCHES, company_key, indicator_def


@pytest.mark.parametrize(("a", "b"), [
    ("BNA Assurances", "BNA ASSURANCE"), ("TUNIS - RE", "TUNIS RE"), ("ASSURANCES MAGHREBIA", "MAGHREBIA"),
    ("Astrée", "ASTREE"), ("UIB ASSURANCES (1)", "UIB"),
])
def test_company_key_matches_sources(a: str, b: str) -> None:
    assert company_key(a) == company_key(b)


def test_company_key_keeps_vie_distinct() -> None:
    assert company_key("MAGHREBIA VIE") != company_key("MAGHREBIA")


def test_indicator_def_units() -> None:
    d = indicator_def("primes_emises", "auto")
    assert (d.code, d.unite, d.frequence, d.famille) == ("primes_emises.auto", "kTND", "trimestrielle", "activite")
    assert indicator_def("primes_nettes_marche", "total").unite == "MDT"
    assert indicator_def("primes_nettes_societe", "total").famille == "marche"
    assert indicator_def("nb_sinistres_declares", "total").unite == "nombre"


def test_labels_bilingual() -> None:
    assert all(fr and ar and d for fr, ar, d in BASES.values())
    assert all(fr and ar for fr, ar in BRANCHES.values())
