"""Lecture des effectifs dans le tableau « Principaux indicateurs par compagnie » du rapport annuel du CGA."""

from __future__ import annotations

import json
from pathlib import Path

from oat.effectifs import effectifs_cga, lire

# DEMO-TEST : tableau fictif au format du rapport CGA (valeurs inventées pour le test)
TETE = """ANNEXE 3
PRINCIPAUX INDICATEURS DU SECTEUR D’ASSURANCE PAR COMPAGNIE
PRIMES  INDEMNISATIONS  CAPITAL  NOMBRE
COMPAGNIES
NETTES  PAYEES  SOCIAL  D'EMPLOYES
"""


def test_effectifs_et_total_controle() -> None:
    texte = TETE + """STAR  431,210  302,832  23,077  560
ATTIJARI ASSURANCE 142,364  87,427  10,000  44
(4)  39,016  0,743  30,000  17
UIB ASSURANCES
ATTAKAFULIA  69,121  18,414  20,000  80
ASSURANCES UIB (3)  -  -  -  -
TOTAL  1 000,000  409,416  83,077  701
"""
    lec = lire(["sommaire", texte], 2024)
    assert lec.problemes == []
    assert lec.page == 2 and lec.total == 701
    assert lec.effectifs == {"STAR": 560, "ATTIJARI": 44, "UIB": 17, "AT TAKAFULIA": 80}


def test_colonne_des_agents_apres_les_employes() -> None:
    texte = TETE.replace("NOMBRE\n", "NOMBRE  NOMBRE\n").replace("D'EMPLOYES\n", "D'EMPLOYES  DES AGENTS\n") + \
        """STAR  386,271  296,833  23,077  552  168
GAT VIE  53,898  25,066  7,000  19  -
TOTAL  440,169  321,899  30,077  571  168
"""
    lec = lire([texte], 2022)
    assert lec.effectifs == {"STAR": 552, "GAT VIE": 19} and lec.total == 571


def test_somme_differente_du_total_exercice_ecarte(tmp_path: Path) -> None:
    texte = TETE + "STAR  1,0  2,0  3,0  500\nTOTAL  1,0  2,0  3,0  900\n"
    (tmp_path / "cga-2019.json").write_text(json.dumps({"annee": 2019, "url": "https://x/r.pdf", "pages": [texte]}))
    (tmp_path / "cga-2010.json").write_text(json.dumps({"annee": 2010, "url": "", "pages": ["rien"]}))
    out = effectifs_cga(tmp_path)
    assert out[2019].effectifs == {} and "écarté" in out[2019].problemes[0]
    assert out[2019].url == "https://x/r.pdf"
    assert "introuvable" in out[2010].problemes[0]


def test_societe_aux_indicateurs_provisoires() -> None:
    """Rapport 2025 : cases vides pour une société ; son effectif n'est retenu que si le total publié est atteint."""
    lignes = "STAR  431,210  302,832  23,077  560\nCTAMA (*)  234,040  31,400  293\n"
    lec = lire([TETE + lignes + "TOTAL  665,250  302,832  54,477  853\n"], 2025)
    assert lec.problemes == [] and lec.effectifs == {"STAR": 560, "CTAMA": 293}
    ecart = lire([TETE + lignes + "TOTAL  665,250  302,832  54,477  900\n"], 2025)
    assert ecart.effectifs == {} and ecart.problemes
