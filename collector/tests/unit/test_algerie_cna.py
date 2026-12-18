"""Marché algérien (CNA) : lecture du tableau 1 des notes de conjoncture T4, fusion des notes, contrôles.
Les textes reprennent la mise en page de pdftotext -layout des notes T4 2019 (page 5) et T4 2023 (page 4)."""

import json
from decimal import Decimal

import pytest

from oat.algerie_cna import (
    BRANCHES,
    Detail,
    attach,
    load,
    merge,
    parse_branches,
    parse_claims,
    parse_note,
    public,
    t4_notes,
)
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


# note T4 2012 (page 5) : en-tête en années seules, milliers de dinars ; le total imprimé ne fait pas la somme
NOTE_2012 = """             Tab. 4 : Production du secteur des assurances au 31/12/ 2012
                                                                         Unité : milliers de dinars
                                                       Structure du         Evolution
                            Chiffre d’affaires
                                                          marché           2011/2012
                        2012               2011       2012     2011    en %      en valeur
    Assurances
                      92 057 417        79 950 597    93,2%   91,90%   15,1%       12 106 820
    dommages
   Assurances de
                        6 696 583        7 042 608    6,8%    8,10%    -4,9%          -346 025
     Personnes
   Marché direct      98 754 000        86 993 205    100%     100%    13,5%       11 760 795
    Acceptations
                        1 205 609          819 000    1,2%    0,94%    47,2%            386 609
   internationales
    Total marché      99 927 950         87 568 759   100%     100%    14,1%       12 359 191
"""

# note T4 2013 (page 6) relue par OCR : l'exercice précédent n'a ni acceptations ni total (une seule colonne)
NOTE_2013_OCR = """          Tab.    5 : Production        du    secteur    des   assurances       au   31/12/2013
                                                                                       Unité : milliers de dinars
                     En  milliers de,                   Chiffre   d’affaires                   |     marché
                                  DA,           31/12/2013                   31/12/2012            2013      2012
                   Assurances    de   !
                     Dommages         :             105 927 069                92    802528    1953,0%     93,4%
                   Assurances    de  1
                     Personnes        !              8 034 115                      6586824    YU 70%      6,6%
                  Marché     direct   !             113 961 184                 99 389 352      100%      100%
                   Acceptations
                  Internationales,                     2 679 339
                       TOTAL                          116 640 523
                   1.  ASSURANCES       DOMMAGES        :
"""


def test_notes_2012_a_2014_en_milliers_de_dinars():
    with pytest.raises(StructureChanged, match=r"2011 : total .* ; 2012 : total"):
        parse_note([NOTE_2012], partiel=True)
    prev, cur = parse_note(["", NOTE_2013_OCR], partiel=True)
    assert cur.erreur is None and prev.erreur and "acceptations" in prev.erreur
    assert cur.valeurs == {"dommages": Decimal(105927069000), "personnes": Decimal(8034115000),
                           "marche_direct": Decimal(113961184000), "acceptations": Decimal(2679339000),
                           "total": Decimal(116640523000)}
    with pytest.raises(StructureChanged):  # sans `partiel`, un exercice incomplet fait refuser la note
        parse_note(["", NOTE_2013_OCR])
    cur.ocr = True
    merged = merge([(2013, "https://cna.dz/x.pdf", (prev, cur))])
    assert list(merged) == [2013] and merged[2013]["page"] == 2 and merged[2013]["ocr"] is True
    ref = {"source": "s", "unite": "DA", "methode": "m", "verifie_le": "2026-12-18",
           "valeurs": {str(y): v for y, v in merged.items()}}
    assert public(ref)["annees"][0]["ocr"] is True  # type: ignore[index]


# note T4 2022 (page 7) : tableau 3, libellés sur deux lignes, exercice précédent estimé
BRANCHES_2022 = """            Tableau 3
            PRODUCTION DES ASSURANCES DE DOMMAGES AU
            31/12/2022 PAR BRANCHE
                                 Chiffre d'affaires           Structure du marché              Evolution
           En DA
                          31/12/2021*         31/12/2022        2021       2022         En %       En valeur
         Assurance
                         62 038 060 104     64 978 457 362     46,5%      46,5%         4,7%      2 940 397 258
         Automobile

            IRD          59 950 029 666     62 166 888 782     45,0%      44,5%         3,7%      2 216 859 116

        Assurances
                         2 157 189 184       2 408 135 968      1,6%       1,7%     11,6%         250 946 784
         Agricoles
        Assurances
                         6 668 654 022       7 212 831 019      5,0%       5,2%         8,2%      544 176 997
         Transport
        Assurances
                         2 559 254 409       2 844 850 718      1,9%       2,0%     11,2%         285 596 309
           Crédit

            Total       133 373 187 386     139 611 163 850     100%       100%         4,7%      6 237 976 464

      *Certains chiffres ont été estimés.
"""

# note T4 2021 (page 6) : libellé et deux montants collés par une seule espace ; renvoi « * » vers des données
# incomplètes ; le bloc des sinistres déclarés, avant, n'est pas lu
SINISTRES_2021 = """                                                                  SINISTRES DÉCLARÉS
              En DA                                                     Structure              Évolution
                                 31/12/2020 31/12/2021
      Assurances de dommages 66 028 434 491 65 473 567 898            91,9%    89,6%   -0,8%        -554 866 593
     Assurances de personnes*    5 856 667 931    7 627 948 022       8,1%     10,4%   30,2%       1 771 280 091
               Total             71 885 102 422   73 101 515 920      100%      100%   1,7%        1 216 413 498
                                                                   SINISTRES RÉGLÉS
              En DA                                                     Structure              Évolution
                                 31/12/2020 31/12/2021
                                                                     2020      2021    En %          En valeur
      Assurances de dommages 59 306 139 164 64 854 197 613            93,0%    90,4%   9,4%        5 548 058 449
     Assurances de personnes*    4 476 116 907    6 875 833 051       7,0%      9,6%   53,6%       2 399 716 144
               Total             63 782 256 070   71 730 030 664      100%      100%   12,5%       7 947 774 594
            *Données incomplètes..
"""

