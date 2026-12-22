import type { SiteLocale } from "./format";
import { autoBranchEn, autoEn } from "./i18n-branch-en";
import type { AutoField } from "./auto-branch";
import { getSanteDict, type BranchDict } from "./i18n-sante";

const fr = {
  title: "Branche automobile",
  intro: "Première branche du marché tunisien par les primes, avec une assurance de responsabilité civile obligatoire. Primes, sinistres, frais, résultat, parc de véhicules et accidents depuis {from}, d'après le chapitre automobile des rapports annuels de la FTUSA, complétés par le CGA (statistiques du marché) et les états financiers déposés au CMF (ratios par société).",
  kpi: {
    primes: "Primes émises {y}", primesSub: "{g} % sur un an",
    part: "Part dans le chiffre d'affaires {y}", partSub: "automobile / affaires directes toutes branches",
    prime: "Prime moyenne par véhicule {y}", primeSub: "primes émises / parc de véhicules",
    sp: "S/P {y}", spSub: "charges de sinistres / primes acquises",
    combine: "S/P après frais de gestion {y}", combineSub: "au-dessus de 100 %, les primes ne couvrent pas sinistres et frais",
    result: "Résultat technique {y}", resultSub: "après solde financier et réassurance",
  },
  premiums: {
    title: "Primes et charges de sinistres depuis {from}", sub: "Millions de dinars.",
    earned: "Primes acquises", claims: "Charges de sinistres",
    partTitle: "Part de l'automobile dans les affaires directes", partSub: "Annexe par branche des rapports de la FTUSA ; un exercice sans annexe lisible reste vide.", part: "Part (%)",
  },
  tech: {
    title: "S/P et frais de gestion", sub: "En % des primes acquises. La ligne « après frais » additionne les deux : au-dessus de 100 %, la branche ne s'équilibre que par les produits financiers.",
    sp: "S/P", frais: "Frais de gestion", combine: "S/P après frais",
    resTitle: "Résultat technique de la branche", resSub: "Millions de dinars, après frais de gestion, solde financier et solde de réassurance.", res: "Résultat technique",
  },
  fleet: {
    title: "Parc de véhicules", sub: "Nombre de véhicules, selon le rapport de la FTUSA.", parc: "Parc de véhicules",
    primeTitle: "Prime moyenne par véhicule", primeSub: "Primes émises / parc, en dinars courants (non corrigés de l'inflation).", prime: "Prime moyenne (DT)",
  },
  road: {
    title: "Accidents de la route", sub: "Chiffres de l'Observatoire national de la sécurité routière (ONSR), repris par la FTUSA.",
    accidents: "Accidents", tues: "Tués", blesses: "Blessés",
    rateTitle: "Accidents rapportés au parc", rateSub: "Pour 10 000 véhicules du parc.", acc10k: "Accidents pour 10 000 véhicules", tues10k: "Tués pour 10 000 véhicules",
    note: "Ce sont les accidents recensés par l'ONSR, et non les sinistres déclarés aux assureurs.",
  },
  tableTitle: "Toutes les valeurs, par exercice",
  fields: {
    accidents: "Accidents", tues: "Tués", blesses: "Blessés", parc: "Parc de véhicules", primes_emises: "Primes émises (MDT)",
    primes_acquises: "Primes acquises (MDT)", sinistres_payes: "Sinistres payés (MDT)", variation_provision: "Variation de provision (MDT)",
    charges_sinistres: "Charges de sinistres (MDT)", frais_gestion: "Frais de gestion (MDT)", resultat_technique: "Résultat technique (MDT)",
  } as Record<AutoField, string>,
  report: "Rapport FTUSA",
  revisions: {
    title: "Chiffres révisés par la FTUSA",
    sub: "Une édition ultérieure a changé la valeur de plus de 0,5 %. L'observatoire retient la plus récente.",
    field: "Donnée", first: "Première publication", kept: "Valeur retenue",
  },
  method: "Méthode",
  methodText: [
    "Chaque rapport annuel de la FTUSA donne trois exercices : la valeur retenue est celle de l'édition la plus récente, avec son numéro de page.",
    "Contrôles automatiques : les évolutions imprimées sont recalculées, et les charges de sinistres doivent égaler sinistres payés + variation de provision. En 2018 et en 2022, le total imprimé dans certaines éditions ne respecte pas cette somme : la valeur gardée est celle d'une édition où le compte est juste.",
    "S/P, frais en % des primes, prime moyenne, part et taux pour 10 000 véhicules : calculs de l'observatoire.",
    "Les montants FTUSA, CGA et CMF ne se recoupent pas exactement : périmètres (affaires directes ou primes nettes), dates d'arrêté et définitions diffèrent. Chaque graphique indique sa source.",
  ],
};
export type AutoOwn = typeof fr;

