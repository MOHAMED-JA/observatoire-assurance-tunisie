"""Référentiels : libellés FR/AR des indicateurs et des branches, normalisation des noms de sociétés.
Ce sont des métadonnées (définitions), jamais des valeurs."""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass

BASES: dict[str, tuple[str, str, str]] = {
    # code: (libellé FR, libellé AR, définition)
    "primes_emises": ("Primes émises", "الأقساط الصادرة",
                      "Primes émises nettes d'annulations et de ristournes, publiées par la société (CMF)."),
    "primes_acquises": ("Primes acquises", "الأقساط المكتسبة",
                        "Primes émises corrigées de la variation des primes non acquises (CMF)."),
    "primes_cedees": ("Primes cédées", "الأقساط المسندة",
                      "Part des primes cédée aux réassureurs (ou rétrocédée pour un réassureur) (CMF)."),
    "commissions": ("Commissions", "العمولات", "Commissions versées aux intermédiaires (CMF)."),
    "sinistres_regles": ("Sinistres réglés", "التعويضات المدفوعة",
                         "Montants payés aux assurés et aux victimes sur la période (CMF)."),
    "charges_sinistres": ("Charges de sinistres", "أعباء التعويضات",
                          "Sinistres déclarés ou réglés, y compris variation des provisions, selon la société (CMF)."),
    "nb_sinistres_declares": ("Nombre de sinistres déclarés", "عدد الحوادث المصرح بها",
                              "Nombre de dossiers de sinistres ouverts sur la période (CMF)."),
    "produits_placements": ("Produits des placements", "مداخيل التوظيفات",
                            "Revenus des placements financiers et immobiliers (CMF)."),
    "primes_nettes_marche": ("Primes nettes du marché", "الأقساط الصافية للسوق",
                             "Chiffre d'affaires du marché tunisien de l'assurance, par branche (CGA)."),
    "indemnisations_marche": ("Indemnisations réglées du marché", "التعويضات المدفوعة للسوق",
                              "Indemnisations payées par l'ensemble du marché, par branche (CGA)."),
    "charges_techniques_marche": ("Charges techniques du marché", "الأعباء الفنية للسوق",
                                  "Charges techniques de l'ensemble du marché, par branche (CGA)."),
    "primes_nettes_societe": ("Primes nettes par société", "الأقساط الصافية حسب المؤسسة",
                              "Chiffre d'affaires annuel de chaque entreprise d'assurance résidente (CGA)."),
}

BRANCHES: dict[str, tuple[str, str]] = {
    "total": ("Total", "المجموع"),
    "non_vie": ("Non-vie", "غير الحياة"),
    "vie": ("Vie", "الحياة"),
    "vie_prevoyance": ("Vie – prévoyance", "الحياة – الاحتياط"),
    "vie_epargne": ("Vie – épargne", "الحياة – الادخار"),
    "auto": ("Automobile", "السيارات"),
    "sante": ("Santé / maladie", "الصحة / المرض"),
    "transport": ("Transport", "النقل"),
    "aviation": ("Aviation", "الطيران"),
    "risques_techniques": ("Risques techniques", "المخاطر الفنية"),
    "accidents_rd": ("Accidents et risques divers", "الحوادث والمخاطر المختلفة"),
    "incendie_rd": ("Incendie et risques divers", "الحريق والمخاطر المختلفة"),
    "incendie": ("Incendie et éléments naturels", "الحريق والعناصر الطبيعية"),
    "risques_divers": ("Autres risques divers", "المخاطر المختلفة الأخرى"),
    "credit_export": ("Crédit et exportation", "القرض والتصدير"),
    "agricole": ("Agricole", "الفلاحي"),
    "accidents_travail": ("Accidents du travail", "حوادث الشغل"),
    "acceptations": ("Acceptations", "العمليات المقبولة"),
    "takaful": ("Retakaful", "إعادة التكافل"),
    "autres": ("Autres branches", "فروع أخرى"),
}


@dataclass(frozen=True)
class IndicatorDef:
    code: str
    libelle_fr: str
    libelle_ar: str
    unite: str
    frequence: str
    famille: str
    branche: str
    definition: str


