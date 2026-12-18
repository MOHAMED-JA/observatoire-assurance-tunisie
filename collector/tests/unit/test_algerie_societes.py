"""Production des sociétés algériennes (CNA, « L'assurance algérienne en chiffres »).
Les montants marqués DEMO-TEST sont fictifs ; les autres reprennent les éditions publiées par le CNA."""

import json
from decimal import Decimal

import pytest

from oat.algerie_societes import Section, _clean, _numbers, _values, check, editions, load, match, public

ANALYSE_HTML = """
<a href="http://cna.dz/wp-content/uploads/2020/12/Notestatistique-Lassurancealgerienneenchiffres2019-1.pdf">2019</a>
<a href="https://cna.dz/wp-content/uploads/2025/07/Lassurance-algerienne-en-chiffres-2024.pdf">2024</a>
<a href="https://cna.dz/wp-content/uploads/2025/07/NC-T4-2024.pdf">note</a>
"""


def test_editions_par_annee_en_https() -> None:
    eds = editions(ANALYSE_HTML)
    assert list(eds) == [2019, 2024]
    assert eds[2019].startswith("https://cna.dz/")
    assert "NC-T4" not in " ".join(eds.values())


def test_deux_points_colle_au_nombre() -> None:
    ws = _clean([(10.0, 50.0, 25.0, 58.0, ":15"), (27.0, 50.0, 40.0, 58.0, "595")])
    assert ws[0][4] == "15" and ws[0][0] == pytest.approx(15.0)
    assert [n[2] for n in _numbers(ws)] == [15595]


def test_fiches_production_nom_sous_la_valeur() -> None:
    # DEMO-TEST : deux fiches « Production : N » avec le nom de la société en dessous
    ws = [(10.0, 100.0, 50.0, 108.0, "Production"), (52.0, 100.0, 54.0, 108.0, ":"), (58.0, 100.0, 70.0, 108.0, "12"),
          (72.0, 100.0, 90.0, 108.0, "345"), (30.0, 120.0, 50.0, 128.0, "SAA"),
          (210.0, 100.0, 250.0, 108.0, "Production"), (258.0, 100.0, 270.0, 108.0, "9"),
          (272.0, 100.0, 290.0, 108.0, "876"), (230.0, 120.0, 250.0, 128.0, "CAAT")]
    vals, sens = _values(ws)
    assert sens == 1
    assert sorted(v for _, _, v in vals) == [9876, 12345]


def test_appariement_optimal_une_valeur_par_societe() -> None:
    # le choix glouton donnerait 30 à AXA (plus proche) et laisserait GAM sans valeur
    items = [(100.0, 100.0, 30), (100.0, 140.0, 20)]
    names = [(100.0, 110.0, "AXA"), (100.0, 104.0, "GAM"), (100.0, 150.0, "AXA")]
    out = match(items, names, lambda dx, dy: abs(dx) < 50 and 0 < dy < 40)
    assert out == {"GAM": 30, "AXA": 20}


def test_appariement_borne_par_ok() -> None:
    out = match([(0.0, 0.0, 1)], [(500.0, 5.0, "SAA")], lambda dx, dy: abs(dx) < 50)
    assert out == {}


def _sec(prod: dict[str, int], parts: dict[str, str]) -> Section:
    return Section(20, 21, prod, {k: Decimal(v) for k, v in parts.items()})


def test_controle_parts_publiees() -> None:
    # DEMO-TEST
    assert check(_sec({"A": 600, "B": 300, "C": 100}, {"A": "60.0", "B": "30.0", "C": "10.0"})) is None
    assert check(_sec({"A": 600, "B": 300, "C": 100}, {"A": "60.0", "B": "30.0"})) == "part publiée introuvable pour C"
    motif = check(_sec({"A": 600, "B": 300, "C": 100}, {"A": "60.0", "B": "28.0", "C": "10.0"}))
    assert motif is not None and "B : 300 M DA" in motif


