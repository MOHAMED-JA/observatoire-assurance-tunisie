"""Export du benchmark : chaque assureur (et chaque groupe, vision consolidée sans élimination) face au marché.

Sources, toutes publiques et citées valeur par valeur :
- états financiers annuels déposés au CMF (postes lus et contrôlés, voir `etats_financiers`) ;
- annexe 13 de ces états (résultat technique non-vie par catégorie, voir `annexes`), regroupée par branche ;
- rapport annuel de la FTUSA (primes par branche et par société : parts de marché).

Les indicateurs sont des quotients de postes : leur définition (numérateur, dénominateur) est exportée avec les
valeurs, pour que le site calcule les agrégats (marché, catégorie, pairs choisis, top 5) avec la même formule. Un
indicateur manquant reste « non disponible » : rien n'est estimé, sauf la marge de solvabilité, publiée comme
estimation avec sa formule (article 58 bis du Code des assurances) et ses limites."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from oat import config
from oat.annexes import LIBELLES_PUBLIES
from oat.couleurs import couleurs
from oat.db import Store
from oat.effectifs import effectifs_cga
from oat.etats_financiers import POSTES

DEPUIS = 2022            # premier exercice publié dans le benchmark (comme le classeur de référence)
LECTURE_DEPUIS = 2021    # exercices lus pour les comparaisons à N-1

# Groupes : société non-vie (ou mixte) et sa filiale vie. Vision consolidée sans élimination : simple somme des
# comptes publiés, sans retraitement des opérations entre les deux sociétés.
GROUPES: list[tuple[str, str, str, list[int]]] = [
    ("g-comar", "Groupe COMAR (COMAR + Hayett)", "مجمع كومار (كومار + حياة)", [11, 17]),
    ("g-gat", "Groupe GAT (GAT + GAT Vie)", "مجمع GAT (GAT + GAT حياة)", [10, 19]),
    ("g-carte", "Groupe CARTE (CARTE + CARTE Vie)", "مجمع كارت (كارت + كارت حياة)", [15, 18]),
    ("g-maghrebia", "Groupe Maghrebia (Maghrebia + Maghrebia Vie)", "مجمع المغاربية (المغاربية + المغاربية حياة)",
     [2, 7]),
    ("g-lloyd", "Groupe Lloyd (Lloyd Tunisien + Lloyd Vie)", "مجمع لويد (لويد التونسية + لويد حياة)", [12, 20]),
]

# branches du benchmark (annexe 13) et rubriques du rapport FTUSA qui leur correspondent. Risques divers : la rubrique
# de ce nom seulement ; l'assurance agricole et le crédit sont des rubriques à part du rapport.
BRANCHES: list[tuple[str, str, str, tuple[str, ...]]] = [
    ("auto", "Automobile", "السيارات", ("auto",)),
    ("incendie", "Incendie", "الحريق", ("incendie",)),
    ("transport", "Transport", "النقل", ("transport",)),
    ("sante", "Santé (groupe maladie)", "الصحة (المرض الجماعي)", ("sante",)),
    ("rds", "Risques divers", "مخاطر مختلفة", ("risques_divers",)),
    ("nv", "Total non-vie", "مجموع غير الحياة", ()),
]
FTUSA_VIE = "vie"
FTUSA_TOTAL = "total_directes"

# postes des états financiers exercés seulement en vie (nuls pour une société non-vie) ou en non-vie
_POSTES_VIE = {"PAV", "CAV", "CSV", "PM", "PMC", "RTV", "PAVN", "CSVN", "PBV", "PBVN"}
_POSTES_NON_VIE = {"PANN", "CSNN"}
# postes repris de l'exercice précédent (évolutions, encours moyens)
_PRECEDENTS = ("CA", "CP", "RN", "PLAC", "PLACB", "EFF", *(f"F.{b}" for b, *_ in BRANCHES), "F.vie", "F.total")


def _q(v: Decimal, places: str = "0.0001") -> str:
    return str(v.quantize(Decimal(places), rounding=ROUND_HALF_UP))


@dataclass(frozen=True)
class Indicateur:
    code: str
    fr: str
    ar: str
    section: str                       # feuille / diapositive du plan
    num: tuple[str, ...]
    den: tuple[str, ...]
    moins: tuple[str, ...] = ()        # retranchés au numérateur
    den_moins: tuple[str, ...] = ()    # retranchés au dénominateur
    coef: Decimal = Decimal(1)         # dénominateur × coef (moyenne de deux exercices : 0,5)
    sens: str | None = None            # "up" : plus haut est mieux ; "down" : plus bas est mieux
    unite: str = "%"
    estimation: bool = False
    note: str | None = None


NOTE_RDS = ("Rubrique « risques divers » du rapport annuel de la FTUSA ; l'assurance "
            "agricole et le crédit sont des rubriques à part.")


def _indicateurs() -> list[Indicateur]:
    out: list[Indicateur] = []
    for b, fr, ar, _ in BRANCHES:
        out += [
            Indicateur(f"sp_brut.{b}", f"S/P brut — {fr}", f"نسبة الحوادث الخام — {ar}", "sp_brut",
                       (f"{b}.charges",), (f"{b}.pa",), sens="down"),
            Indicateur(f"sp_net.{b}", f"S/P net de réassurance — {fr}", f"نسبة الحوادث الصافية — {ar}", "sp_net",
                       (f"{b}.charges",), (f"{b}.pa",), moins=(f"{b}.chc",), den_moins=(f"{b}.ced",), sens="down",
                       note="Charges cédées = part des réassureurs dans les prestations payées et dans les charges "
                            "de provisions ; à défaut, solde de réassurance + primes cédées − commissions reçues."),
            Indicateur(f"rt_pa.{b}", f"Résultat technique / primes acquises — {fr}",
                       f"النتيجة الفنية / الأقساط المكتسبة — {ar}", "rt_pa", (f"{b}.rt",), (f"{b}.pa",), sens="up"),
            Indicateur(f"combine.{b}", f"Ratio combiné brut — {fr}", f"النسبة المجمعة الخام — {ar}", "combine",
                       (f"{b}.charges", f"{b}.cag"), (f"{b}.pa",), sens="down"),
            Indicateur(f"frais.{b}", f"Taux de frais — {fr}", f"نسبة المصاريف — {ar}", "combine",
                       (f"{b}.cag",), (f"{b}.pa",), sens="down"),
            Indicateur(f"cession.{b}", f"Taux de cession — {fr}", f"نسبة الإسناد — {ar}", "cession",
                       (f"{b}.ced",), (f"{b}.pa",),
                       note="Primes cédées / primes acquises, avant réassurance (annexe 13)."),
            Indicateur(f"solde_reass.{b}", f"Solde de réassurance / primes acquises — {fr}",
                       f"رصيد إعادة التأمين / الأقساط المكتسبة — {ar}", "cession", (f"{b}.sr",), (f"{b}.pa",),
                       note="Négatif : la réassurance a coûté plus qu'elle n'a rendu dans l'exercice ; positif : les "
                       "réassureurs ont payé plus qu'ils n'ont reçu."),
            Indicateur(f"sp_reass.{b}", f"S/P des réassureurs (sinistres cédés / primes cédées) — {fr}",
                       f"نسبة الحوادث لدى معيدي التأمين — {ar}", "cession", (f"{b}.chc",), (f"{b}.ced",)),
            Indicateur(f"com_reass.{b}", f"Commissions reçues / primes cédées — {fr}",
                       f"العمولات المقبوضة / الأقساط المسندة — {ar}", "cession", (f"{b}.com",), (f"{b}.ced",),
                       sens="up"),
            Indicateur(f"poids.{b}", f"Poids dans le portefeuille — {fr}", f"الوزن في المحفظة — {ar}", "parts",
                       (f"F.{b}",), ("F.total",), note="Primes de la société au rapport annuel de la FTUSA."),
            Indicateur(f"croissance.{b}", f"Croissance des primes — {fr}", f"نمو الأقساط — {ar}", "rentabilite",
                       (f"F.{b}",), (f"F.{b}_1",), moins=(f"F.{b}_1",), sens="up",
                       note="Primes de la société au rapport annuel de la FTUSA."),
            Indicateur(f"part.{b}", f"Part de marché — {fr}", f"الحصة السوقية — {ar}", "parts",
                       (f"F.{b}",), (f"M.F.{b}",), sens="up",
                       note=NOTE_RDS if b == "rds" else "Primes du rapport annuel de la FTUSA."),
        ]
    out += [
        Indicateur("part.vie", "Part de marché — Vie", "الحصة السوقية — الحياة", "parts", ("F.vie",), ("M.F.vie",),
                   sens="up", note="Primes du rapport annuel de la FTUSA."),
        Indicateur("part.total", "Part de marché — Total", "الحصة السوقية — المجموع", "parts", ("F.total",),
                   ("M.F.total",), sens="up", note="Primes du rapport annuel de la FTUSA."),
        Indicateur("sp_brut.vie", "S/P brut — Vie", "نسبة الحوادث الخام — الحياة", "sp_brut", ("CSV",), ("PAV",),
                   note="Prestations et variation des provisions d'assurance vie (CHV1 + CHV2) / primes acquises vie."),
        Indicateur("sp_brut.global", "S/P brut — Global", "نسبة الحوادث الخام — الإجمالي", "sp_brut", ("CS",),
                   ("PA",), sens="down"),
        Indicateur("sp_net.vie", "S/P net de réassurance — Vie", "نسبة الحوادث الصافية — الحياة", "sp_net",
                   ("CSVN",), ("PAVN",), sens="down",
                   note="État technique vie, colonne « opérations nettes » : (CHV1 + CHV2) / PRV1, chaque montant "
                   "contrôlé par brut ± cessions = net."),
        Indicateur("sp_net.global", "S/P net de réassurance — Global", "نسبة الحوادث الصافية — الإجمالي", "sp_net",
                   ("CSNN", "CSVN"), ("PANN", "PAVN"), sens="down",
                   note="Non-vie et vie, colonnes « opérations nettes » des états techniques."),
        Indicateur("croissance", "Croissance des primes émises", "نمو الأقساط المصدرة", "rentabilite", ("CA",),
                   ("CA_1",), moins=("CA_1",), sens="up"),
        Indicateur("roe", "ROE (résultat net / capitaux propres moyens N, N-1)", "مردودية الأموال الذاتية",
                   "rentabilite", ("RN",), ("CP", "RN", "CP_1", "RN_1"), coef=Decimal("0.5"), sens="up",
                   note="Capitaux propres avant affectation (y compris le résultat de l'exercice)."),
        Indicateur("ror", "Marge nette (ROR : résultat net / primes acquises)",
                   "الهامش الصافي (ROR: النتيجة الصافية / الأقساط المكتسبة)", "rentabilite", ("RN",), ("PA",),
                   sens="up"),
        Indicateur("rendement_plac", "Rendement des placements (résultat / encours moyen N, N-1)", "مردود التوظيفات",
                   "placements", ("RPLAC",), ("PLAC", "PLAC_1"), coef=Decimal("0.5"), sens="up",
                   note="Solde financier du compte de résultat (après charges des placements et part "
                   "revenant aux assurés) / placements nets moyens. Un calcul sur les seuls "
                   "produits bruts des placements donne un taux plus élevé."),
        Indicateur("plac_pt", "Placements / provisions techniques brutes", "التوظيفات / المدخرات الفنية الخام",
                   "placements", ("PLAC",), ("PT",), sens="up", unite="x",
                   note="Placements nets d'amortissements et de provisions (bilan)."),
        Indicateur("taux_is", "Taux effectif d'impôt", "النسبة الفعلية للضريبة", "impot", ("IS",), ("RAI",)),
        Indicateur("rentabilite_brute", "Résultat avant impôt / capitaux propres moyens", "النتيجة قبل الضريبة / "
                   "الأموال الذاتية", "impot", ("RAI",), ("CP", "RN", "CP_1", "RN_1"), coef=Decimal("0.5"), sens="up"),
        Indicateur("rt_pa.global", "Résultat technique / primes acquises — Global", "النتيجة الفنية / الأقساط — "
                   "الإجمالي", "rt_pa", ("RT",), ("PA",), sens="up"),
        Indicateur("creances_pe", "Créances / primes émises", "المستحقات / الأقساط المصدرة", "creances", ("CRE",),
                   ("CA",), sens="down"),
        Indicateur("immo_fp", "Actifs incorporels et corporels d'exploitation / fonds propres",
                   "الأصول غير المادية والمادية للاستغلال / الأموال الذاتية", "immobilisations", ("AI", "ACE"),
                   ("CP", "RN"), sens="down", note="Valeurs nettes (après amortissements et provisions)."),
        Indicateur("immo_brut_fp", "Actifs incorporels et corporels d'exploitation (valeur brute) / fonds propres",
                   "الأصول غير المادية والمادية للاستغلال (القيمة الخام) / الأموال الذاتية", "immobilisations",
                   ("AIB", "ACEB"), ("CP", "RN"), sens="down",
                   note="Valeurs brutes (colonne « Brut » de l'actif) ; fonds propres avant affectation."),
        Indicateur("effectifs", "Effectif (nombre d'employés)", "عدد الأعوان", "salaries", ("EFF",), (),
                   unite="nb", note="Effectif publié par la société dans les notes de ses états financiers ; à "
                   "défaut, rapport annuel du Comité général des assurances (annexe « Principaux indicateurs du "
                   "secteur d'assurance par compagnie »)."),
        Indicateur("effectifs.croissance", "Évolution des effectifs", "تطور عدد الأعوان", "salaries", ("EFF",),
                   ("EFF_1",), moins=("EFF_1",)),
        Indicateur("masse_salariale", "Masse salariale (charges de personnel)", "كتلة الأجور (أعباء الأعوان)",
                   "salaries", ("PERS",), (), unite="dt",
                   note="Charges de personnel de l'exercice, notes des états financiers (note « Ventilation des "
                   "charges de personnel » ou charges par nature)."),
        Indicateur("cout_moyen_salarie", "Coût moyen par salarié", "متوسط الكلفة لكل عون", "salaries",
                   ("PERS",), ("EFF",), unite="dt", note="Charges de personnel / effectif de l'exercice."),
        Indicateur("part_personnel", "Charges de personnel / total des charges par nature",
                   "أعباء الأعوان / مجموع الأعباء حسب الطبيعة", "salaries", ("PERS",), ("CPN",),
                   note="Total des charges par nature imprimé dans les notes (tableau de passage aux charges par "
                   "destination) ; non disponible quand la société ne l'imprime pas."),
        Indicateur("primes_par_salarie", "Primes émises par employé", "الأقساط المصدرة لكل عون", "salaries",
                   ("CA",), ("EFF",), sens="up", unite="dt",
                   note="Primes émises (états financiers) / effectif du même exercice."),
        Indicateur("solvabilite", "Taux de couverture de la marge de solvabilité (estimation)",
                   "نسبة تغطية هامش الملاءة (تقدير)", "solvabilite", ("SOL.C",), ("SOL.E",), sens="up",
                   estimation=True, unite="%",
                   note="Estimation à partir des seuls comptes publiés : voir la méthode."),
        Indicateur("poids.vie", "Poids dans le portefeuille — Vie", "الوزن في المحفظة — الحياة", "parts", ("F.vie",),
                   ("F.total",), note="Primes de la société au rapport annuel de la FTUSA."),
        Indicateur("croissance.vie", "Croissance des primes — Vie", "نمو الأقساط — الحياة", "rentabilite",
                   ("F.vie",), ("F.vie_1",), moins=("F.vie_1",), sens="up",
                   note="Primes de la société au rapport annuel de la FTUSA."),
        Indicateur("combine.global", "Ratio combiné brut — Global", "النسبة المجمعة الخام — الإجمالي", "combine",
                   ("CS", "FG"), ("PA",), note="En assurance vie, la charge comprend la hausse des provisions des "
                   "assurés : ce ratio se lit surtout pour une société non-vie."),
        Indicateur("frais.global", "Taux de frais — Global", "نسبة المصاريف — الإجمالي", "combine", ("FG",), ("PA",),
                   sens="down", note="Frais d'exploitation et autres charges techniques, nets des autres produits "
                   "techniques, avant réassurance."),
        Indicateur("acquisition", "Frais d'acquisition / primes acquises", "مصاريف الاقتناء / الأقساط المكتسبة",
                   "combine", ("ACQ",), ("PA",), sens="down", note="CHNV41 + CHNV42 + CHV41 + CHV42, brut."),
        Indicateur("administration", "Frais d'administration / primes acquises", "مصاريف الإدارة / الأقساط المكتسبة",
                   "combine", ("ADM",), ("PA",), sens="down", note="CHNV43 + CHV43, brut."),
        Indicateur("solde_reass.global", "Solde de réassurance / primes acquises — Global",
                   "رصيد إعادة التأمين / الأقساط المكتسبة — الإجمالي", "cession", ("SREA",), ("PA",),
                   note="Non-vie et vie : résultat technique net moins résultat technique brut. Négatif : la "
                   "réassurance a coûté plus qu'elle n'a rendu dans l'exercice."),
        Indicateur("psap_pa", "Provisions pour sinistres à payer / primes acquises",
                   "مدخرات الحوادث تحت التسوية / الأقساط المكتسبة", "sp_brut", ("PSAP",), ("PA",),
                   note="Poste PA33 du passif, brut de réassurance. Plus il est élevé, plus les sinistres se règlent "
                   "longtemps après la prime (ou plus les provisions sont prudentes)."),
        Indicateur("creances_assures", "Créances d'assurance directe / primes émises",
                   "مستحقات التأمين المباشر / الأقساط المصدرة", "creances", ("CDI",), ("CA",), sens="down",
                   note="Poste AC61, net de provisions : primes à recouvrer auprès des assurés et des intermédiaires."),
        Indicateur("creances_reass", "Créances sur les réassureurs / fonds propres",
                   "المستحقات على معيدي التأمين / الأموال الذاتية", "creances", ("CRR",), ("CP", "RN"),
                   note="Poste AC62, net de provisions ; fonds propres avant affectation."),
        *(Indicateur(f"plac.{c}", f"Structure des placements — {fr}", f"هيكلة التوظيفات — {ar}", "placements", (k,),
                     ("PLAC",), note=f"Poste {ac} de l'actif / placements nets (AC3).")
          for c, k, ac, fr, ar in (
              ("immobilier", "PIMM", "AC31", "Immobilier", "العقارات"),
              ("participations", "PLIE", "AC32", "Entreprises liées et participations", "المؤسسات المرتبطة والمساهمات"),
              ("actions", "PACT", "AC331", "Actions et parts d'OPCVM", "الأسهم وحصص مؤسسات التوظيف الجماعي"),
              ("obligations", "POBL", "AC332", "Obligations et titres à revenu fixe",
               "الرقاع والأوراق ذات الدخل القار"),
              ("autres", "PAUT", "AC33 (reste) et AC34", "Autres placements (prêts, dépôts, créances)",
               "توظيفات أخرى"))),
        Indicateur("fp_bilan", "Fonds propres / total du bilan", "الأموال الذاتية / مجموع الموازنة", "solvabilite",
                   ("CP", "RN"), ("TA",), sens="up", note="Fonds propres avant affectation."),
        Indicateur("fp_capital", "Fonds propres / capital social", "الأموال الذاتية / رأس المال", "solvabilite",
                   ("CP", "RN"), ("CAP",), sens="up", unite="x",
                   note="Plus de 1 : la société a accumulé des réserves au-delà de son capital ; moins de 1 : des "
                   "pertes l'ont entamé."),
        Indicateur("pt_fp", "Provisions techniques / fonds propres", "المدخرات الفنية / الأموال الذاتية",
                   "solvabilite", ("PT",), ("CP", "RN"), unite="x",
                   note="Engagements envers les assurés portés par un dinar de fonds propres."),
    ]
    return out


INDICATEURS = _indicateurs()


def evaluer(ind: Indicateur, v: dict[str, Decimal]) -> Decimal | None:
    """Valeur de l'indicateur, ou None si un poste manque ou si le dénominateur n'est pas positif."""
    if any(k not in v for k in (*ind.num, *ind.den, *ind.moins, *ind.den_moins)):
        return None
    num = sum((v[k] for k in ind.num), Decimal(0)) - sum((v[k] for k in ind.moins), Decimal(0))
    if not ind.den:                    # valeur brute (effectif), pas un ratio
        return num
    den = (sum((v[k] for k in ind.den), Decimal(0)) - sum((v[k] for k in ind.den_moins), Decimal(0))) * ind.coef
    return num / den if den > 0 else None


TAKAFUL = frozenset({"c22", "c23", "c24"})  # Zitouna, Al Baraka, At-Takafulia (plan comptable NCT 43)
_NOTES = frozenset({"PERS", "CPN", "EFF", "EFF_1"})
_HORS_PLAN_TAKAFUL = frozenset({"RT", "ACQ", "ADM", "COMR", "SREA", "AIB", "ACEB"})


def sans_objet(ind: Indicateur, kind: str, v: dict[str, Decimal], takaful: bool = False,
               premier: bool = False) -> str | None:
    """Pourquoi un indicateur est sans valeur, quand la raison est connue. None : donnée non disponible.
    « activite » : la société n'exerce pas l'activité ; « calcul » : dénominateur nul ou négatif ; « regroupe » :
    branche réunie avec une autre dans l'annexe de la société ; « plan » : poste absent du plan comptable takaful ;
    « note » : poste que la société n'imprime pas dans ses notes ; « comptes » : états financiers non publiés."""
    cles = [k for k in (*ind.num, *ind.den, *ind.moins, *ind.den_moins) if not k.startswith("M.")]
    absents = {k for k in cles if k not in v}
    if absents and not any(k in v for k in ("TA", "PT", "PA", "CA")):
        return "comptes"
    for k in cles:
        nu = k.removeprefix("F.").removesuffix("_1").split(".")[0]
        if k in _POSTES_VIE or k.removesuffix("_1") == "F.vie":
            if kind in ("non_vie", "reassurance"):
                return "activite"
        elif nu in {b for b, *_ in BRANCHES}:
            if kind == "vie":
                return "activite"
            # le total FTUSA est publié sans cette branche : rien n'y est souscrit (COTUNACE : crédit seulement)
            if nu != "nv" and k.startswith("F.") and "F.total" in v and not v.get(f"F.{nu}"):
                return "activite"
            if nu != "nv" and f"{nu}.pa" not in v and "F.total" in v:
                # branche absente (ou nulle) des primes publiées par la FTUSA et du tableau par branche
                if not v.get(f"F.{nu}"):
                    return "activite"
                if "nv.pa" in v and not k.startswith("F."):
                    return "regroupe"
    # primes nulles : activité pas encore commencée, ou branche où la société n'a rien souscrit
    if ind.den and all(v.get(k) == 0 for k in ind.den):
        return "activite"
    if not absents:
        return "calcul"
    if premier and all(k.endswith("_1") for k in absents):
        return "calcul"  # premier exercice de la société : aucun exercice précédent à comparer
    if takaful and absents <= _HORS_PLAN_TAKAFUL:
        return "plan"
    return "note" if absents <= _NOTES else None


