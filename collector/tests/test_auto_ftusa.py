"""Branche automobile lue dans le rapport annuel de la FTUSA (DEMO-TEST : textes et montants de test)."""

from __future__ import annotations

import json
from pathlib import Path

from oat import config
from oat.auto_ftusa import CHAMPS, assembler, build, lire

P1 = """I. L’ASSURANCE AUTOMOBILE
N. d’Accidents  1 000  1,00  1 100  10,00  990  - 10,00
N. de Tués  100  1,00  110  10.00  121  10.00
N. de Blessés  2 000  1,00  2200  10,00  2 420  10,00"""
P2 = """Parc des véhicules  1 000 000  1 100,000  1 210 000  10,00
Primes émises (en dinars)  400 000 000 440 000 000  484 000 000  10,00"""
P3 = """• Sinistres payés net de recours  200,000  1,00  220,000  10,00  242,000 10,00
• Dotation à la provision pour sinistres à payer  50,000  1,00  60,000  20,00  58,000  -3,33
• Charges sinistres  250,000  1,00  280,000  12,00  300,000  7,14
• Primes acquises  400,000  1,00  440,000  10,00  1 484,000  237,27
• Rapport sinistres aux primes Acquises en %  62,50  1,00  63,64  1,14  20,22  -43,42"""
P4 = """Les frais de gestion (frais d’acquisitions et les autres charges de gestion nettes) de la branche
automobile s’élèvent à 90,500 MD en 2030 contre 80,000 MD en 2029 et 70,000 MD en 2028 soit une hausse.
Ainsi, le résultat technique dégage un excèdent de 15,000 MD en 2030 contre un déﬁcit de 5,000 MD en 2029 et
un excédent de 1,000 MD en 2028."""


def test_lecture_des_trois_exercices() -> None:
    ed = lire(["", P1, P2, P3, P4], 2030)
    v = {k: x[0] for k, x in ed.valeurs.items()}
    assert ed.problemes == []
    assert (v["accidents", 2028], v["blesses", 2029], v["tues", 2030]) == (1000, 2200, 121)
    assert v["parc", 2029] == 1_100_000                    # « 1 100,000 » : virgule des milliers
    assert v["primes_emises", 2028] == 400 and v["primes_emises", 2029] == 440   # montants collés par une espace simple
    assert v["primes_acquises", 2030] == 1484 and v["charges_sinistres", 2030] == 300
    assert v["frais_gestion", 2030] == 90.5
    assert (v["resultat_technique", 2030], v["resultat_technique", 2029], v["resultat_technique", 2028]) == (15, -5, 1)
    assert ed.valeurs["accidents", 2030][1] == 2 and ed.valeurs["frais_gestion", 2030][1] == 5   # pages du PDF


def test_deficit_non_repete() -> None:
    p = "le résultat technique net dégage un déficit de 4,000 MD en 2030 contre 5,000 MD en 2029 et 6,000 MD en 2028."
    v = lire([P1, p], 2030).valeurs
    assert [v["resultat_technique", y][0] for y in (2028, 2029, 2030)] == [-6, -5, -4]


def test_somme_fausse_ecartee() -> None:
    ed = lire([P1, P3.replace("300,000  7,14", "310,000  10,71")], 2030)
    assert ("charges_sinistres", 2030) not in ed.valeurs
    assert ("charges_sinistres", 2029) in ed.valeurs
    assert any("charges de sinistres 2030" in m for m in ed.problemes)


def test_evolutions_contredites_ecartees() -> None:
    ed = lire([P1.replace("1 100  10,00  990", "1 700  10,00  990")], 2030)
    assert not [k for k in ed.valeurs if k[0] == "accidents"] and ed.problemes


def test_edition_recente_et_revision() -> None:
    a, b = lire([P1, P3], 2030), lire([P1, P3.replace("220,000  10,00  242,000 10,00", "242,000  21,00  266,200  10,00")
                                       .replace("200,000  1,00", "200,000  1,00")], 2031)
    lignes = {r["annee"]: r for r in assembler([b, a])}
    assert lignes[2030]["valeurs"]["sinistres_payes"] == 242.0
    assert lignes[2030]["sources"]["sinistres_payes"] == {"rapport": 2031, "page": 2}
    assert lignes[2029]["revisions"][0]["champ"] == "accidents"
    assert lignes[2028]["valeurs"]["parc"] is None


def test_build_sans_chapitre(tmp_path: Path) -> None:
    (tmp_path / "ftusa-2030.json").write_text(json.dumps({"annee": 2030, "url": "u", "pages": ["rien"]}))
    assert build(tmp_path)["annees"] == []


def test_rapports_archives() -> None:
    """Rapports réels archivés : série continue et identités comptables respectées."""
    ans = build(config.RAPPORTS_DIR)["annees"]
    assert [a["annee"] for a in ans][:23] == list(range(2003, 2026))
    for a in ans[:23]:
        v = a["valeurs"]
        assert all(v[c] is not None for c in CHAMPS), a["annee"]
        assert abs(v["sinistres_payes"] + v["variation_provision"] - v["charges_sinistres"]) < 0.05
        assert v["tues"] < v["accidents"] < v["blesses"] < v["parc"]
    assert ans[22]["valeurs"]["resultat_technique"] == 257.327
