import type { SiteLocale } from "./format";
import { vieBranchEn, vieEn } from "./i18n-branch-en";
import { getSanteDict, type BranchDict } from "./i18n-sante";
import type { LifeField } from "./life-branch";

const fr = {
  title: "Assurance vie",
  intro: "Contrats en cas de vie, de décès, mixtes, de capitalisation et en unités de compte. Primes, prestations, provision mathématique, frais et résultat depuis {from}, d'après le chapitre vie des rapports annuels de la FTUSA, complétés par le CGA (statistiques du marché) et les états financiers déposés au CMF (ratios par société).",
  kpi: {
    primes: "Primes émises {y}", primesSub: "{g} % sur un an",
    part: "Part dans le chiffre d'affaires {y}", partSub: "vie / affaires directes toutes branches",
    pm: "Provision mathématique {y}", pmSub: "engagements envers les assurés ; {g} % sur un an",
    paid: "Prestations payées {y}", paidSub: "sinistres payés et capitaux échus",
    frais: "Frais de gestion {y}", fraisSub: "en % des primes émises",
    result: "Résultat technique {y}", resultSub: "soit {p} % des primes émises",
  },
  flows: {
    title: "Primes et prestations depuis {from}", sub: "Millions de dinars. Prestations : sinistres payés et capitaux échus.",
    primes: "Primes émises", paid: "Prestations payées",
    note: "Le montant des prestations dépend des contrats arrivés à échéance : en 2024, une seule société (ASTREE) a payé 163,7 MDT, contre 34,1 MDT en 2023 (rapport FTUSA 2025, p. 77).",
  },
  pm: { title: "Provision mathématique", sub: "Millions de dinars. C'est ce que les assureurs mettent de côté pour honorer les contrats en cours.", name: "Provision mathématique" },
  part: { title: "Part de la vie dans les affaires directes", sub: "Annexe par branche des rapports de la FTUSA ; un exercice sans annexe lisible reste vide.", name: "Part (%)" },
  frais: { title: "Frais de gestion rapportés aux primes", sub: "Frais d'acquisition et autres charges de gestion nettes, en % des primes émises.", name: "Frais / primes (%)" },
  result: {
    title: "Résultat technique et solde financier", sub: "Millions de dinars. Le solde financier (produits des placements) entre dans le résultat technique.",
    result: "Résultat technique", fin: "Solde financier",
  },
  rate: { title: "Résultat technique rapporté aux primes", sub: "En % des primes émises.", name: "Résultat / primes (%)" },
  tableTitle: "Toutes les valeurs, par exercice",
  fields: {
    primes_emises: "Primes émises (MDT)", prestations_payees: "Prestations payées (MDT)", variation_provision: "Variation de provision (MDT)",
    provision_mathematique: "Provision mathématique (MDT)", frais_gestion: "Frais de gestion (MDT)", solde_financier: "Solde financier (MDT)",
    resultat_technique: "Résultat technique (MDT)",
  } as Record<LifeField, string>,
  report: "Rapport FTUSA",
  revisions: {
    title: "Chiffres révisés par la FTUSA",
    sub: "Une édition ultérieure a changé la valeur de plus de 0,5 %. L'observatoire retient la plus récente.",
    field: "Donnée", first: "Première publication", kept: "Valeur retenue",
  },
  method: "Méthode",
  methodText: [
    "Chaque rapport annuel de la FTUSA donne trois exercices : la valeur retenue est celle de l'édition la plus récente, avec son numéro de page.",
    "Contrôles automatiques : les évolutions imprimées sont recalculées, et le compte d'exploitation de chaque édition doit tomber juste (souscription − frais + solde financier + réassurance = résultat technique).",
    "Un S/P n'a pas le même sens qu'en dommages : la charge comprend l'épargne mise en provision pour les assurés. Un rapport proche de 100 % ou plus n'indique donc pas une perte.",
    "Part, évolutions, concentration et rapports aux primes : calculs de l'observatoire.",
    "Les montants FTUSA, CGA et CMF ne se recoupent pas exactement : périmètres, dates d'arrêté et définitions diffèrent. Chaque graphique indique sa source.",
  ],
};
export type VieOwn = typeof fr;

