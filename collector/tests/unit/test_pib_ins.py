"""PIB nominal de l'INS : lecture du tableau, fusion des éditions, pénétration recalculée.
Le texte reprend la mise en page de « Comptes nationaux 2020-2024 » (INS, édition 2025, page 24)."""

import json
from decimal import Decimal

import pytest

from oat.pib_ins import Pib, load, merge, parse_pib, penetration
from oat.sources import StructureChanged

SOMMAIRE = "Les emplois du PIB nominal (aux prix courants) ........................................ 24\n"
PAGE = """I.1 : Le produit intérieur brut

LES EMPLOIS DU PIB NOMINAL (aux prix courants)
                                                                                    En Millions de Dinars
                                      2020        2021          2022          2023*           2024**
Produit Intérieur Brut (p.m)      119 502,1   131 544,6    139 444,5      149 733,8         159 760,6
Formation Brute de Capital Fixe    18 133,4    19 404,7     21 214,1       22 109,6          23 851,3

LES EMPLOIS DU PIB NOMINAL (aux prix courants)
                                                                                    variation en %
                                      2020        2021          2022          2023*           2024**
Produit Intérieur Brut (p.m)           -2,8       10,1            6,0            7,4               6,7
"""


def test_lit_le_tableau_des_montants_et_le_statut():
    rows = parse_pib([SOMMAIRE, "", PAGE])
    assert [r.annee for r in rows] == [2020, 2021, 2022, 2023, 2024]
    assert rows[0] == Pib(2020, Decimal("119502.1"), "definitif", 3)
    assert rows[3].statut == "semi-definitif" and rows[4].statut == "provisoire"
    assert rows[4].valeur_md == Decimal("159760.6")


def test_tableau_absent_ou_incoherent():
    with pytest.raises(StructureChanged):
        parse_pib([SOMMAIRE])
    with pytest.raises(StructureChanged):
        parse_pib([PAGE.replace("159 760,6", "")])


def test_l_edition_la_plus_recente_l_emporte():
    ancienne = [Pib(2019, Decimal("122578.4"), "semi-definitif", 26), Pib(2018, Decimal("112985.5"), "definitif", 26)]
    recente = [Pib(2019, Decimal("122969.3"), "definitif", 24)]
    m = merge([("A", "https://ins.tn/a.pdf", ancienne), ("B", "https://ins.tn/b.pdf", recente)])
    assert list(m) == [2018, 2019]
    assert m[2019]["valeur_md"] == "122969.3" and m[2019]["edition"] == "B"
    assert m[2018]["edition"] == "A"


def test_penetration_primes_ftusa_sur_pib_ins(tmp_path):
    ref = {"valeurs": {"2024": {"valeur_md": "159760.6", "statut": "provisoire", "url": "https://ins.tn/b.pdf",
                                "page": 24, "edition": "B"}}}
    path = tmp_path / "pib.json"
    path.write_text(json.dumps(ref), "utf-8")
    loaded = load(path)
    primes = [{"annee": 2024, "valeur": "3819.632", "url": "https://ftusa/r.pdf", "page": 34},
              {"annee": 2025, "valeur": "4242.598", "url": "https://ftusa/r.pdf", "page": 34}]
    out = penetration(primes, loaded)
    assert len(out) == 1
    assert out[0]["valeur"] == "2.39" and out[0]["pib_statut"] == "provisoire"
    assert penetration(primes, None) == []
    assert load(tmp_path / "absent.json") is None
