"""Relectures vérifiées à l'œil : appliquées au bon fichier seulement, et jamais à moitié."""

from __future__ import annotations

import json

from oat import relectures

URL = "https://exemple.tn/tarif.pdf"
R = {URL: {"url": URL, "sha256": "abc", "relu_le": "2026-12-26",
           "remplacements": [{"avant": "2 chevaux 49", "apres": "2 chevaux : 94"},
                             {"avant": "roues 92", "apres": "roues : 42"}]}}


def blocs() -> list[dict[str, str]]:
    return [{"t": "p", "x": "Tarif 2 chevaux 49 DT"}, {"t": "p", "x": "Avec roues 92"}]


def test_corrige_le_fichier_relu() -> None:
    avant = blocs()
    out, date = relectures.appliquer(avant, URL, "abc", R)
    assert [b["x"] for b in out] == ["Tarif 2 chevaux : 94 DT", "Avec roues : 42"]
    assert date == "2026-12-26"
    assert avant == blocs()  # les blocs d'origine ne sont pas modifiés


def test_pdf_change_ou_autre_adresse() -> None:
    assert relectures.appliquer(blocs(), URL, "autre", R) == (blocs(), None)
    assert relectures.appliquer(blocs(), "https://exemple.tn/x.pdf", "abc", R) == (blocs(), None)


def test_passage_absent_ou_repete_rien_n_est_applique() -> None:
    sans = [{"t": "p", "x": "Tarif 2 chevaux 49 DT"}]
    assert relectures.appliquer(sans, URL, "abc", R) == (sans, None)
    double = [*blocs(), {"t": "p", "x": "Avec roues 92"}]
    assert relectures.appliquer(double, URL, "abc", R) == (double, None)


def test_fichier_de_reference() -> None:
    textes = json.loads(relectures.FICHIER.read_text(encoding="utf-8"))["textes"]
    assert len({t["url"] for t in textes}) == len(textes) >= 2
    for t in textes:
        assert len(t["sha256"]) == 64 and t["motif"] and t["remplacements"]
    tarif = next(t for t in textes if "Tarif_RC_Auto" in t["url"])["remplacements"]
    # usage affaires (personnel) : montants de la circulaire n° 1/2017, identiques dans la version arabe signée
    assert "2 chevaux : 94\nDe 3 à 4 chevaux : 110\n5 à 6 chevaux : 140" in tarif[0]["apres"]
    malus = next(t for t in textes if "Bonus-Malus" in t["url"])["remplacements"]
    assert "القسم 11: 350 %" in malus[1]["apres"] and "القسم 1: 70 %" in malus[1]["apres"]