def test_incoherence_publiee_par_le_cna_ecartee() -> None:
    # édition 2024, dommages : CIAR 13 540 M DA mais 6,8 % publiés ; la section doit être écartée, jamais corrigée
    prod = {"SAA": 33140, "CAAT": 30078, "CASH": 20924, "CAAR": 15595, "CNMA": 13647, "CIAR": 13540,
            "ALLIANCE": 6258, "TRUST": 6023, "SALAMA": 4862, "GIG": 4258, "GAM": 3051, "AXA": 2088, "CAGEX": 2016,
            "SGCI": 1408, "EDGT": 357}
    parts = {"SAA": "21.5", "CAAT": "19.5", "CASH": "13.6", "CAAR": "10.1", "CNMA": "9.0", "CIAR": "6.8",
             "ALLIANCE": "4.1", "TRUST": "3.9", "SALAMA": "3.2", "GIG": "2.8", "GAM": "2.0", "AXA": "1.3",
             "CAGEX": "1.3", "SGCI": "0.9", "EDGT": "0.2"}
    motif = check(_sec(prod, parts))
    assert motif is not None and "CIAR : 13540 M DA" in motif


def _ref() -> dict:
    # DEMO-TEST
    return {"source": "CNA", "unite": "M DA", "methode": "m", "verifie_le": "2026-01-01", "ecartes": [
        {"annee": 2024, "url": "https://cna.dz/x.pdf", "section": "dommages", "motif": "m"}],
        "exercices": {"2022": {"url": "https://cna.dz/x.pdf", "dommages": {"page": 24, "page_parts": 25, "societes": [
            {"cle": "SAA", "nom": "SAA", "production_mda": 500, "part_publiee": "50.0"},
            {"cle": "CAAT", "nom": "CAAT", "production_mda": 300, "part_publiee": "30.0"},
            {"cle": "CASH", "nom": "CASH", "production_mda": 150, "part_publiee": "15.0"},
            {"cle": "CAAR", "nom": "CAAR", "production_mda": 50, "part_publiee": "5.0"}]}}}}


def test_public_hhi_cr3() -> None:
    out = public(_ref())
    assert out is not None
    d = out["annees"][0]["dommages"]
    assert d["total_mda"] == 1000 and d["nb"] == 4
    assert d["hhi"] == 2500 + 900 + 225 + 25
    assert d["cr3"] == 95.0
    assert d["societes"][0] == {"nom": "SAA", "production_mda": 500, "part": 50.0, "part_publiee": 50.0}
    assert out["ecartes"][0]["section"] == "dommages"
    assert public(None) is None


def test_load_controle(tmp_path) -> None:
    p = tmp_path / "ref.json"
    assert load(p) is None
    p.write_text(json.dumps(_ref()), "utf-8")
    assert load(p) is not None
    bad = _ref()
    bad["exercices"]["2022"]["dommages"]["societes"][0]["part_publiee"] = "40.0"
    p.write_text(json.dumps(bad), "utf-8")
    with pytest.raises(ValueError, match="incohérentes"):
        load(p)
    autre = _ref()
    autre["exercices"]["2022"]["url"] = "https://exemple.org/x.pdf"
    p.write_text(json.dumps(autre), "utf-8")
    with pytest.raises(ValueError, match="source CNA"):
        load(p)


def test_a_relire_edition_nouvelle_ou_changee() -> None:
    from oat.algerie_societes import a_relire
    ref = _ref()  # DEMO-TEST : 2022 lu, 2024 écarté
    assert a_relire({2022: "https://cna.dz/x.pdf", 2024: "https://cna.dz/x.pdf"}, ref) is False
    assert a_relire({2022: "https://cna.dz/x.pdf", 2025: "https://cna.dz/y.pdf"}, ref) is True
    assert a_relire({2022: "https://cna.dz/autre.pdf"}, ref) is True
    assert a_relire({}, ref) is False
    assert a_relire({2022: "u"}, None) is True
