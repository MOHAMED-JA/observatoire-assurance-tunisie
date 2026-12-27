"""PIB nominal du Maroc (HCP) : lecture du tableau (mise en page de la note 2025, p. 7) et bloc public."""

import json
from decimal import Decimal

import pytest

from oat.pib_hcp import load, parse_pib, public
from oat.pib_ins import merge
from oat.sources import StructureChanged

PAGE = """          Quelques éléments du tableau des comptes économiques intégrés (En millions de DH)

                            Opérations                    2023                   2024*          2025**
 Valeur ajoutée aux prix de base                       1 340 158             1 440 407       1 517 747
 Produit intérieur brut                                1 485 635             1 614 569      1 720 201
"""


def test_lit_le_tableau_et_les_statuts():
    rows = parse_pib(["Le PIB s'est établi à 1 720,2 milliards", PAGE])
    assert [(p.annee, p.valeur_md, p.statut, p.page) for p in rows] == [
        (2023, Decimal(1485635), "definitif", 2), (2024, Decimal(1614569), "semi-definitif", 2),
        (2025, Decimal(1720201), "provisoire", 2)]
    with pytest.raises(StructureChanged):
        parse_pib(["rien"])
    with pytest.raises(StructureChanged):  # valeur manquante
        parse_pib([PAGE.replace("1 720 201", "")])


def test_bloc_public(tmp_path):
    valeurs = {str(y): v for y, v in merge([("note", "https://www.hcp.ma/attachment/1/", parse_pib([PAGE]))]).items()}
    ref = {"source": "HCP", "unite": "MDH", "methode": "", "verifie_le": "", "valeurs": valeurs}
    p = tmp_path / "pib.json"
    p.write_text(json.dumps(ref), "utf-8")
    out = public(load(p))
    assert out is not None and out["annees"][-1] == {
        "annee": 2025, "valeur_mdh": 1720201, "statut": "provisoire",
        "url": "https://www.hcp.ma/attachment/1/", "page": 1}
    assert public(None) is None and load(tmp_path / "absent.json") is None
    ref["valeurs"]["2025"]["valeur_md"] = "12"
    p.write_text(json.dumps(ref), "utf-8")
    with pytest.raises(ValueError):
        load(p)
