from datetime import date
from decimal import Decimal

from oat.sources import bct
from tests.conftest import read_latin1


def test_indicateurs_real_page() -> None:
    updated, rates = bct.parse_indicateurs(read_latin1("bct/indicateurs_2026-12-06.html"))
    by = {r.code: r for r in rates}
    assert updated == date(2026, 12, 4)
    assert by["TAUX_DIRECTEUR"].valeur == Decimal("7.00000") and by["TAUX_DIRECTEUR"].date == date(2026, 12, 4)
    assert by["TM_JOUR"].valeur == Decimal("6.99000")
    assert by["FX_EUR"].date == date(2026, 12, 3) and by["FX_EUR"].valeur == Decimal("3.35063")


def test_infer_year_across_new_year() -> None:
    assert bct._infer_year(31, 12, date(2027, 1, 2)) == date(2026, 12, 31)
    assert bct._infer_year(2, 1, date(2027, 1, 2)) == date(2027, 1, 2)


def test_cours_interbancaire_real_page() -> None:
    rates = {r.code: r for r in bct.parse_cours(read_latin1("bct/cours_2026-12-06.html"))}
    # Premier tableau (opérations en compte et au comptant), pas celui du change manuel (3,302)
    assert rates["FX_EUR"].valeur == Decimal("3.3506")
    assert rates["FX_USD"].valeur == Decimal("3.0681")
    assert rates["FX_EUR"].date == date(2026, 12, 3)


def test_cours_unit_normalisation() -> None:
    rates = {r.code: r for r in bct.parse_cours(read_latin1("bct/cours_2026-12-06.html"), wanted=("JPY",))}
    assert rates["FX_JPY"].valeur < 1  # cours publié pour 1000 yens, ramené à 1 yen


def test_cours_dirham_et_dinar_algerien() -> None:
    html = read_latin1("bct/cours_2026-12-06.html")
    rates = {r.code: r.valeur for r in bct.parse_cours(html)}
    assert set(rates) == {"FX_EUR", "FX_USD", "FX_MAD", "FX_DZD"}
    # publiés pour 10 unités, ramenés à 1 : ordres de grandeur du dirham et du dinar algérien
    assert Decimal("0.2") < rates["FX_MAD"] < Decimal("0.4")
    assert Decimal("0.01") < rates["FX_DZD"] < Decimal("0.04")
    # leur absence ne bloque pas l'euro et le dollar
    sans = {r.code for r in bct.parse_cours(html.replace("MAD", "XXX").replace("DZD", "YYY"))}
    assert sans == {"FX_EUR", "FX_USD"}


def test_tmm_series() -> None:
    rates = bct.parse_monthly_table(read_latin1("bct/tmm_2026-12-06.html"), "TMM", "Taux moyen du marché monétaire")
    by = {r.date: r.valeur for r in rates}
    assert len(rates) == 71  # janvier 2021 → novembre 2026
    assert by[date(2026, 11, 30)] == Decimal("6.99000")
    assert by[date(2021, 1, 31)] == Decimal("6.15000")
    assert date(2026, 12, 31) not in by  # mois non encore publié → absent, pas inventé


def test_taux_directeur_series() -> None:
    rates = bct.parse_monthly_table(read_latin1("bct/taux_directeur_2026-12-06.html"), "TAUX_DIRECTEUR",
                                    "Taux d'intérêt directeur")
    by = {r.date: r.valeur for r in rates}
    assert by[date(2025, 3, 31)] == Decimal("7.50000")
    assert by[date(2026, 11, 30)] == Decimal("7.00000")


def test_last_day() -> None:
    assert bct._last_day(2024, 2) == date(2024, 2, 29)
    assert bct._last_day(2026, 12) == date(2026, 12, 31)