# --------------------------------------------------------------------------- solvabilité (estimation)

SOLVABILITE_METHODE = {
    "fr": [
        "Marge constituée (estimation) = capitaux propres avant résultat − actifs incorporels (art. 58 : après "
        "déduction des pertes et des actifs incorporels). Les plus-values de réévaluation et les autres éléments "
        "admis par le Comité général des assurances ne sont pas publiés : ils ne sont pas comptés.",
        "Exigence non-vie (art. 58 bis a) = le plus élevé de : 20 % des primes émises × max(50 %, primes retenues / "
        "primes émises) ; 25 % de la charge moyenne de sinistres des trois derniers exercices × max(50 %, sinistres "
        "retenus / sinistres bruts). Primes, primes cédées et charges de sinistres viennent de l'annexe 13 ; la "
        "méthode des sinistres n'est appliquée que si les trois exercices ont été lus (sinon : méthode des primes "
        "seule, signalée).",
        "Exigence vie (art. 58 bis b) = 4 % des provisions d'assurance vie (PA32) × max(85 %, provisions nettes de "
        "cession / provisions brutes, AC52). La part de 3 ‰ des capitaux sous risque n'est pas calculable (capitaux "
        "assurés non publiés) : l'exigence vie est donc sous-estimée de ce montant.",
        "Société mixte (art. 58 bis c) : somme des deux exigences. Groupe : somme des sociétés.",
    ],
    "ar": [
        "الهامش المكوَّن (تقدير) = الأموال الذاتية قبل النتيجة − الأصول غير المادية (الفصل 58). فوائض إعادة التقييم "
        "والعناصر الأخرى المقبولة من الهيئة العامة للتأمين غير منشورة فلا تُحتسب.",
        "المتطلب في غير الحياة (الفصل 58 مكرر أ) = الأعلى بين: 20 % من الأقساط المصدرة × أقصى(50 %، الأقساط المحتفظ "
        "بها / الأقساط المصدرة) و25 % من متوسط عبء الحوادث للسنوات الثلاث الأخيرة × أقصى(50 %، الحوادث المحتفظ بها / "
        "الحوادث الخام). تُطبق طريقة الحوادث فقط إذا قُرئت السنوات الثلاث.",
        "المتطلب في الحياة (الفصل 58 مكرر ب) = 4 % من مدخرات التأمين على الحياة × أقصى(85 %، المدخرات الصافية / "
        "الخام). جزء 3 ‰ من رؤوس الأموال المعرضة للخطر غير قابل للاحتساب لأنها غير منشورة.",
        "الشركة المختلطة: مجموع المتطلبين. المجمع: مجموع الشركات.",
    ],
    "source": "https://www.cga.gov.tn/fileadmin/contenus/pdf/Code_Assurance_Version_FR.pdf",
    "articles": "Code des assurances, articles 58 et 58 bis (loi n° 2002-37 du 1er avril 2002)",
}


