"""PIB nominal de l'Algérie (ONS) : lecture des deux tableaux, fusion des publications, pénétration dans le bloc
algerie. Les textes reprennent la mise en page des publications de l'ONS (comptes base 2001 p. 12, 2021-2024 p. 18)."""

import json
from decimal import Decimal

import pytest

from oat import algerie_cna, pib_ons
from oat.pib_ons import EDITIONS, load, load_complet, merge, parse_pib
from oat.sources import StructureChanged

BASE_2001 = """                   Evolution du PIB (en valeurs courantes) suivant les deux bases de 2001 à 2022
                                                                                                   En milliards de DA
Agrégats                         2012       2013      2014       2015           2016        2017             2018
PIB base 1989                 16 209,6   16 647,9 17 228,6 16 712,7        17 514,6 18 876,2 20 393,5
PIB base 2001                 17 611,8   18 231,0 19 253,8 18 879,0        19 783,3 21 071,7 22 683,8
Variation relative(%)              8,7        9,5      11,8         13             13           11,6          11,2
"""
EMPLOIS = """                                     Produit Intérieur Brut et ses emplois
                                                         2021               2022           2023             2024
Produit Intérieur Brut                          25 153 206         32 031 460        33 678 708         36 103 525
"""


def test_lit_les_deux_tableaux_avec_leur_unite():
    _, _, t1, r1, u1 = EDITIONS[0]
    rows = parse_pib(["sommaire", BASE_2001], t1, r1, u1)
    assert [(p.annee, p.valeur_md, p.page) for p in rows][2] == (2014, Decimal("19253800.0"), 2)
    _, _, t2, r2, u2 = EDITIONS[1]
    rows2 = parse_pib([EMPLOIS], t2, r2, u2)
    assert [(p.annee, p.valeur_md) for p in rows2] == [(2021, 25153206), (2022, 32031460), (2023, 33678708),
                                                        (2024, 36103525)]
    with pytest.raises(StructureChanged):
        parse_pib(["rien"], t2, r2, u2)
    with pytest.raises(StructureChanged):  # valeur manquante
        parse_pib([EMPLOIS.replace("36 103 525", "")], t2, r2, u2)


def test_publication_recente_et_penetration(tmp_path):
    a = parse_pib([BASE_2001], *EDITIONS[0][2:])
    b = parse_pib([EMPLOIS], *EDITIONS[1][2:])
    m = merge([("ancienne", EDITIONS[0][1], a), ("récente", EDITIONS[1][1], b)])
    assert m[2014]["valeur_md"] == "19253800" and m[2021]["edition"] == "récente"
    ref = {"source": "ONS", "unite": "MDA", "methode": "", "verifie_le": "",
           "valeurs": {str(k): v for k, v in m.items()}}
    p = tmp_path / "pib.json"
    p.write_text(json.dumps(ref), "utf-8")
    pib = load(p)
    cna = {"source": "CNA", "unite": "DA", "methode": "", "verifie_le": "", "valeurs": {"2024": {
        "valeurs_da": {"dommages": "152212249053", "personnes": "21250915577", "takaful": "785268926",
                       "marche_direct": "174248433557", "acceptations": "10023726315", "re_takaful": "0",
                       "total": "184272159871"},
        "note": 2025, "statut": "révisé par la note suivante", "url": "https://cna.dz/x.pdf", "page": 6}}}
    out = algerie_cna.public(cna, pib)
    assert out is not None
    row = out["annees"][0]
    assert row["penetration"] == 0.51 and row["pib_md"] == 36103525
    assert row["pib_source"]["page"] == 1
    assert "penetration" not in algerie_cna.public(cna)["annees"][0]  # type: ignore[index]
    ref["valeurs"]["2024"]["valeur_md"] = "12"
    p.write_text(json.dumps(ref), "utf-8")
    with pytest.raises(ValueError):
        load(p)
    assert load(tmp_path / "absent.json") is None


def test_fmi_complete_les_exercices_absents_de_l_ons(tmp_path):
    def ecrire(nom, contenu):
        p = tmp_path / nom
        p.write_text(json.dumps(contenu), "utf-8")
        return p
    ligne = {"edition": "e", "url": "https://www.ons.dz/a.pdf", "page": 18}
    ons = {"valeurs": {"2024": {**ligne, "valeur_md": "36103525"}}}
    fmi = {"recoupement_ons": {"2024": "36104000"},
           "valeurs": {"2025": {"valeur_md": "37389000", "edition": "f", "url": "https://www.imf.org/x"}}}
    f = ecrire("fmi.json", fmi)
    v = load_complet(ecrire("ons.json", ons), f)["valeurs"]
    assert v["2025"]["organisme"] == "FMI" and "organisme" not in v["2024"]
    # l'ONS publie 2025 : son chiffre l'emporte
    ons["valeurs"]["2025"] = {**ligne, "valeur_md": "37500000"}
    assert load_complet(ecrire("ons.json", ons), f)["valeurs"]["2025"]["valeur_md"] == "37500000"
    # série de l'ONS révisée : le FMI n'est plus retenu
    ons = {"valeurs": {"2024": {**ligne, "valeur_md": "36900000"}}}
    assert "2025" not in load_complet(ecrire("ons.json", ons), f)["valeurs"]


def test_client_ons_avec_certificat_intermediaire():
    c = pib_ons.client()
    assert c.extra_ca and "BEGIN CERTIFICATE" in c.extra_ca
    assert c._ssl_context() is not None
