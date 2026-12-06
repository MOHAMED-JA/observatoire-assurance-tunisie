from decimal import Decimal

import pytest

from oat.numbers import parse_fr_number


@pytest.mark.parametrize("raw,expected", [
    ("7,00000", Decimal("7.00000")), ("1 336,5", Decimal("1336.5")), ("-0,51", Decimal("-0.51")),
    ("31,5%", Decimal("31.5")), ("1.336,5", Decimal("1336.5")), ("29384", Decimal("29384")),
    (" 3,302", Decimal("3.302")),
])
def test_parse_ok(raw: str, expected: Decimal) -> None:
    assert parse_fr_number(raw) == expected


@pytest.mark.parametrize("raw", [None, "", "-", "  ", "n.d."])
def test_empty(raw: str | None) -> None:
    assert parse_fr_number(raw) is None


def test_garbage_raises() -> None:
    with pytest.raises(ValueError):
        parse_fr_number("abc")