# note T4 2018 (page 4) : années seules, total nommé « Marché direct »
SINISTRES_2018 = """                               Tab.2 : Etat des sinistres au 31/12/2018
                                   Indemnisations                  Structure en %        Evolution en %
       En DA
                              2017                  2018        2017        2018          2017 / 2018
     Assurances de
                          63 820 307 799     64 448 758 331     95,4%       95,6%                1,0%
      Dommages
Assurances de Personnes    3 098 552 173     2 996 521 863      4,6%        4,4%             -3,3%
     Marché direct        66 918 859 972     67 445 280 195     100%        100%             0,8%
"""


def test_branches_des_dommages():
    b = parse_branches(["", BRANCHES_2022])
    assert b[2022].valeurs == {"automobile": Decimal(64978457362), "ird": Decimal(62166888782),
                               "agricole": Decimal(2408135968), "transport": Decimal(7212831019),
                               "credit": Decimal(2844850718), "total": Decimal(139611163850)}
    assert (b[2022].page, b[2021].estime, b[2022].estime) == (2, True, False)
    assert parse_branches([BRANCHES_2022.replace("2 844 850 718", "2 844 850 999")]) == {}


def test_sinistres_regles():
    s = parse_claims([SINISTRES_2021])
    assert s[2020].valeurs == {"dommages": Decimal(59306139164), "personnes": Decimal(4476116907),
                               "total": Decimal(63782256070)}
    assert s[2021].valeurs["total"] == Decimal(71730030664) and s[2021].estime
    s18 = parse_claims([SINISTRES_2018])
    assert s18[2018].valeurs["total"] == Decimal(67445280195) and not s18[2018].estime
    assert parse_claims([SINISTRES_2018.replace("67 445 280 195", "67 445 280 999")]) == {}


def test_branches_et_sinistres_rattaches_a_l_exercice(tmp_path):
    n19 = parse_note([NOTE_2019])
    url = "https://cna.dz/wp-content/uploads/x.pdf"
    merged = merge([(2019, url, n19)])
    d19 = Detail(2019, 9, {"automobile": Decimal(69243910208), "ird": Decimal(51491072001),
                           "agricole": Decimal(2683527098), "transport": Decimal(6137957359),
                           "credit": Decimal(2292337780), "total": Decimal(131848804457)})  # 11 DA d'arrondi
    d18 = Detail(2018, 9, {**{k: Decimal(1) for k in BRANCHES}, "total": Decimal(5)})  # total ≠ dommages
    claims = {2019: Detail(2019, 7, {"dommages": Decimal(68779732047), "personnes": Decimal(4478078934),
                                     "total": Decimal(73257810981)}, estime=True)}
    out = attach(merged, [(2019, url, {2019: d19, 2018: d18}, claims)])
    assert out[2019]["branches"]["valeurs_da"]["automobile"] == "69243910208"
    assert "branches" not in out[2018]
    assert out[2019]["sinistres_regles"]["estime"] is True and "sinistres_regles" not in out[2018]
    ref = {"source": "s", "unite": "DA", "methode": "m", "verifie_le": "2026-12-18",
           "valeurs": {str(y): v for y, v in out.items()}}
    p = tmp_path / "dz.json"
    p.write_text(json.dumps(ref), "utf-8")
    row = public(load(p))["annees"][-1]  # type: ignore[index]
    assert row["branches"]["ird"] == 51491072001 and row["branches_page"] == 9 and row["branches_estime"] is False
    assert row["sinistres_regles"]["total"] == 73257810981
    assert row["sinistres_source"] == {"note": 2019, "url": url, "page": 7, "estime": True}
    ref["valeurs"]["2019"]["sinistres_regles"]["valeurs_da"]["total"] = "1"
    p.write_text(json.dumps(ref), "utf-8")
    with pytest.raises(ValueError, match="sinistres"):
        load(p)
    ref["valeurs"]["2019"]["sinistres_regles"]["valeurs_da"]["total"] = "73257810981"
    ref["valeurs"]["2019"]["branches"]["valeurs_da"]["ird"] = "1"
    p.write_text(json.dumps(ref), "utf-8")
    with pytest.raises(ValueError, match="branches"):
        load(p)


def test_a_relire_note_nouvelle_ou_revisee() -> None:
    from oat.algerie_cna import a_relire
    # DEMO-TEST
    ref = {"valeurs": {"2024": {"url": "https://cna.dz/NC-T4-2024.pdf"}, "2025": {"url": "https://cna.dz/NC-T4-2025.pdf"}}}
    assert a_relire({2024: "https://cna.dz/NC-T4-2024.pdf", 2025: "https://cna.dz/NC-T4-2025.pdf"}, ref) is False
    assert a_relire({2026: "https://cna.dz/NC-T4-2026.pdf"}, ref) is True
    assert a_relire({2025: "https://cna.dz/NC-T4-2025-1.pdf"}, ref) is True
    assert a_relire({}, ref) is False
    assert a_relire({2025: "u"}, None) is True