def _solvabilite(kind: str, cur: dict[str, Decimal], series: dict[int, dict[str, Decimal]], year: int,
                 credit: bool, sans_pm: bool = False) -> tuple[dict[str, Decimal], dict[str, Any]] | None:
    """Marge constituée et exigence minimale estimées d'une société, ou None si un élément manque.
    `sans_pm` : le bilan imprime « zéro » en provisions d'assurance vie (GAT, Lloyd) : aucune exigence vie."""
    if "CP" not in cur or "AI" not in cur:
        return None
    info: dict[str, Any] = {}
    exig_nv = Decimal(0)
    if kind != "vie":
        pe, ced = cur.get("nv.pe"), cur.get("nv.ced")
        if pe is None or ced is None or pe <= 0:
            return None
        a = Decimal("0.2") * pe * max(Decimal("0.5"), (pe - ced) / pe)
        n = 7 if credit else 3
        years = [series.get(year - k, {}) for k in range(n)]
        b = None
        if all("nv.charges" in y and "nv.chc" in y for y in years):
            brut = sum((y["nv.charges"] for y in years), Decimal(0))
            net = brut - sum((y["nv.chc"] for y in years), Decimal(0))
            if brut > 0:
                b = Decimal("0.25") * brut / n * max(Decimal("0.5"), net / brut)
        exig_nv = max(a, b) if b is not None else a
        info["nv_primes"] = _q(a, "1")
        info["nv_sinistres"] = _q(b, "1") if b is not None else None
    exig_v = Decimal(0)
    if kind != "non_vie" and kind != "reassurance":
        pm = cur.get("PM", Decimal(0) if sans_pm else None)
        if pm is None:
            return None
        if pm > 0:
            pmc = cur.get("PMC")
            ratio = max(Decimal("0.85"), (pm - pmc) / pm) if pmc is not None and 0 <= pmc <= pm else Decimal(1)
            exig_v = Decimal("0.04") * pm * ratio
        info["vie"] = _q(exig_v, "1")
    total = exig_nv + exig_v
    if total <= 0:
        return None
    return {"SOL.C": cur["CP"] - cur["AI"], "SOL.E": total}, info