const ar: AutoOwn = {
  title: "فرع تأمين السيارات",
  intro: "أول فروع السوق التونسية من حيث الأقساط، مع تأمين إجباري للمسؤولية المدنية. الأقساط والحوادث والمصاريف والنتيجة وأسطول العربات وحوادث المرور منذ {from}، حسب فصل السيارات في التقارير السنوية للجامعة التونسية لشركات التأمين، مع إحصائيات الهيئة العامة للتأمين والقوائم المالية المودعة لدى هيئة السوق المالية (النسب حسب الشركة).",
  kpi: {
    primes: "الأقساط الصادرة {y}", primesSub: "{g} % على سنة",
    part: "الحصة من رقم المعاملات {y}", partSub: "السيارات / العمليات المباشرة لكل الفروع",
    prime: "متوسط القسط لكل عربة {y}", primeSub: "الأقساط الصادرة / أسطول العربات",
    sp: "نسبة الحوادث {y}", spSub: "أعباء الحوادث / الأقساط المكتسبة",
    combine: "نسبة الحوادث بعد مصاريف التصرف {y}", combineSub: "فوق 100% لا تغطي الأقساط الحوادث والمصاريف",
    result: "النتيجة الفنية {y}", resultSub: "بعد الرصيد المالي وإعادة التأمين",
  },
  premiums: {
    title: "الأقساط وأعباء الحوادث منذ {from}", sub: "بملايين الدنانير.",
    earned: "الأقساط المكتسبة", claims: "أعباء الحوادث",
    partTitle: "حصة السيارات من العمليات المباشرة", partSub: "ملحق الفروع في تقارير الجامعة؛ تبقى السنة التي لا يوجد لها ملحق مقروء فارغة.", part: "الحصة (%)",
  },
  tech: {
    title: "نسبة الحوادث ومصاريف التصرف", sub: "بالنسبة المائوية من الأقساط المكتسبة. خط « بعد المصاريف » يجمع الاثنين: فوق 100% لا يتوازن الفرع إلا بالإيرادات المالية.",
    sp: "نسبة الحوادث", frais: "مصاريف التصرف", combine: "نسبة الحوادث بعد المصاريف",
    resTitle: "النتيجة الفنية للفرع", resSub: "بملايين الدنانير، بعد مصاريف التصرف والرصيد المالي ورصيد إعادة التأمين.", res: "النتيجة الفنية",
  },
  fleet: {
    title: "أسطول العربات", sub: "عدد العربات حسب تقرير الجامعة.", parc: "أسطول العربات",
    primeTitle: "متوسط القسط لكل عربة", primeSub: "الأقساط الصادرة / الأسطول، بالدينار الجاري (دون تصحيح التضخم).", prime: "متوسط القسط (د.ت)",
  },
  road: {
    title: "حوادث المرور", sub: "أرقام المرصد الوطني لسلامة المرور كما أوردتها الجامعة.",
    accidents: "الحوادث", tues: "القتلى", blesses: "الجرحى",
    rateTitle: "الحوادث مقارنة بالأسطول", rateSub: "لكل 10000 عربة من الأسطول.", acc10k: "الحوادث لكل 10000 عربة", tues10k: "القتلى لكل 10000 عربة",
    note: "هذه هي الحوادث التي أحصاها المرصد الوطني لسلامة المرور، وليست الحوادث المصرّح بها لدى شركات التأمين.",
  },
  tableTitle: "كل القيم حسب السنة",
  fields: {
    accidents: "الحوادث", tues: "القتلى", blesses: "الجرحى", parc: "أسطول العربات", primes_emises: "الأقساط الصادرة (م.د)",
    primes_acquises: "الأقساط المكتسبة (م.د)", sinistres_payes: "الحوادث المدفوعة (م.د)", variation_provision: "تغيّر المدخرات (م.د)",
    charges_sinistres: "أعباء الحوادث (م.د)", frais_gestion: "مصاريف التصرف (م.د)", resultat_technique: "النتيجة الفنية (م.د)",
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
    "مراقبة آلية: يعاد احتساب نسب التطور المطبوعة، ويجب أن تساوي أعباء الحوادث مجموع الحوادث المدفوعة وتغيّر المدخرات. في سنتي 2018 و2022 لا يحترم المجموع المطبوع في بعض الطبعات هذه القاعدة: القيمة المعتمدة هي قيمة طبعة يكون فيها الحساب صحيحًا.",
    "نسبة الحوادث والمصاريف بالنسبة المائوية ومتوسط القسط والحصة والمعدلات لكل 10000 عربة: حسابات المرصد.",
    "لا تتطابق مبالغ الجامعة والهيئة العامة للتأمين وهيئة السوق المالية تمامًا: يختلف النطاق (عمليات مباشرة أو أقساط صافية) وتاريخ الختم والتعريفات. يذكر كل رسم بياني مصدره.",
  ],
};

/** Sections communes : mêmes libellés que la santé, sauf ceux qui nomment la branche. */
function branchPart(l: SiteLocale): BranchDict {
  if (l === "en") return autoBranchEn;
  const s = getSanteDict(l);
  return l === "ar" ? {
    table: s.table, exportLabel: s.exportLabel, cga: s.cga,
    shares: { ...s.shares, title: "الحصص السوقية في تأمين السيارات سنة {y}", sub: "أقساط السيارات لكل شركة / أقساط السيارات في السوق (العمليات المباشرة، الجامعة)." },
    ratios: { ...s.ratios, title: "المردودية الفنية لفرع السيارات حسب الشركة، {y}", none: "لا توجد بعد سنة تنشر فيها شركات كافية الحساب الفني لفرع السيارات.",
      more: "كل نسب فرع السيارات، شركة بشركة، موجودة في صفحة المقارنة المرجعية." },
  } : {
    table: s.table, exportLabel: s.exportLabel, cga: s.cga,
    shares: { ...s.shares, title: "Parts de marché de l'automobile en {y}", sub: "Primes automobile de chaque société / primes automobile du marché (affaires directes, FTUSA)." },
    ratios: { ...s.ratios, title: "Rentabilité technique de l'automobile par société, {y}", none: "Aucun exercice ne compte encore assez de sociétés publiant le compte technique de l'automobile.",
      more: "Tous les ratios de l'automobile, société par société, sont dans le Benchmark." },
  };
}

export const getAutoDict = (l: SiteLocale): AutoOwn & BranchDict => ({ ...(l === "en" ? autoEn : l === "ar" ? ar : fr), ...branchPart(l) });
