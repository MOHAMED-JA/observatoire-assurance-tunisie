"""Notes des états financiers : effectif et charges de personnel (textes DEMO-TEST)."""
from decimal import Decimal as D

from oat import personnel


def test_effectif_et_charges_par_phrase() -> None:
    texte = ("DEMO-TEST\nL'effectif total de la société s'établit à 282 employés au 31/12/2024.\n"
             "Les charges de personnel s'élèvent au 31/12/2024 à 25 431 618,450 DT contre 23 000 000 DT.\n")
    p = personnel.extract(texte, 2024)
    assert p.effectif is not None and p.effectif.valeur == D(282)
    assert p.charges is not None and p.charges.valeur == D(25_431_618)        # arrondi au dinar


def test_tableau_effectif_total_controle() -> None:
    texte = ("DEMO-TEST\nEffectif par catégorie                    2024        2023\n"
             "Cadres                                      120         110\n"
             "Maîtrise                                     80          85\n"
             "Exécution                                    40          45\n"
             "Total                                       240         240\n")
    p = personnel.extract(texte, 2024)
    assert p.effectif is not None and p.effectif.valeur == D(240)


def test_tableau_total_faux_rejete() -> None:
    texte = ("DEMO-TEST\nEffectif par catégorie                    2024        2023\n"
             "Cadres                                      120         110\n"
             "Maîtrise                                     80          85\n"
             "Total                                       250         195\n")
    assert personnel.extract(texte, 2024).effectif is None


def test_ligne_sous_un_autre_exercice_rejetee() -> None:
    # tableau des années 2020 à 2023 lu dans les états 2024 : ce n'est pas l'exercice demandé
    texte = ("DEMO-TEST\nFrais d'établissement                      2020        2021        2023\n"
             "Charges de personnel                    1 000 000   1 100 000   1 200 000\n")
    assert personnel.extract(texte, 2024).charges is None


def test_montants_negatifs_et_millimes() -> None:
    assert personnel._amount("19 957 151.975") == D("19957151.975")
    assert personnel._amount("(8 384 533)") == D(-8_384_533)