# --------------------------------------------------------------------------- lecture des sources


def _ef(store: Store) -> tuple[dict[int, dict[int, dict[str, Decimal]]], dict[tuple[int, int], dict[str, Any]]]:
    vals: dict[int, dict[int, dict[str, Decimal]]] = defaultdict(lambda: defaultdict(dict))
    src: dict[tuple[int, int], dict[str, Any]] = defaultdict(dict)
    rows = store.conn.execute(
        """SELECT o.company_id, o.periode, o.valeur, o.url_document, o.page_document, i.code
           FROM observations o JOIN indicators i ON i.id = o.indicator_id
           WHERE o.est_courante = 1 AND (i.code LIKE 'ef.%' OR i.code LIKE 'efn.%') AND o.company_id IS NOT NULL
             AND length(o.periode) = 4 AND CAST(o.periode AS INTEGER) >= ?""", (LECTURE_DEPUIS,)).fetchall()
    for r in rows:
        # notes des états financiers (effectif, charges de personnel) : clés préfixées « N. »
        code = r["code"]
        cid, y, k = int(r["company_id"]), int(r["periode"]), ("N." + code[4:] if code.startswith("efn.") else code[3:])
        vals[cid][y][k] = Decimal(r["valeur"])
        src[(cid, y)][k] = (r["url_document"], r["page_document"])
    return vals, src


