from datetime import date
from decimal import Decimal

import pytest
from pydantic import ValidationError

from oat.models import RateObservation
from oat.quality import check_cross_source, check_rate, check_sum

H = "a" * 64


def obs(code: str, v: str, unite: str = "%") -> RateObservation:
    return RateObservation(code=code, date=date(2026, 12, 4), valeur=Decimal(v), unite=unite,  # type: ignore[arg-type]
                           source_id="DEMO-TEST", url_document="https://example.test", hash_brut=H)


def test_valid_rate() -> None:
    assert check_rate(obs("TMM", "6.99"), Decimal("7.00")) == []


def test_out_of_bounds() -> None:
    assert [i.motif for i in check_rate(obs("TMM", "69.9"), None)] == ["hors_bornes"]


def test_variation_threshold() -> None:
    assert [i.motif for i in check_rate(obs("TAUX_DIRECTEUR", "10"), Decimal("7"))] == ["variation_seuil"]


def test_wrong_unit_and_unknown() -> None:
    assert check_rate(obs("FX_EUR", "3.35", "%"), None)[0].motif == "unite"
    assert check_rate(obs("INCONNU", "1"), None)[0].motif == "indicateur_inconnu"


def test_hash_length_enforced() -> None:
    with pytest.raises(ValidationError):
        RateObservation(code="TMM", date=date(2026, 1, 1), valeur=Decimal(1), unite="%",
                        source_id="x", url_document="u", hash_brut="court")


def test_non_finite_rejected() -> None:
    with pytest.raises(ValidationError):
        obs("TMM", "NaN")


def test_cross_source() -> None:
    assert check_cross_source("FX_EUR", Decimal("3.3506"), Decimal("3.35063"), Decimal("0.001")) is None
    assert check_cross_source("FX_EUR", Decimal("3.30"), Decimal("3.35"), Decimal("0.001")) is not None


def test_sum_of_branches() -> None:
    # Valeurs réelles du PDF CMF STAR T3 2026 (primes émises, en milliers de dinars)
    parts = {"auto": Decimal(54995), "irds": Decimal(11414), "transport": Decimal(3674),
             "autres": Decimal(35291), "vie": Decimal(13279)}
    assert check_sum(parts, Decimal(118653)) is None
    assert check_sum(parts, Decimal(128653)) is not None