const ar: VieOwn = {
  title: "التأمين على الحياة",
  intro: "عقود التأمين في حالة الحياة أو الوفاة والعقود المختلطة وعقود الرسملة والوحدات الحسابية. الأقساط والمنافع والمدخرات الرياضية والمصاريف والنتيجة منذ {from}، حسب فصل التأمين على الحياة في التقارير السنوية للجامعة التونسية لشركات التأمين، مع إحصائيات الهيئة العامة للتأمين والقوائم المالية المودعة لدى هيئة السوق المالية (النسب حسب الشركة).",
  kpi: {
    primes: "الأقساط الصادرة {y}", primesSub: "{g} % على سنة",
    part: "الحصة من رقم المعاملات {y}", partSub: "الحياة / العمليات المباشرة لكل الفروع",
    pm: "المدخرات الرياضية {y}", pmSub: "التزامات تجاه المؤمَّن لهم؛ {g} % على سنة",
    paid: "المنافع المدفوعة {y}", paidSub: "الحوادث المدفوعة ورؤوس الأموال المستحقة",
    frais: "مصاريف التصرف {y}", fraisSub: "بالنسبة المائوية من الأقساط الصادرة",
    result: "النتيجة الفنية {y}", resultSub: "أي {p} % من الأقساط الصادرة",
  },
  flows: {
    title: "الأقساط والمنافع منذ {from}", sub: "بملايين الدنانير. المنافع: الحوادث المدفوعة ورؤوس الأموال المستحقة.",
    primes: "الأقساط الصادرة", paid: "المنافع المدفوعة",
    note: "يرتبط مبلغ المنافع بالعقود التي حلّ أجلها: في سنة 2024 دفعت شركة واحدة (ASTREE) 163,7 م.د مقابل 34,1 م.د في سنة 2023 (تقرير الجامعة 2025، ص 77).",
  },
  pm: { title: "المدخرات الرياضية", sub: "بملايين الدنانير. هي ما تخصصه شركات التأمين للوفاء بالعقود الجارية.", name: "المدخرات الرياضية" },
  part: { title: "حصة الحياة من العمليات المباشرة", sub: "ملحق الفروع في تقارير الجامعة؛ تبقى السنة التي لا يوجد لها ملحق مقروء فارغة.", name: "الحصة (%)" },
  frais: { title: "مصاريف التصرف مقارنة بالأقساط", sub: "مصاريف الاقتناء وأعباء التصرف الأخرى الصافية، بالنسبة المائوية من الأقساط الصادرة.", name: "المصاريف / الأقساط (%)" },
  result: {
    title: "النتيجة الفنية والرصيد المالي", sub: "بملايين الدنانير. يدخل الرصيد المالي (إيرادات التوظيفات) في النتيجة الفنية.",
    result: "النتيجة الفنية", fin: "الرصيد المالي",
  },
  rate: { title: "النتيجة الفنية مقارنة بالأقساط", sub: "بالنسبة المائوية من الأقساط الصادرة.", name: "النتيجة / الأقساط (%)" },
  tableTitle: "كل القيم حسب السنة",
  fields: {
    primes_emises: "الأقساط الصادرة (م.د)", prestations_payees: "المنافع المدفوعة (م.د)", variation_provision: "تغيّر المدخرات (م.د)",
    provision_mathematique: "المدخرات الرياضية (م.د)", frais_gestion: "مصاريف التصرف (م.د)", solde_financier: "الرصيد المالي (م.د)",
    resultat_technique: "النتيجة الفنية (م.د)",
  },
  report: "تقرير الجامعة",
  revisions: {
    title: "أرقام راجعتها الجامعة",
    sub: "غيّرت طبعة لاحقة القيمة بأكثر من 0,5%. يعتمد المرصد أحدث قيمة.",
    field: "المعطى", first: "النشر الأول", kept: "القيمة المعتمدة",
  },
  method: "المنهجية",
  methodText: [
    "يقدم كل تقرير سنوي للجامعة ثلاث سنوات: القيمة المعتمدة هي قيمة أحدث طبعة، مع رقم صفحتها.",
    "مراقبة آلية: يعاد احتساب نسب التطور المطبوعة، ويجب أن يكون حساب الاستغلال في كل طبعة صحيحًا (رصيد الاكتتاب − المصاريف + الرصيد المالي + إعادة التأمين = النتيجة الفنية).",
    "لا تحمل نسبة الحوادث نفس المعنى كما في التأمين على الأضرار: تشمل الأعباء الادخار المخصص للمؤمَّن لهم. نسبة قريبة من 100% أو أكثر لا تعني إذن خسارة.",
    "الحصة والتطور والتركّز والنسب إلى الأقساط: حسابات المرصد.",
    "لا تتطابق مبالغ الجامعة والهيئة العامة للتأمين وهيئة السوق المالية تمامًا: يختلف النطاق وتاريخ الختم والتعريفات. يذكر كل رسم بياني مصدره.",
  ],
};