def _annexes(store: Store) -> tuple[dict[int, dict[int, dict[str, Decimal]]], dict[tuple[int, int], tuple[str, int]]]:
    vals: dict[int, dict[int, dict[str, Decimal]]] = defaultdict(lambda: defaultdict(dict))
    src: dict[tuple[int, int], tuple[str, int]] = {}
    rows = store.conn.execute(
        """SELECT d.company_id, d.annee, d.url, d.page, b.branche, b.element, b.valeur
           FROM ef_branches b JOIN ef_branches_documents d USING (url)
           WHERE d.statut IN ('ok', 'partiel') AND d.company_id IS NOT NULL AND d.annee >= ?""",
        (LECTURE_DEPUIS,)).fetchall()
    for r in rows:
        cid, y = int(r["company_id"]), int(r["annee"])
        br = "nv" if r["branche"] == "total" else r["branche"]
        vals[cid][y][f"{br}.{r['element']}"] = Decimal(r["valeur"])
        src[(cid, y)] = (r["url"], r["page"])
    # sinistres cédés : lus directement (part des réassureurs dans les prestations payées et les charges de
    # provisions) ; à défaut, solde de réassurance + primes cédées − commissions reçues − intérêts servis
    for by_year in vals.values():
        for v in by_year.values():
            for b, *_ in BRANCHES:
                if f"{b}.chc" not in v and all(f"{b}.{k}" in v for k in ("sr", "ced", "com")):
                    v[f"{b}.chc"] = (v[f"{b}.sr"] + v[f"{b}.ced"] - v[f"{b}.com"]
                                     - v.get(f"{b}.cint", Decimal(0)))
    return vals, src


