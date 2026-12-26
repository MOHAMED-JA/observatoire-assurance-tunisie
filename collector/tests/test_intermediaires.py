"""Effectifs d'intermédiaires et d'experts lus dans le rapport annuel du CGA (DEMO-TEST : textes de test)."""

from __future__ import annotations

import json
from pathlib import Path

from oat.intermediaires import build, lire

CHAPITRE = ("II - Les intermédiaires en assurance : Le marché est également émaillé par un réseau dense "
            "d’intermédiaires en assurance (130 en 2030), opérant pour la quasi-totalité en agents mandataires des "
            "compagnies (100), et ce à côté de 20 bureaux de courtage ainsi que 10 producteurs d’assurance vie. "
            "III - Les experts : Près de 90 experts et 9 commissaires d’avaries sont inscrits.")
ANNEXE = "1- AGENTS D'ASSURANCE : 100\n2- COURTIERS EN ASSURANCE : 20\n3- PRODUCTEURS D'ASSURANCE VIE : 10"


def test_chapitre_et_annexe_concordants() -> None:
    lec = lire(["", CHAPITRE, ANNEXE], 2030)
    assert lec.total == 130 and lec.problemes == []
    assert lec.valeurs == {"agents": 100, "courtiers": 20, "producteurs_vie": 10,
                           "experts": 90, "commissaires_avaries": 9}
    assert lec.pages["total"] == 2 and lec.pages["agents"] == 2


def test_annexe_seule() -> None:
    lec = lire([ANNEXE], 2030)
    assert lec.total is None and lec.valeurs["courtiers"] == 20 and lec.pages["courtiers"] == 1


def test_desaccord_ecarte_la_valeur() -> None:
    lec = lire([CHAPITRE, ANNEXE.replace("COURTIERS EN ASSURANCE : 20", "COURTIERS EN ASSURANCE : 21")], 2030)
    assert "courtiers" not in lec.valeurs and lec.problemes
    assert lec.total == 130  # total imprimé, non contredit : gardé


def test_total_incoherent_ecarte() -> None:
    lec = lire([CHAPITRE.replace("(130 en 2030)", "(131 en 2030)")], 2030)
    assert lec.total is None and any("total" in p for p in lec.problemes)


def test_autre_exercice_ignore() -> None:
    assert lire([CHAPITRE], 2029).total is None


def test_build_depuis_fichiers(tmp_path: Path) -> None:
    (tmp_path / "cga-2030.json").write_text(json.dumps({"annee": 2030, "url": "https://exemple.test/r.pdf",
                                                        "pages": [CHAPITRE]}), encoding="utf-8")
    out = build(tmp_path)
    assert out["annees"][0]["annee"] == 2030 and out["annees"][0]["url"] == "https://exemple.test/r.pdf"


def test_experts_et_commissaires_en_puces_sur_deux_pages() -> None:
    """Présentation du rapport 2025 : une puce par métier, la seconde en tête de la page suivante."""
    debut = CHAPITRE.split("III - ")[0]
    lec = lire([debut + "Ainsi on distingue :\n- 90 experts en assurance de qualifications diverses",
                "- 9 commissaires d’avaries pour pratiquer l’évaluation\n- et 30 experts « actuaires »."], 2030)
    assert lec.valeurs["experts"] == 90 and lec.valeurs["commissaires_avaries"] == 9
    assert lec.pages["experts"] == 1 and lec.pages["commissaires_avaries"] == 2