/** Sections communes : libellés propres à la vie (parts de marché, S/P qui comprend l'épargne mise en provision). */
function branchPart(l: SiteLocale): BranchDict {
  if (l === "en") return vieBranchEn;
  const s = getSanteDict(l);
  return l === "ar" ? {
    table: s.table, exportLabel: s.exportLabel, cga: { ...s.cga, ratioSub: "حساب المرصد على أساس المبالغ المدفوعة خلال السنة، دون احتساب الادخار المخصص في المدخرات." },
    shares: { ...s.shares, title: "الحصص السوقية في التأمين على الحياة سنة {y}", sub: "أقساط الحياة لكل شركة / أقساط الحياة في السوق (العمليات المباشرة، الجامعة)." },
    ratios: { ...s.ratios, title: "المنافع والمدخرات مقارنة بالأقساط حسب الشركة، {y}", sub: "الحسابات الفنية للتأمين على الحياة في القوائم المالية (هيئة السوق المالية).",
      spBrut: "(المنافع + تغيّر المدخرات) / الأقساط", spNet: "نفس النسبة صافية من إعادة التأمين",
      note: "تشمل الأعباء الادخار المخصص للمؤمَّن لهم: نسبة تفوق 100% لا تعني خسارة، لأن إيرادات التوظيفات تغذي هذه المدخرات أيضًا. الشركة التي لا تنشر التفصيل لا تظهر.",
      none: "لا توجد بعد سنة تنشر فيها شركات كافية الحساب الفني للتأمين على الحياة.", more: "كل نسب التأمين على الحياة، شركة بشركة، موجودة في صفحة المقارنة المرجعية." },
  } : {
    table: s.table, exportLabel: s.exportLabel, cga: { ...s.cga, ratioSub: "Calcul de l'observatoire, sur les montants payés dans l'année, sans l'épargne mise en provision." },
    shares: { ...s.shares, title: "Parts de marché de l'assurance vie en {y}", sub: "Primes vie de chaque société / primes vie du marché (affaires directes, FTUSA)." },
    ratios: { ...s.ratios, title: "Prestations et provisions rapportées aux primes, par société, {y}", sub: "Comptes techniques vie des états financiers (CMF).",
      spBrut: "(Prestations + variation des provisions) / primes", spNet: "Même rapport, net de réassurance",
      note: "La charge comprend l'épargne mise en provision pour les assurés : un rapport supérieur à 100 % n'indique pas une perte, car les produits des placements alimentent aussi ces provisions. Une société qui ne publie pas ce détail n'apparaît pas.",
      none: "Aucun exercice ne compte encore assez de sociétés publiant le compte technique vie.", more: "Tous les ratios de la vie, société par société, sont dans le Benchmark." },
  };
}

export const getVieDict = (l: SiteLocale): VieOwn & BranchDict => ({ ...(l === "en" ? vieEn : l === "ar" ? ar : fr), ...branchPart(l) });