def _ftusa(store: Store) -> tuple[dict[int, dict[int, dict[str, Decimal]]], dict[int, dict[str, Decimal]],
                                  dict[int, tuple[str, int]]]:
    per: dict[int, dict[int, dict[str, Decimal]]] = defaultdict(lambda: defaultdict(dict))
    tot: dict[int, dict[str, Decimal]] = defaultdict(dict)
    src: dict[int, tuple[str, int]] = {}
    raw: dict[tuple[int | None, int], dict[str, Decimal]] = defaultdict(dict)
    for r in store.conn.execute("SELECT annee, company_id, cle, branche, valeur, url, page FROM secteur_branches "
                                "WHERE annee >= ?", (LECTURE_DEPUIS,)):
        cid = None if r["cle"] == "_total" else r["company_id"]
        if cid is None and r["cle"] != "_total":
            continue
        raw[(cid, int(r["annee"]))][r["branche"]] = Decimal(r["valeur"])
        src[int(r["annee"])] = (r["url"], r["page"])
    for (cid, y), v in raw.items():
        # sans prime vie au tableau de la FTUSA : zéro seulement si les autres rubriques redonnent exactement le
        # total de la société ; sinon le montant reste non disponible
        detail = sum((x for k, x in v.items() if not k.startswith("total")), Decimal(0))
        sans_vie = FTUSA_VIE not in v and FTUSA_TOTAL in v and abs(detail - v[FTUSA_TOTAL]) <= 2
        out: dict[str, Decimal] = {}
        for b, _, _, keys in BRANCHES:
            if keys and all(k in v for k in keys):
                out[f"F.{b}"] = sum((v[k] for k in keys), Decimal(0))
        if FTUSA_VIE in v:
            out["F.vie"] = v[FTUSA_VIE]
        if FTUSA_TOTAL in v:
            out["F.total"] = v[FTUSA_TOTAL]
            if FTUSA_VIE in v:
                out["F.nv"] = v[FTUSA_TOTAL] - v[FTUSA_VIE]
            elif sans_vie:
                out["F.nv"] = v[FTUSA_TOTAL]
        if cid is None:
            tot[y] = {f"M.{k}": x for k, x in out.items()}
        else:
            per[int(cid)][y] = out
    return per, tot, src


def _effectifs(companies: dict[int, dict[str, Any]]) \
        -> tuple[dict[int, dict[int, dict[str, Decimal]]], dict[int, dict[str, Decimal]], dict[int, tuple[str, int]]]:
    """Effectifs du rapport annuel du CGA (texte déjà archivé), contrôlés par le total publié."""
    par_cle = {c["cle"]: cid for cid, c in companies.items()}
    per: dict[int, dict[int, dict[str, Decimal]]] = defaultdict(dict)
    tot: dict[int, dict[str, Decimal]] = {}
    src: dict[int, tuple[str, int]] = {}
    for y, lec in effectifs_cga(config.RAPPORTS_DIR).items():
        if y < LECTURE_DEPUIS or not lec.effectifs or lec.total is None:
            continue
        for cle, n in lec.effectifs.items():
            if cle in par_cle:
                per[par_cle[cle]][y] = {"EFF": Decimal(n)}
        tot[y] = {"M.EFF": Decimal(lec.total)}
        src[y] = (lec.url, lec.page or 0)
    return per, tot, src


def _cp_avant_affectation(v: dict[str, Decimal]) -> None:
    """Capitaux propres avant affectation : capitaux propres avant résultat + résultat de l'exercice."""
    if "CP" in v and "RN" in v:
        v["CPA"] = v["CP"] + v["RN"]


# --------------------------------------------------------------------------- construction


def _exerce(kind: str, key: str) -> bool:
    """La société exerce-t-elle l'activité dont relève ce poste ? (sinon il vaut zéro dans un groupe)"""
    if key.removeprefix("F.").split(".")[0] in {b for b, *_ in BRANCHES}:
        return kind != "vie"
    if key in _POSTES_VIE or key == "F.vie":
        return kind not in ("non_vie", "reassurance")
    if key in _POSTES_NON_VIE:
        return kind != "vie"
    return True