def indicator_def(base: str, branche: str) -> IndicatorDef:
    fr, ar, definition = BASES[base]
    bfr, bar = BRANCHES[branche]
    unite = "nombre" if base == "nb_sinistres_declares" else ("MDT" if base.endswith(("_marche", "_societe"))
                                                              else "kTND")
    frequence = "annuelle" if unite == "MDT" else "trimestrielle"
    famille = "marche" if unite == "MDT" else "activite"
    return IndicatorDef(f"{base}.{branche}", f"{fr} – {bfr}", f"{ar} – {bar}", unite, frequence, famille,
                        branche, definition)


def ef_indicator_def(poste: str) -> IndicatorDef:
    """Poste lu dans les états financiers annuels (en dinars), cf. `oat.etats_financiers.POSTES`."""
    from oat.etats_financiers import POSTES
    fr, ar, definition = POSTES[poste]
    return IndicatorDef(f"ef.{poste}", fr, ar, "TND", "annuelle", "etats_financiers", "total",
                        definition + " États financiers annuels individuels publiés au CMF.")


# Informations des notes des états financiers annuels (voir `oat.personnel`) : (libellé FR, libellé AR, unité,
# définition)
EF_NOTES: dict[str, tuple[str, str, str, str]] = {
    "EFF": ("Effectif publié par la société", "عدد الأعوان المنشور من الشركة", "nombre",
            "Effectif de l'exercice publié dans les notes des états financiers (en-tête de la note de présentation, "
            "tableau de répartition par catégorie ou phrase de la note). Un tableau avec une ligne « Total » n'est "
            "retenu que si la somme des catégories lui est égale."),
    "PERS": ("Charges de personnel", "أعباء الأعوان", "TND",
             "Charges (frais) de personnel de l'exercice : montant de la note « Ventilation des charges de "
             "personnel » ou ligne des charges par nature, contrôlés (total égal à la somme des rubriques)."),
    "CPN": ("Total des charges par nature", "مجموع الأعباء حسب الطبيعة", "TND",
            "Total des charges par nature (tableau de passage des charges par nature aux charges par destination), "
            "imprimé dans les notes des états financiers."),
}


def ef_note_indicator_def(poste: str) -> IndicatorDef:
    """Information lue dans les notes des états financiers annuels, cf. `EF_NOTES`."""
    fr, ar, unite, definition = EF_NOTES[poste]
    return IndicatorDef(f"efn.{poste}", fr, ar, unite, "annuelle", "etats_financiers", "total",
                        definition + " États financiers annuels individuels publiés au CMF.")


# Chiffres clés et ratios des fiches de la Bourse de Tunis : (libellé FR, libellé AR, unité, définition)
BOURSE_ITEMS: dict[str, tuple[str, str, str, str]] = {
    "capitaux_propres": ("Capitaux propres (Bourse de Tunis)", "الأموال الذاتية (بورصة تونس)", "TND",
                         "Fiche de la société, comptes consolidés lorsqu'ils existent, sinon individuels."),
    "primes_emises": ("Primes émises (Bourse de Tunis)", "الأقساط الصادرة (بورصة تونس)", "TND",
                      "Fiche de la société, comptes consolidés lorsqu'ils existent, sinon individuels."),
    "resultat_technique": ("Résultat technique (Bourse de Tunis)", "النتيجة الفنية (بورصة تونس)", "TND",
                           "Fiche de la société, comptes consolidés lorsqu'ils existent, sinon individuels."),
    "resultat_net": ("Résultat net (Bourse de Tunis)", "النتيجة الصافية (بورصة تونس)", "TND",
                     "Résultat net part du groupe si la société publie des comptes consolidés."),
    "dividende_action": ("Dividende par action", "الربح الموزع للسهم", "TND",
                         "Dividende par action de l'exercice, fiche de la Bourse de Tunis."),
    "bpa": ("Bénéfice par action (BPA)", "ربح السهم", "TND", "Ratio publié par la Bourse de Tunis."),
    "rendement_dividende": ("Rendement du dividende", "عائد الربح الموزع", "%",
                            "Dividende rapporté au cours, publié par la Bourse de Tunis."),
    "pbr": ("Price to book (PBR)", "السعر إلى القيمة الدفترية", "x",
            "Capitalisation rapportée aux capitaux propres, publié par la Bourse de Tunis."),
    "per": ("Price earning ratio (PER)", "مكرر الأرباح", "x",
            "Cours rapporté au bénéfice par action, publié par la Bourse de Tunis."),
}


