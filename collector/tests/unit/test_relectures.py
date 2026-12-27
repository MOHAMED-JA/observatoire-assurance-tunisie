"""Relectures sur l'image du PDF et extraits d'une page du Journal officiel : appliqués au bon fichier seulement, et
jamais à moitié. Les textes ci-dessous sont fabriqués (DEMO-TEST), sauf ceux du fichier de référence."""

from __future__ import annotations

import json
from pathlib import Path

from oat import relectures

URL = "https://exemple.tn/tarif.pdf"
R = {URL: {"url": URL, "sha256": "abc", "relu_le": "2026-12-26",
           "remplacements": [{"avant": "2 chevaux 49", "apres": "2 chevaux : 94"},
                             {"avant": "roues 92", "apres": "roues : 42"}]}}


def blocs() -> list[dict[str, str]]:
    return [{"t": "p", "x": "Tarif 2 chevaux 49 DT"}, {"t": "p", "x": "Avec roues 92"}]


def test_corrige_le_fichier_relu() -> None:
    avant = blocs()
    relu = relectures.appliquer(avant, URL, "abc", R)
    assert [b["x"] for b in relu.blocs] == ["Tarif 2 chevaux : 94 DT", "Avec roues : 42"]
    assert relu.date == "2026-12-26" and not relu.integral
    assert avant == blocs()  # les blocs d'origine ne sont pas modifiés


def test_pdf_change_ou_autre_adresse() -> None:
    assert relectures.appliquer(blocs(), URL, "autre", R) == (blocs(), None, False)
    assert relectures.appliquer(blocs(), "https://exemple.tn/x.pdf", "abc", R) == (blocs(), None, False)


def test_passage_absent_ou_repete_rien_n_est_applique() -> None:
    sans = [{"t": "p", "x": "Tarif 2 chevaux 49 DT"}]
    assert relectures.appliquer(sans, URL, "abc", R) == (sans, None, False)
    double = [*blocs(), {"t": "p", "x": "Avec roues 92"}]
    assert relectures.appliquer(double, URL, "abc", R) == (double, None, False)


def test_document_relu_en_entier(tmp_path: Path) -> None:
    lus = [{"t": "p", "x": "Texte relu sur l'image."}]
    (tmp_path / "arrete.json").write_text(json.dumps({"blocs": lus}), encoding="utf-8")
    r = {URL: {"url": URL, "sha256": "abc", "relu_le": "2026-12-26", "texte": "arrete"}}
    # même si la machine n'a rien pu lire du document
    assert relectures.appliquer([], URL, "abc", r, tmp_path) == (lus, "2026-12-26", True)
    assert relectures.appliquer(blocs(), URL, "autre", r, tmp_path) == (blocs(), None, False)


# Fin d'un arrêté, puis deux textes de la même page, puis des nominations : seul le deuxième texte est annoncé.
PAGE = [{"t": "p", "x": "Article 9 – Fin du texte précédent."},
        {"t": "p", "x": "Arrêté du ministre des finances du 5 mars 2098, fixant le barème (1)."},
        {"t": "p", "x": "Vu le code,\nArrête :"},
        {"t": "a", "num": "1", "x": "Le barème est fixé."},
        {"t": "a", "num": "2", "x": "Le présent arrêté est publié. NOMINATIONS Par décret du 6 mars 2098"},
        {"t": "p", "x": "Une personne est nommée."}]


def test_extrait_du_titre_au_texte_suivant() -> None:
    e = {URL: {"url": URL, "sha256": "abc", "passages": [
        {"titre": "Arrêté du ministre des finances du 5 mars 2098, fixant le barème (1).", "fin": "NOMINATIONS"}]}}
    page = [dict(b) for b in PAGE]
    out = relectures.extraire(page, URL, "abc", e)
    assert out == [{"t": "h", "n": 1, "x": "Arrêté du ministre des finances du 5 mars 2098, fixant le barème"},
                   {"t": "p", "x": "Vu le code,\nArrête :"},
                   {"t": "a", "num": "1", "x": "Le barème est fixé."},
                   {"t": "a", "num": "2", "x": "Le présent arrêté est publié."}]
    assert page == PAGE
    assert relectures.extraire(page, URL, "autre", e) is page  # le PDF a changé
    assert relectures.extraire(page, "https://exemple.tn/x.pdf", "abc", e) is page


def test_extrait_introuvable_rien_n_est_coupe() -> None:
    for passage in ({"titre": "Décret inconnu"}, {"titre": "du 5 mars 2098", "fin": "absent"},
                    {"titre": "NOMINATIONS", "fin": "Arrêté du ministre"},  # la fin avant le début
                    {"titre": "2098"}):  # répété
        e = {URL: {"url": URL, "sha256": "abc", "passages": [passage]}}
        assert relectures.extraire(PAGE, URL, "abc", e) is PAGE


def test_fichier_de_reference() -> None:
    fichier = json.loads(relectures.FICHIER.read_text(encoding="utf-8"))
    textes, extraits = fichier["textes"], fichier["extraits"]
    assert len({t["url"] for t in textes}) == len(textes) >= 10
    assert len({e["url"] for e in extraits}) == len(extraits) >= 10
    for t in textes:
        assert len(t["sha256"]) == 64 and t["motif"] and t["relu_le"]
        assert bool(t.get("remplacements")) != bool(t.get("texte")), t["url"]  # l'un ou l'autre
        if t.get("texte"):
            lus = relectures.texte_relu(t["texte"])
            assert len(lus) > 3 and all(b["x"].strip() and b["t"] in "pah" for b in lus), t["texte"]
    for e in extraits:
        assert len(e["sha256"]) == 64 and e["motif"] and all(p["titre"] for p in e["passages"])
    # chaque document relu en entier sert, et un seul fichier le porte
    assert sorted(t["texte"] for t in textes if t.get("texte")) == sorted(
        f.stem for f in relectures.TEXTES.glob("*.json"))
    tarif = next(t for t in textes if "Tarif_RC_Auto" in t["url"])["remplacements"]
    # usage affaires (personnel) : montants de la circulaire n° 1/2017, identiques dans la version arabe signée
    assert "2 chevaux : 94\nDe 3 à 4 chevaux : 110\n5 à 6 chevaux : 140" in tarif[0]["apres"]
    malus = next(t for t in textes if "Bonus-Malus" in t["url"])["remplacements"]
    assert "القسم 11: 350 %" in malus[1]["apres"] and "القسم 1: 70 %" in malus[1]["apres"]