def build_benchmark(store: Store) -> dict[str, Any]:
    # Réassureurs (Tunis Re) exclus : leurs acceptations ne se comparent pas aux comptes d'un assureur direct,
    # ni comme société ni dans les références du marché.
    companies = {int(r["id"]): dict(r) for r in store.conn.execute(
        "SELECT id, nom, cle, type, logo FROM companies WHERE (actif = 1 OR actif IS NULL) "
        "AND COALESCE(type, '') != 'reassurance'")}
    palette = couleurs(config.LOGOS_DIR, list(companies.values()))
    ef, ef_src = _ef(store)
    ax, ax_src = _annexes(store)
    ft, ft_tot, ft_src = _ftusa(store)
    eff, eff_tot, eff_src = _effectifs(companies)

    docs: list[str] = []
    doc_index: dict[str, int] = {}

    def doc(url: str) -> int:
        if url not in doc_index:
            doc_index[url] = len(docs)
            docs.append(url)
        return doc_index[url]

    # valeurs et sources de chaque société, exercice par exercice
    series: dict[int, dict[int, dict[str, Decimal]]] = {}
    sources: dict[int, dict[int, dict[str, list[Any]]]] = {}
    for cid, c in companies.items():
        kind = c["type"]
        years = set(ef.get(cid, {})) | set(ax.get(cid, {})) | set(ft.get(cid, {})) | set(eff.get(cid, {}))
        s: dict[int, dict[str, Decimal]] = {}
        sr: dict[int, dict[str, list[Any]]] = {}
        for y in sorted(years):
            v: dict[str, Decimal] = {}
            so: dict[str, list[Any]] = {}
            for k, x in ef.get(cid, {}).get(y, {}).items():
                v[k] = x
                u, p = ef_src[(cid, y)][k]
                so[k] = [doc(u), p]
            for k, x in ax.get(cid, {}).get(y, {}).items():
                v[k] = x
                u, p = ax_src[(cid, y)]
                so[k] = [doc(u), p]
            for k, x in ft.get(cid, {}).get(y, {}).items():
                v[k] = x
                u, p = ft_src[y]
                so[k] = [doc(u), p]
            for k, x in eff.get(cid, {}).get(y, {}).items():
                v[k] = x
                u, p = eff_src[y]
                so[k] = [doc(u), p]
            # effectif publié par la société dans ses états financiers : prioritaire sur celui du CGA (gardé à part)
            if "N.EFF" in v:
                if "EFF" in v:
                    v["EFF.CGA"], so["EFF.CGA"] = v["EFF"], so["EFF"]
                v["EFF"], so["EFF"] = v.pop("N.EFF"), so.pop("N.EFF")
            for k in ("PERS", "CPN"):
                if f"N.{k}" in v:
                    v[k], so[k] = v.pop(f"N.{k}"), so.pop(f"N.{k}")
            # société sans activité vie : postes vie nuls (et inversement pour les branches non-vie)
            if kind in ("non_vie", "reassurance"):
                for k in ("PAV", "CAV", "CSV"):
                    v.setdefault(k, Decimal(0))
            s[y] = v
            sr[y] = so
        series[cid] = s
        sources[cid] = sr

    # exercices précédents (comparaisons à N-1, moyennes) et estimation de solvabilité
    solva_info: dict[tuple[str, int], dict[str, Any]] = {}
    # provisions d'assurance vie imprimées à zéro au bilan de l'exercice, ou dans la colonne N-1 du bilan suivant
    zero_pm = {(r[0], r[1]) for r in store.conn.execute(
        "SELECT company_id, annee FROM ef_documents WHERE message LIKE '%(PA32) lu à 0%' AND company_id IS NOT NULL")}

    def complete(eid: str, kind: str, s: dict[int, dict[str, Decimal]], credit: bool) -> None:
        for y, v in s.items():
            prev = s.get(y - 1, {})
            for k in _PRECEDENTS:
                if k in prev:
                    v[f"{k}_1"] = prev[k]
            _cp_avant_affectation(v)
            # activité non exercée : ses primes et sinistres nets valent zéro (S/P net global)
            for k in ("PAVN", "CSVN", "PBV", "PBVN", "PANN", "CSNN"):
                if not _exerce(kind, k) and k not in v:
                    v[k] = Decimal(0)
            if ft_tot.get(y):
                v.update(ft_tot[y])
            if eff_tot.get(y):
                v.update(eff_tot[y])
            sol = _solvabilite(kind, v, s, y, credit, not {(cid, y), (cid, y + 1)}.isdisjoint(zero_pm))
            if sol is not None:
                v.update(sol[0])
                solva_info[(eid, y)] = sol[1]

    for cid, c in companies.items():
        complete(f"c{cid}", c["type"], series[cid], c["cle"] == "COTUNACE")

    # groupes : somme des sociétés (poste retenu si chaque société qui exerce l'activité le publie)
    group_series: dict[str, dict[int, dict[str, Decimal]]] = {}
    group_sources: dict[str, dict[int, dict[str, list[Any]]]] = {}
    for gid, _, _, members in GROUPES:
        members = [m for m in members if m in companies]
        years = set().union(*(series[m].keys() for m in members))
        gs: dict[int, dict[str, Decimal]] = {}
        gsrc: dict[int, dict[str, list[Any]]] = {}
        for y in years:
            keys = set().union(*(series[m].get(y, {}).keys() for m in members))
            keys = {k for k in keys if not k.startswith("M.") and not k.endswith("_1") and not k.startswith("SOL.")
                    and k != "CPA"}
            gv: dict[str, Decimal] = {}
            gso: dict[str, list[Any]] = {}
            for k in sorted(keys):
                total = Decimal(0)
                parts: list[Any] = []
                ok = True
                for m in members:
                    mv = series[m].get(y, {})
                    if k in mv:
                        total += mv[k]
                        parts.append(sources[m].get(y, {}).get(k))
                    elif _exerce(companies[m]["type"], k):
                        ok = False
                        break
                if ok:
                    gv[k] = total
                    gso[k] = [p for p in parts if p]
            gs[y] = gv
            gsrc[y] = gso
        group_series[gid] = gs
        group_sources[gid] = gsrc
        # solvabilité du groupe : somme des sociétés (chacune doit être estimable)
        for y in years:
            mem = [series[m].get(y, {}) for m in members]
            if all("SOL.C" in mv for mv in mem):
                gs[y]["SOL.C"] = sum((mv["SOL.C"] for mv in mem), Decimal(0))
                gs[y]["SOL.E"] = sum((mv["SOL.E"] for mv in mem), Decimal(0))
                solva_info[(gid, y)] = {"societes": [f"c{m}" for m in members]}
        for y, v in gs.items():
            prev = gs.get(y - 1, {})
            for k in _PRECEDENTS:
                if k in prev:
                    v[f"{k}_1"] = prev[k]
            _cp_avant_affectation(v)
            if ft_tot.get(y):
                v.update(ft_tot[y])
            if eff_tot.get(y):
                v.update(eff_tot[y])

    def export_series(eid: str, kind: str, s: dict[int, dict[str, Decimal]],
                      src: dict[int, dict[str, list[Any]]]) -> dict[str, Any]:
        out: dict[str, Any] = {}
        for y in sorted(s):
            if y < DEPUIS:
                continue
            v = s[y]
            ratios = {ind.code: _q(r) for ind in INDICATEURS if (r := evaluer(ind, v)) is not None}
            premier = y > DEPUIS and y - 1 not in s
            so = {ind.code: pourquoi for ind in INDICATEURS
                  if ind.code not in ratios and (pourquoi := sans_objet(ind, kind, v, eid in TAKAFUL, premier))}
            out[str(y)] = {
                "v": {k: str(x) for k, x in sorted(v.items()) if not k.startswith("M.")},
                "ratios": ratios,
                "sans_objet": so,
                "src": src.get(y, {}),
                **({"solvabilite": solva_info[(eid, y)]} if (eid, y) in solva_info else {}),
            }
        return out

    entites = []
    for cid, c in sorted(companies.items()):
        entites.append({"id": f"c{cid}", "type": "societe", "company_id": cid, "categorie": c["type"],
                        "nom": c["nom"], "cle": c["cle"], "membres": [cid], "couleur": palette.get(str(cid)),
                        "annees": export_series(f"c{cid}", c["type"], series[cid], sources[cid])})
    for gid, fr, ar, members in GROUPES:
        # couleur du groupe : celle de la société mère (premier membre)
        entites.append({"id": gid, "type": "groupe", "categorie": "groupe", "nom": fr, "nom_ar": ar,
                        "membres": [m for m in members if m in companies],
                        "couleur": palette.get(str(members[0])),
                        "annees": export_series(gid, "groupe", group_series[gid], group_sources[gid])})

    annees = sorted({int(y) for e in entites for y in e["annees"]})
    marche = {str(y): {k: str(x) for k, x in {**ft_tot.get(y, {}), **eff_tot.get(y, {})}.items()}
              for y in sorted(set(ft_tot) | set(eff_tot)) if y >= DEPUIS}
    libelles = {k: {"fr": fr, "ar": ar} for k, (fr, ar, _) in POSTES.items()}
    for b, bfr, bar, _ in BRANCHES:
        for el, (fr, ar) in LIBELLES_PUBLIES.items():
            libelles[f"{b}.{el}"] = {"fr": f"{fr} — {bfr}", "ar": f"{ar} — {bar}"}
        libelles[f"{b}.chc"] = {"fr": f"Charges de sinistres cédées — {bfr}", "ar": f"عبء الحوادث المسند — {bar}"}
        libelles[f"F.{b}"] = {"fr": f"Primes FTUSA — {bfr}", "ar": f"أقساط FTUSA — {bar}"}
    libelles["F.vie"] = {"fr": "Primes FTUSA — Vie", "ar": "أقساط FTUSA — الحياة"}
    libelles["F.total"] = {"fr": "Primes FTUSA — Total", "ar": "أقساط FTUSA — المجموع"}
    libelles["EFF"] = {"fr": "Effectif (publié par la société, sinon CGA)",
                       "ar": "عدد الأعوان (المنشور من الشركة، وإلا الهيئة العامة للتأمين)"}
    libelles["EFF.CGA"] = {"fr": "Effectif selon le CGA", "ar": "عدد الأعوان حسب الهيئة العامة للتأمين"}
    libelles["PERS"] = {"fr": "Charges de personnel", "ar": "أعباء الأعوان"}
    libelles["CPN"] = {"fr": "Total des charges par nature", "ar": "مجموع الأعباء حسب الطبيعة"}
    libelles["CPA"] = {"fr": "Capitaux propres avant affectation (avant résultat + résultat de l'exercice)",
                       "ar": "الأموال الذاتية قبل التخصيص"}
    libelles["SOL.C"] = {"fr": "Marge de solvabilité constituée (estimation)", "ar": "هامش الملاءة المكوَّن (تقدير)"}
    libelles["SOL.E"] = {"fr": "Marge de solvabilité minimale (estimation)", "ar": "هامش الملاءة الأدنى (تقدير)"}
    return {
        "depuis": DEPUIS,
        "annees": annees,
        "branches": [{"code": b, "fr": fr, "ar": ar} for b, fr, ar, _ in BRANCHES],
        "indicateurs": [{"code": i.code, "fr": i.fr, "ar": i.ar, "section": i.section, "num": list(i.num),
                         "den": list(i.den), "moins": list(i.moins), "den_moins": list(i.den_moins),
                         "coef": str(i.coef), "sens": i.sens, "unite": i.unite, "estimation": i.estimation,
                         "note": i.note} for i in INDICATEURS],
        "libelles": libelles,
        "solvabilite_methode": SOLVABILITE_METHODE,
        "documents": docs,
        "marche": marche,
        "entites": entites,
        "couleurs_methode": "Couleur dominante du logo officiel (pixels colorés, hors blanc, noir et gris) et, quand "
                            "le logo en porte une, couleur secondaire de teinte nettement différente (au moins 45° "
                            "d'écart, au moins 6 % des pixels colorés) ; chacune ajustée pour un contraste d'au moins "
                            "4,5:1 sur le fond sombre et sur le fond clair du site.",
        "note": "Groupes : vision consolidée sans élimination (somme des comptes publiés des sociétés). Un poste "
                "manquant chez une société du groupe rend le poste du groupe non disponible.",
    }
