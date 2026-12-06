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


_DROP = {"ASSURANCE", "ASSURANCES", "SA", "S", "A", "STE", "SOCIETE", "COMPAGNIE", "CIE", "D", "DE", "ET"}


def company_key(name: str) -> str:
    """« BNA Assurances » (CMF) et « BNA ASSURANCE » (CGA) → « BNA » ; « TUNIS - RE » / « TUNIS RE » → « TUNIS RE »."""
    s = unicodedata.normalize("NFKD", name.upper())
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r"\(.*?\)", " ", s)
    words = [w for w in re.split(r"[^A-Z0-9]+", s) if w and w not in _DROP]
    return " ".join(words)
