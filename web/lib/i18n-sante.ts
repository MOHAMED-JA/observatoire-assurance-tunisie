import type { SiteLocale } from "./format";
import { santeEn } from "./i18n-branch-en";

const fr = {
  title: "Branche santé (groupe maladie)",
  intro: "L'assurance santé complémentaire, surtout des contrats de groupe souscrits par les entreprises pour leurs salariés, en complément de la CNAM. Tous les chiffres viennent des publications officielles déjà collectées par l'observatoire : FTUSA (primes par société), CGA (statistiques du marché) et états financiers déposés au CMF (comptes techniques par branche).",
  kpi: {
    primes: "Primes santé {y}",
    primesSub: "affaires directes, toutes sociétés (FTUSA)",
    part: "Part dans le chiffre d'affaires",
    partSub: "santé / affaires directes toutes branches, {y}",
    growth: "Évolution sur un an",
    growthSub: "{y} par rapport à {p}",
    sp: "S/P brut du marché {y}",
    spSub: "charges de sinistres / primes acquises, {n} sociétés (CMF)",
  },
  long: {
    title: "Primes santé du marché depuis {from}",
    sub: "Millions de dinars, et part de la santé dans les affaires directes (%).",
    primes: "Primes santé (MDT)",
    part: "Part dans les affaires directes (%)",
    missing: "Exercices sans données (annexe de la FTUSA absente ou illisible) : {list}. Ils restent vides, sans interpolation.",
  },
  cga: {
    title: "Primes, indemnisations et charges de la branche",
    sub: "Statistiques du marché publiées par le CGA, en millions de dinars.",
    primes: "Primes nettes",
    indemn: "Indemnisations réglées",
    charges: "Charges techniques",
    ratio: "Indemnisations réglées / primes (%)",
    ratioTitle: "Indemnisations réglées rapportées aux primes",
    ratioSub: "Calcul de l'observatoire, sur les montants payés dans l'année : ce n'est pas le S/P comptable (qui tient compte des provisions), présenté plus bas.",
  },
  shares: {
    title: "Parts de marché de la santé en {y}",
    sub: "Primes santé de chaque société / primes santé du marché (affaires directes, FTUSA).",
    company: "Société",
    primes: "Primes (MDT)",
    share: "Part (%)",
    prevShare: "Part {p} (%)",
    growth: "Évolution (%)",
    top3: "Trois premières sociétés",
    hhi: "Indice de concentration (HHI)",
    hhiNote: "HHI : somme des carrés des parts de marché (en %). Moins de 1 500 : marché peu concentré ; 1 500 à 2 500 : modérément concentré ; plus de 2 500 : très concentré.",
    deduite: "ligne reconstituée par différence (voir méthode)",
  },
  ratios: {
    title: "Rentabilité technique de la santé par société, {y}",
    sub: "Comptes techniques par branche des états financiers (CMF). Plus le S/P est bas, plus la branche est rentable avant frais.",
    spBrut: "S/P brut",
    spNet: "S/P net de réassurance",
    combine: "Ratio combiné brut",
    market: "Marché ({n} sociétés)",
    note: "S/P brut = charges de sinistres / primes acquises. Ratio combiné = (charges de sinistres + frais) / primes acquises ; au-dessus de 100 %, la branche perd de l'argent avant les produits financiers. Une société qui ne publie pas le détail par branche n'apparaît pas.",
    none: "Aucun exercice ne compte encore assez de sociétés publiant le compte technique de la santé.",
    more: "Tous les ratios de la santé, société par société, sont dans le Benchmark (branche « Santé »).",
  },
  table: "Voir les données",
  exportLabel: "Télécharger",
  method: "Méthode",
  methodText: [
    "Primes : affaires directes, hors acceptations (non ventilées par branche par la FTUSA).",
    "Les montants FTUSA, CGA et CMF ne se recoupent pas exactement : périmètres (affaires directes ou primes nettes), dates d'arrêté et définitions diffèrent. Chaque graphique indique sa source.",
    "Parts, évolutions, concentration et rapports indemnisations / primes : calculs de l'observatoire.",
  ],
};

type Dict = typeof fr;
export type SanteDict = Dict;
/** Libellés utilisés par les sections communes aux pages par branche. */
export type BranchDict = Pick<Dict, "cga" | "shares" | "ratios" | "table" | "exportLabel">;