def bourse_indicator_def(key: str) -> IndicatorDef:
    fr, ar, unite, definition = BOURSE_ITEMS[key]
    return IndicatorDef(f"bourse.{key}", fr, ar, unite, "annuelle", "bourse", "total", definition)


_DROP = {"ASSURANCE", "ASSURANCES", "SA", "S", "A", "STE", "SOCIETE", "COMPAGNIE", "CIE", "D", "DE", "ET"}


# Anciennes dénominations et noms courts → clé de la société actuelle. Chaque ligne s'appuie sur un document
# officiel (détail dans docs/SOURCES.md, « Changements de nom ») ; rien n'est déduit d'une ressemblance.
FORMER_NAMES: dict[str, str] = {
    # Rapport annuel 2024 de BNA Assurances (CMF) : « Comité Permanent d'Audit d'AMI Assurances » ; la liste APE
    # du CMF et celle de la CGA ne citent plus AMI.
    "AMI": "BNA",
    # bh-assurance.com, « À propos » : « Assurances SALIM devient BH Assurance ».
    "SALIM": "BH",
    # albaraka-assurances.com : le site se présente comme « Assurances El Amana Takaful ».
    "EL AMANA TAKAFUL": "AL BARAKA",
    # Filtre « société » du CMF : les états financiers d'Al Baraka Assurances (ex-El Amana Takaful) y sont rangés
    # sous « AL AMANAH TAKAFUL » (fichiers al_amana_takaful_efd…, el_amena_takaful_efd…, al_baraka_assurances_efd…).
    "AL AMANAH TAKAFUL": "AL BARAKA",
    "AL AMANA TAKAFUL": "AL BARAKA",
    "EL AMENA TAKAFUL": "AL BARAKA",
    # Filtre « société » du CMF : les états financiers individuels de GAT Assurances sont rangés sous sa raison
    # sociale « GROUPE DES ASSURANCES DE TUNISIE - GAT - » (fichiers gat_assurances_efd…).
    "GROUPE DES ASSURANCES DE TUNISIE GAT": "GAT",
    # Nom court du filtre « société » du CMF ; les rapports rangés sous ce nom sont ceux du Lloyd Tunisien.
    "LLOYD": "LLOYD TUNISIEN",
    # Rapport annuel consolidé du groupe GAT Assurances (CMF, 2015).
    "GROUPE GAT": "GAT",
    # Rapport annuel 2014 de la CGA : « la société d'assurance « Amina » a changé son nom commercial pour devenir
    # « GAT VIE » ». Le rapport FTUSA 2013 donne d'ailleurs à GAT VIE, pour 2011, les primes que le rapport 2012
    # attribue à AMINA (3 220 991 DT).
    "AMINA": "GAT VIE",
}


def plain_key(name: str) -> str:
    """Clé brute, sans ancienne dénomination : « ASSURANCE AMI » → « AMI »."""
    s = unicodedata.normalize("NFKD", name.upper())
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"\(.*?\)", " ", s)
    words = [w for w in re.split(r"[^A-Z0-9]+", s) if w and w not in _DROP]
    return " ".join(words)


def company_key(name: str) -> str:
    """« BNA Assurances » (CMF) et « BNA ASSURANCE » (CGA) → « BNA » ; « TUNIS - RE » / « TUNIS RE » → « TUNIS RE ».
    Une ancienne dénomination mène à la société actuelle (« ASSURANCE AMI » → « BNA »)."""
    key = plain_key(name)
    return FORMER_NAMES.get(key, key)
