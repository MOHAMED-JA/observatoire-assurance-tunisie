"""Assurance vie lue dans le rapport annuel de la FTUSA (DEMO-TEST : textes et montants de test)."""

from __future__ import annotations

from oat import config
from oat.vie_ftusa import CHAMPS, build, lire

P1 = """VIII. L’ASSURANCE VIE
En 2030, le montant des primes émises de la branche assurance vie s’élève à 1 210,000 MD contre 1 100.000 MD
en 2029 et 1 000,000 MD en 2028 soit une augmentation."""
P2 = """• Sinistres payés net de
recours  300,000  330,000  10,00  363,000  10,00
• Variat° Provision
pour sinistres à payer 200,000  220,000  10,00  242,000  10,00
• Provision mathématique  4000,000  4 400,000  10,00 4 840,000  10,00
Les frais de gestion (les frais d’acquisition et les autres charges de gestion nettes) de la branche vie s’élèvent à
150,000 MD en 2030 contre 140,000 MD en 2029 et 130,000 MD en 2028 soit une hausse."""
P3 = """Le solde financier dégage un résultat de 300,000 MD en 2030 contre 280,000 MD en 2029 et 260,000 MD en 2028.
Le résultat technique est excédentaire de 190,000 MD en 2030 contre 170,000 MD en 2029 et 160,000 MD en 2028.
SOLDE DE SOUSCRIPTION  50 000 000
SOLDE DE GESTION  -150 000 000
SOLDE FINANCIER  300 000 000
SOLDE DE RÉASSURANCE (résultat des cessions)  -10 000 000
RÉSULTAT TECHNIQUE  190 000 000"""


def test_trois_exercices() -> None:
    ed = lire(["", P1, P2, P3], 2030)
    v = {k: x[0] for k, x in ed.valeurs.items()}
    assert ed.problemes == []
    assert set(v) == {(c, y) for c in CHAMPS for y in (2028, 2029, 2030)}
    assert [v["primes_emises", y] for y in (2028, 2029, 2030)] == [1000, 1100, 1210]
    assert [v["provision_mathematique", y] for y in (2028, 2029, 2030)] == [4000, 4400, 4840]
    assert v["variation_provision", 2029] == 220 and v["resultat_technique", 2028] == 160
    assert ed.valeurs["frais_gestion", 2030][1] == 3


def test_compte_faux_signale() -> None:
    ed = lire([P1, P2, P3.replace("-10 000 000", "-20 000 000")], 2030)
    assert any("compte d'exploitation 2030" in m for m in ed.problemes)
    ed = lire([P1, P2, P3.replace("-150 000 000", "-149 000 000")], 2030)
    assert [m for m in ed.problemes] == ["frais de gestion 2030 : 150.0 dans le texte, 149.000 au compte (p. 3)"]


def test_evolution_contredite_ecartee() -> None:
    ed = lire([P1, P2.replace("4 400,000  10,00", "5 400,000  10,00")], 2030)
    assert not [k for k in ed.valeurs if k[0] == "provision_mathematique"] and ed.problemes


def test_coquille_d_annee() -> None:
    ed = lire([P1.replace("en 2029", "en 2028")], 2030)
    assert ed.valeurs["primes_emises", 2029][0] == 1100 and "exercices imprimés 2028" in ed.problemes[0]


def test_sans_chapitre() -> None:
    assert lire(["rien"], 2030).valeurs == {}


def test_rapports_archives() -> None:
    """Rapports réels archivés : série continue et complète, valeurs imprimées dans le rapport 2025."""
    ans = build(config.RAPPORTS_DIR)["annees"]
    assert [a["annee"] for a in ans][:23] == list(range(2003, 2026))
    for a in ans[:23]:
        assert all(a["valeurs"][c] is not None for c in CHAMPS), a["annee"]
    assert ans[22]["valeurs"] == {
        "primes_emises": 1336.459, "prestations_payees": 570.855, "variation_provision": 755.754,
        "provision_mathematique": 4932.617, "frais_gestion": 196.243, "solde_financier": 377.722,
        "resultat_technique": 169.932}
