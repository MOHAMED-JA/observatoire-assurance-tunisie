"""Contrôles de cohérence comptable (DEMO-TEST : montants fictifs)."""

from decimal import Decimal as D

from oat.coherence import CONTROLES, controler


def test_exercice_coherent():
    prev = {"TA": D(1000), "PT": D(600), "CP": D(200), "RN": D(20)}
    v = {"TA": D(1100), "PT": D(650), "PLAC": D(800), "AI": D(5), "CP": D(210), "RN": D(25), "CA": D(400),
         "PA": D(390)}
    c = controler(v, prev)
    assert set(c) == {x.code for x in CONTROLES}
    assert all(x["statut"] == "ok" for x in c.values())
    assert c["primes"]["mesure"] == "-0.0250"
    assert c["bilan"]["postes"] == ["PT", "PLAC", "AI", "CP+RN"]


def test_variations_signalees_sans_rien_corriger():
    prev = {"TA": D(1000), "PT": D(600), "CP": D(200), "RN": D(20)}
    v = {"TA": D(2500), "PT": D(250), "CP": D(400), "PLAC": D(2600)}
    c = controler(v, prev)
    assert c["bilan"]["statut"] == "a_verifier" and c["bilan"]["depassement"] == ["PLAC"]
    assert c["continuite_bilan"] == {"statut": "a_verifier", "mesure": "1.5000"}
    assert c["continuite_pt"]["statut"] == "a_verifier"
    assert c["continuite_cp"] == {"statut": "a_verifier", "mesure": "0.9000"}
    assert v["PLAC"] == D(2600)


def test_postes_manquants_aucun_controle():
    assert controler({"RN": D(5)}, None) == {}
    assert "continuite_cp" not in controler({"CP": D(10)}, {"CP": D(10)})   # résultat de N-1 absent
