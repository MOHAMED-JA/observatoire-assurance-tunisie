"""Marché algérien (CNA) : lecture du tableau 1 des notes de conjoncture T4, fusion des notes, contrôles.
Les textes reprennent la mise en page de pdftotext -layout des notes T4 2019 (page 5) et T4 2023 (page 4)."""

import json
from decimal import Decimal

import pytest

from oat.algerie_cna import load, merge, parse_note, public, t4_notes
from oat.sources import StructureChanged

# note T4 2019 : exercice courant en premier, deux montants du total collés par une seule espace
NOTE_2019 = """          PRODUCTION DU MARCHÉ DES ASSURANCES AU
          31/12/2019
                                       CHIFFRE D'AFFAIRES                    STRUCTURE DU MARCHÉ   ÉVOLUTION
            EN DA
                                   31/12//2019       31/12/2018      2019      2018    En %      En valeur
          Assurances de
                                 131 848 804 457   126 168 975 586   86,7%    88,0%    4,5%    5 679 828 872
           dommages
          Assurances de
                                  14 329 546 811    12 788 893 239   9,4%      8,9%    12,0%   1 540 653 572
            personnes
           Marché direct         146 178 351 269   138 957 868 825   96,1%    96,9%    5,2%    7 220 482 444
           Acceptations
                                  5 888 465 865     4 376 908 188    3,9%      3,1%    34,5%   1 511 557 678
          internationales
               Total             152 066 817 134 143 334 777 012     100%     100%     6,1%    8 732 040 122
"""

# note T4 2023 : rubriques conventionnelle / Takaful / réassurance, exercice précédent en premier
NOTE_2023 = """                  PRODUCTION DU MARCHÉ DES ASSURANCES AU 31/12/2023
                              Chiffre d'affaires                 Structure du marché            Évolution
                     31/12/2022             31/12/2023           2022          2023     En %             En valeur
                                        ASSURANCE CONVENTIONNELLE
 Assurances de dommages     140 580 702 939      144 204 794 210         85,8%        85,0%     2,6%    3 624 091 271
 Assurances de personnes*    16 453 755 489       17 617 560 927         10,0%        10,4%     7,1%    1 163 805 437
        Total               157 034 458 428      161 822 355 137         95,8%        95,4%     3,0%    4 787 896 709
                                            ASSURANCE TAKAFUL
   Takaful Général            48 470 434            129 641 737          0,03%        0,08%    167,5%     81 171 303
   Takaful Familial              0                   85 179 129          0,0%         0,05%     0,0%      85 179 129
        Total                 48 470 434            214 820 867          0,03%        0,13%    343,2%    166 350 433
    Marché direct          157 082 928 862      162 037 176 003         95,8%        95,5%     3,2%    4 954 247 141
                                                 RÉASSURANCE
    Acceptations
                            6 807 075 294         7 401 046 241         4,2%          4,4%     8,7%     593 970 947
   internationales
     Re-Takaful                  0                 180 544 335          0,0%          0,1%     0,0%     180 544 335
        Total             163 890 004 156      169 618 766 579         100%         100%      3,5%    5 728 762 423
 *Quelques données manquantes.
"""

SOMMAIRE = "a) Production au 31/12/2023 ........................................................ 3\n"


def test_note_ancienne_annee_courante_en_premier_et_montants_colles():
    prev, cur = parse_note([SOMMAIRE, "", "", "", NOTE_2019])
    assert (prev.annee, cur.annee, cur.page) == (2018, 2019, 5)
    assert cur.valeurs["total"] == Decimal(152066817134)
    assert prev.valeurs["total"] == Decimal(143334777012)
    assert prev.valeurs["personnes"] == Decimal(12788893239)
    assert "takaful" not in cur.valeurs


def test_note_recente_avec_rubriques_takaful_et_reassurance():
    prev, cur = parse_note(["", "", "", NOTE_2023])
    assert (prev.annee, cur.annee) == (2022, 2023)
    assert cur.valeurs == {
        "dommages": Decimal(144204794210), "personnes": Decimal(17617560927), "takaful": Decimal(214820867),
        "marche_direct": Decimal(162037176003), "acceptations": Decimal(7401046241),
        "re_takaful": Decimal(180544335), "total": Decimal(169618766579)}


def test_somme_fausse_refusee():
    with pytest.raises(StructureChanged):
        parse_note([NOTE_2019.replace("146 178 351 269", "146 178 351 999")])
    with pytest.raises(StructureChanged):
        parse_note(["aucun tableau ici"])


def test_la_note_la_plus_recente_l_emporte(tmp_path):
    n19 = parse_note([NOTE_2019])
    n23 = parse_note([NOTE_2023])
    url = "https://cna.dz/wp-content/uploads/x.pdf"
    merged = merge([(2023, url, n23), (2019, url, n19)])
    assert list(merged) == [2018, 2019, 2022, 2023]
    assert merged[2022]["note"] == 2023 and merged[2022]["statut"].startswith("révisé")
    ref = {"source": "s", "unite": "DA", "methode": "m", "verifie_le": "2026-12-18",
           "valeurs": {str(y): v for y, v in merged.items()}}
    p = tmp_path / "dz.json"
    p.write_text(json.dumps(ref), "utf-8")
    out = public(load(p))
    assert out is not None
    assert out["annees"][-1] == {"annee": 2023, "dommages": 144204794210, "personnes": 17617560927,
                                 "takaful": 214820867, "marche_direct": 162037176003, "acceptations": 7401046241,
                                 "re_takaful": 180544335, "total": 169618766579, "note": 2023, "url": url,
                                 "page": 1, "revise": False}
    assert out["annees"][2]["revise"] is True
    assert public(None) is None
    ref["valeurs"]["2023"]["valeurs_da"]["total"] = "1"
    p.write_text(json.dumps(ref), "utf-8")
    with pytest.raises(ValueError):
        load(p)
    assert load(tmp_path / "absent.json") is None


def test_repere_les_notes_du_quatrieme_trimestre():
    html = """<a href="https://cna.dz/wp-content/uploads/2025/04/NC-T4-2024.pdf">T4 2024</a>
    <a href="https://cna.dz/wp-content/uploads/2026/03/NC-T4-2025-1.pdf">T4 2025</a>
    <a href="/wp-content/uploads/2021/06/NC_2018_T4-1.pdf">T4 2018</a>
    <a href="https://cna.dz/wp-content/uploads/2025/10/NC-T2-2025.pdf">T2 2025</a>"""
    assert t4_notes(html) == {
        2018: "https://cna.dz/wp-content/uploads/2021/06/NC_2018_T4-1.pdf",
        2024: "https://cna.dz/wp-content/uploads/2025/04/NC-T4-2024.pdf",
        2025: "https://cna.dz/wp-content/uploads/2026/03/NC-T4-2025-1.pdf"}