const ar: Dict = {
  title: "فرع الصحة (المرض الجماعي)",
  intro: "التأمين الصحي التكميلي، ومعظمه عقود جماعية تكتتبها المؤسسات لفائدة أجرائها تكملةً للصندوق الوطني للتأمين على المرض. كل الأرقام مأخوذة من المنشورات الرسمية التي جمعها المرصد: الجامعة التونسية لشركات التأمين (الأقساط حسب الشركة)، والهيئة العامة للتأمين (إحصائيات السوق)، والقوائم المالية المودعة لدى هيئة السوق المالية (الحسابات الفنية حسب الفرع).",
  kpi: {
    primes: "أقساط الصحة {y}",
    primesSub: "العمليات المباشرة، كل الشركات (الجامعة)",
    part: "الحصة من رقم المعاملات",
    partSub: "الصحة / العمليات المباشرة لكل الفروع، {y}",
    growth: "التطور على سنة",
    growthSub: "{y} مقارنة بـ {p}",
    sp: "نسبة الحوادث الخام للسوق {y}",
    spSub: "أعباء الحوادث / الأقساط المكتسبة، {n} شركات (هيئة السوق المالية)",
  },
  long: {
    title: "أقساط الصحة في السوق منذ {from}",
    sub: "بملايين الدنانير، وحصة الصحة من العمليات المباشرة (%).",
    primes: "أقساط الصحة (م.د)",
    part: "الحصة من العمليات المباشرة (%)",
    missing: "سنوات بلا معطيات (ملحق الجامعة غير موجود أو غير مقروء): {list}. تبقى فارغة، دون استكمال تقديري.",
  },
  cga: {
    title: "أقساط الفرع وتعويضاته وأعباؤه",
    sub: "إحصائيات السوق التي تنشرها الهيئة العامة للتأمين، بملايين الدنانير.",
    primes: "الأقساط الصافية",
    indemn: "التعويضات المدفوعة",
    charges: "الأعباء الفنية",
    ratio: "التعويضات المدفوعة / الأقساط (%)",
    ratioTitle: "التعويضات المدفوعة مقارنة بالأقساط",
    ratioSub: "حساب المرصد على أساس المبالغ المدفوعة خلال السنة: ليست نسبة الحوادث المحاسبية (التي تأخذ المدخرات بعين الاعتبار)، والمعروضة أدناه.",
  },
  shares: {
    title: "الحصص السوقية في الصحة سنة {y}",
    sub: "أقساط الصحة لكل شركة / أقساط الصحة في السوق (العمليات المباشرة، الجامعة).",
    company: "الشركة",
    primes: "الأقساط (م.د)",
    share: "الحصة (%)",
    prevShare: "الحصة {p} (%)",
    growth: "التطور (%)",
    top3: "الشركات الثلاث الأولى",
    hhi: "مؤشر التركّز (HHI)",
    hhiNote: "مؤشر HHI: مجموع مربعات الحصص السوقية (بالنسبة المائوية). أقل من 1500: سوق قليلة التركّز؛ من 1500 إلى 2500: تركّز متوسط؛ أكثر من 2500: تركّز مرتفع.",
    deduite: "سطر أعيد احتسابه بالفارق (انظر المنهجية)",
  },
  ratios: {
    title: "المردودية الفنية لفرع الصحة حسب الشركة، {y}",
    sub: "الحسابات الفنية حسب الفرع في القوائم المالية (هيئة السوق المالية). كلما انخفضت نسبة الحوادث ارتفعت مردودية الفرع قبل المصاريف.",
    spBrut: "نسبة الحوادث الخام",
    spNet: "نسبة الحوادث الصافية من إعادة التأمين",
    combine: "النسبة المجمعة الخام",
    market: "السوق ({n} شركات)",
    note: "نسبة الحوادث الخام = أعباء الحوادث / الأقساط المكتسبة. النسبة المجمعة = (أعباء الحوادث + المصاريف) / الأقساط المكتسبة؛ فوق 100% يخسر الفرع قبل احتساب الإيرادات المالية. الشركة التي لا تنشر التفصيل حسب الفرع لا تظهر.",
    none: "لا توجد بعد سنة تنشر فيها شركات كافية الحساب الفني لفرع الصحة.",
    more: "كل نسب فرع الصحة، شركة بشركة، موجودة في صفحة المقارنة المرجعية (فرع « الصحة »).",
  },
  table: "عرض المعطيات",
  exportLabel: "تحميل",
  method: "المنهجية",
  methodText: [
    "الأقساط: العمليات المباشرة، دون القبول (الذي لا توزّعه الجامعة حسب الفرع).",
    "لا تتطابق مبالغ الجامعة والهيئة العامة للتأمين وهيئة السوق المالية تمامًا: يختلف النطاق (عمليات مباشرة أو أقساط صافية) وتاريخ الختم والتعريفات. يذكر كل رسم بياني مصدره.",
    "الحصص والتطور والتركّز ونسب التعويضات إلى الأقساط: حسابات المرصد.",
  ],
};

export const getSanteDict = (l: SiteLocale): Dict => (l === "en" ? santeEn : l === "ar" ? ar : fr);
