import type { SiteLocale } from "./format";
import type { RecordGroupe, RecordId } from "./records";

/** `t` : titre ; `u` : unité (m = millions de dinars, p = %, pt = points de part, n = exercices, i = indice, b = brut) ; `e` : explication en une phrase. */
type Texte = { t: string; e: string };
interface Dict { titre: string; intro: string; groupes: Record<RecordGroupe, string>; r: Record<RecordId, Texte>; en: string; deA: string; nouveau: string; calcule: string; publie: string; points: string; page: string; hausses: string; exercices: string; regle: string }

const fr: Dict = {
  titre: "Les records du secteur", intro: "Les plus fortes valeurs de tout l'historique publié. Elles sont recherchées à nouveau à chaque nouveau rapport.",
  groupes: { marche: "Le marché", compagnies: "Les compagnies", branches: "Les branches" }, en: "en {y}", deA: "de {f} à {y}", nouveau: "Record du dernier exercice", calcule: "Calculé à partir de :", publie: "Source :", points: "points", page: "p.", hausses: "hausses de suite", exercices: "exercices",
  regle: "Une évolution sur un an compare deux exercices qui se suivent. Si le classement d'une année n'a pas été publié ou contrôlé, cette évolution n'est pas calculée. Une série compte les exercices publiés. Pour éviter les pourcentages trompeurs, la compagnie devait détenir au moins {a} % du marché l'année d'avant, et la branche encaisser au moins {b}.",
  r: {
    primes: { t: "Le plus de primes émises", e: "Total des primes des compagnies du classement de la FTUSA." }, hausse: { t: "Plus forte hausse des primes", e: "Évolution du total sur un an." }, creux: { t: "Plus faible hausse des primes", e: "L'année la plus lente parmi celles que l'on peut comparer." },
    serie: { t: "Plus longue série de hausses", e: "Le total des primes a augmenté à chaque exercice publié." }, penetration: { t: "Plus forte place dans l'économie", e: "Primes rapportées au PIB, selon la FTUSA." }, concurrence: { t: "Marché le plus partagé", e: "Indice HHI le plus bas : les primes sont réparties entre plus de compagnies." },
    cieHausse: { t: "Plus forte hausse d'une compagnie", e: "Évolution de ses primes sur un an." }, ciePart: { t: "Plus fort gain de part de marché", e: "Points gagnés en un an." }, cieSerie: { t: "Plus longue série de hausses d'une compagnie", e: "Ses primes ont augmenté à chaque exercice publié." }, cieTete: { t: "Le plus longtemps première", e: "Première compagnie par les primes, exercices publiés de suite." }, cieBenefice: { t: "Plus gros bénéfice annuel", e: "Résultat net lu dans les états financiers déposés au CMF." },
    brHausse: { t: "Plus forte hausse d'une branche", e: "Évolution de ses primes sur un an." }, brSerie: { t: "Plus longue série de hausses d'une branche", e: "Ses primes ont augmenté à chaque exercice publié." }, autoSp: { t: "Automobile : sinistres les plus légers", e: "Charge des sinistres rapportée aux primes acquises." }, autoResultat: { t: "Automobile : meilleur résultat", e: "Résultat technique de la branche." }, autoTues: { t: "Route : le moins de morts par véhicule", e: "Personnes tuées pour 10 000 véhicules du parc." }, vieResultat: { t: "Vie : meilleur résultat", e: "Résultat technique de la branche." },
  },
};
const ar: Dict = {
  titre: "الأرقام القياسية للقطاع", intro: "أعلى القيم في كامل السلسلة المنشورة. يُعاد البحث عنها مع كل تقرير جديد.",
  groupes: { marche: "السوق", compagnies: "الشركات", branches: "الفروع" }, en: "سنة {y}", deA: "من {f} إلى {y}", nouveau: "رقم قياسي للسنة الأخيرة", calcule: "محسوب من:", publie: "المصدر:", points: "نقطة", page: "صفحة", hausses: "ارتفاعا متتاليا", exercices: "سنة مالية",
  regle: "يقارن التطور السنوي بين سنتين متتاليتين. إذا لم يُنشر ترتيب سنة ما أو لم تتم مراقبته، فلا يُحسب التطور. وتُحسب السلسلة بالسنوات المنشورة. لتفادي النسب المضللة، يُشترط أن تملك الشركة {a} % على الأقل من السوق في السنة السابقة، وأن لا تقل أقساط الفرع عن {b}.",
  r: {
    primes: { t: "أكبر مبلغ للأقساط الصادرة", e: "مجموع أقساط الشركات في ترتيب الجامعة التونسية لشركات التأمين." }, hausse: { t: "أقوى ارتفاع للأقساط", e: "تطور المجموع في سنة واحدة." }, creux: { t: "أضعف ارتفاع للأقساط", e: "أبطأ سنة بين السنوات القابلة للمقارنة." },
    serie: { t: "أطول سلسلة ارتفاعات", e: "ارتفع مجموع الأقساط في كل سنة منشورة." }, penetration: { t: "أكبر مكانة في الاقتصاد", e: "الأقساط مقارنة بالناتج المحلي الإجمالي حسب الجامعة." }, concurrence: { t: "السوق الأكثر توزعا", e: "أدنى مؤشر HHI: تتوزع الأقساط على عدد أكبر من الشركات." },
    cieHausse: { t: "أقوى ارتفاع لشركة", e: "تطور أقساطها في سنة واحدة." }, ciePart: { t: "أكبر كسب في حصة السوق", e: "نقاط مكتسبة في سنة واحدة." }, cieSerie: { t: "أطول سلسلة ارتفاعات لشركة", e: "ارتفعت أقساطها في كل سنة منشورة." }, cieTete: { t: "أطول مدة في المرتبة الأولى", e: "الأولى من حيث الأقساط في سنوات منشورة متتالية." }, cieBenefice: { t: "أكبر ربح سنوي", e: "النتيجة الصافية من القوائم المالية المودعة لدى هيئة السوق المالية." },
    brHausse: { t: "أقوى ارتفاع لفرع", e: "تطور أقساطه في سنة واحدة." }, brSerie: { t: "أطول سلسلة ارتفاعات لفرع", e: "ارتفعت أقساطه في كل سنة منشورة." }, autoSp: { t: "السيارات: أخف كلفة حوادث", e: "كلفة الحوادث مقارنة بالأقساط المكتسبة." }, autoResultat: { t: "السيارات: أفضل نتيجة", e: "النتيجة الفنية للفرع." }, autoTues: { t: "الطريق: أقل عدد قتلى نسبة إلى العربات", e: "عدد القتلى لكل 10000 عربة من الأسطول." }, vieResultat: { t: "الحياة: أفضل نتيجة", e: "النتيجة الفنية للفرع." },
  },
};
const en: Dict = {
  titre: "Sector records", intro: "The strongest values in the whole published history. They are searched again with each new report.",
  groupes: { marche: "The market", compagnies: "Companies", branches: "Lines of business" }, en: "in {y}", deA: "from {f} to {y}", nouveau: "Set in the latest year", calcule: "Calculated from:", publie: "Source:", points: "points", page: "p.", hausses: "increases in a row", exercices: "financial years",
  regle: "A one-year change compares two consecutive years. If a year's ranking was not published or checked, that change is not calculated. A streak counts published years. To avoid misleading percentages, the company had to hold at least {a}% of the market the year before, and the line to write at least {b}.",
  r: {
    primes: { t: "Highest written premiums", e: "Total premiums of the companies in the FTUSA ranking." }, hausse: { t: "Strongest premium growth", e: "Change in the total over one year." }, creux: { t: "Weakest premium growth", e: "The slowest year among those that can be compared." },
    serie: { t: "Longest run of increases", e: "Total premiums rose in every published year." }, penetration: { t: "Largest place in the economy", e: "Premiums as a share of GDP, according to FTUSA." }, concurrence: { t: "Most evenly shared market", e: "Lowest HHI index: premiums are spread over more companies." },
    cieHausse: { t: "Strongest growth of a company", e: "Change in its premiums over one year." }, ciePart: { t: "Largest gain in market share", e: "Points gained in one year." }, cieSerie: { t: "Longest run of increases for a company", e: "Its premiums rose in every published year." }, cieTete: { t: "Longest time in first place", e: "Largest company by premiums, published years in a row." }, cieBenefice: { t: "Largest annual profit", e: "Net result read in the financial statements filed with the CMF." },
    brHausse: { t: "Strongest growth of a line", e: "Change in its premiums over one year." }, brSerie: { t: "Longest run of increases for a line", e: "Its premiums rose in every published year." }, autoSp: { t: "Motor: lightest claims", e: "Claims incurred against earned premiums." }, autoResultat: { t: "Motor: best result", e: "Technical result of the line." }, autoTues: { t: "Roads: fewest deaths per vehicle", e: "People killed per 10,000 vehicles on the road." }, vieResultat: { t: "Life: best result", e: "Technical result of the line." },
  },
};
export const getRecordsDict = (l: SiteLocale): Dict => (l === "ar" ? ar : l === "en" ? en : fr);
