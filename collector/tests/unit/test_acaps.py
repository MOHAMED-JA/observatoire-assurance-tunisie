"""Lecture des publications de l'ACAPS (DEMO-TEST : pages construites sur le modèle des PDF réels, montants fictifs)."""

from decimal import Decimal

import pytest

from oat import acaps

BRANCHES_PAGE = """STRUCTURE DU MARCHÉ DES ASSURANCES – Évolution par branches 2021-2023
En millions de dirhams
 Branches                         2021      2022      2023
 Épargne-Dirhams                   100       110       120
 Automobile                         50        55        60
 Accidents corporels maladie
 maternité                          20        22        24
 Décès                              10        11        12
 Épargne-UC                          5         6         7
 Événements catastrophiques                              3
 Acceptations vie
 TOTAL                             185       204       226
STRUCTURE DU MARCHÉ – suite
"""


def test_branches_somme_et_lignes_courtes():
    b = acaps.parse_branches(["couverture", BRANCHES_PAGE])
    assert b.page == 2 and b.annees == [2021, 2022, 2023]
    assert b.valeurs["accidents_corporels"] == {2021: 20, 2022: 22, 2023: 24}
    assert b.valeurs["evenements_catastrophiques"] == {2023: 3}   # branche apparue en 2023 : dernières colonnes
    assert b.valeurs["acceptations_vie"] == {}
    assert b.controle == {2021: True, 2022: True, 2023: True}
    assert b.total[2023] == 226


def test_branches_controle_qui_echoue_est_note_pas_corrige():
    b = acaps.parse_branches([BRANCHES_PAGE.replace("TOTAL                             185",
                                                    "TOTAL                             285")])
    assert b.controle[2021] is False and b.total[2021] == 285


def test_branche_inconnue_refusee():
    with pytest.raises(acaps.StructureChanged):
        acaps.parse_branches([BRANCHES_PAGE.replace("Automobile", "Spatial   ")])


def test_penetration_ligne_des_taux_sous_les_annees():
    page = ("07   TAUX DE PÉNÉTRATION\n\n     2021   2022   2023       2024        2025\n\n\n\n"
            "     4,1%   3,9%   3,17%      3,5%         3,7%\n")
    assert acaps.parse_penetration(["x", page]) == (2, {2021: Decimal("4.1"), 2022: Decimal("3.9"),
                                                        2023: Decimal("3.17"), 2024: Decimal("3.5"),
                                                        2025: Decimal("3.7")})


def test_micro_assurance_phrase_coupee_par_un_intertitre():
    page = ("Micro-assurance\n En 2025, le nombre de contrats de\n micro-assurance atteint 2,8 millions,   DEPUIS "
            "L’OCTROI DES AGRÉMENTS\n contre 2,3 millions en 2024, soit une progression")
    assert acaps.parse_micro([page]) == (1, {2025: Decimal("2.8"), 2024: Decimal("2.3")})


def _w(x: float, y: float, text: str, width: float = 14) -> acaps.Word:
    return (x, y, x + width, y + 7, text)


def test_graphique_etiquettes_par_exercice():
    words = [_w(50 + 40 * i, 500, str(2021 + i)) for i in range(3)]
    words += [_w(52, 420, "885"), _w(84, 400, "1", 4), _w(90, 400, "057"), _w(124, 380, "1", 4), _w(130, 380, "715"),
              # axe vertical, encadré et phrase : écartés
              _w(5, 420, "1", 4), _w(11, 420, "000"), _w(180, 380, "1", 4), _w(186, 380, "715"), _w(202, 380, "DH"),
              _w(50, 100, "en"), _w(70, 100, "2021")]
    assert acaps.chart_by_year(words, 2021, 2023) == {2021: [(420, 885)], 2022: [(400, 1057)],
                                                       2023: [(380, 1715)]}


def test_graphique_axe_incomplet():
    with pytest.raises(acaps.StructureChanged):
        acaps.chart_by_year([_w(50, 500, "2021"), _w(130, 500, "2023")], 2021, 2023)


SOCIETES_PAGE = """Tableau 2 : Indicateurs clés des entreprises d'assurances
                              Primes      Résultat
 ALPHA ASSURANCE              1 200,5        10,0
 MUTUELLE CENTRALE
                                800,0        -2,5
 BETA
 GAMMA ASSISTANCE                99,5         1,0
 TOTAL ASSUREURS              2 100,0         8,5
"""


def test_societes_noms_sur_deux_lignes_et_total():
    s = acaps.parse_societes(["sommaire", SOCIETES_PAGE], 2024)
    assert s.page == 2 and s.total == Decimal("2100.0") and s.controle
    assert [n for n, _ in s.lignes] == ["ALPHA ASSURANCE", "MUTUELLE CENTRALE BETA", "GAMMA ASSISTANCE"]


def test_concentration():
    lignes = [("A", Decimal(50)), ("B", Decimal(30)), ("C", Decimal(15)), ("D", Decimal(5))]
    hhi, cr3, n = acaps.concentration(lignes, Decimal(100))
    assert (hhi, cr3, n) == (Decimal(3650), Decimal("95.00"), 4)


def test_decouverte_des_documents():
    html = ('<a href="/sites/default/files/2026-11/ACAPS_Situation_secteur_assurances_2015-2025.pdf">x</a>'
            '<a href="https://www.acaps.ma/sites/default/files/2026-02/ACAPS_Rapport%20Secteur%20assurance%202024.pdf">')
    assert acaps.discover(html) == [
        ("decennal", "https://www.acaps.ma/sites/default/files/2026-11/ACAPS_Situation_secteur_assurances_2015-2025.pdf",
         2025),
        ("secteur", "https://www.acaps.ma/sites/default/files/2026-02/ACAPS_Rapport%20Secteur%20assurance%202024.pdf",
         2024)]
