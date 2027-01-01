/**
 * Choix de la formule : un même ratio se calcule de plusieurs façons admises. Chaque choix remplace les postes de
 * l'indicateur, et tout le benchmark (compagnie, référence, rang, graphiques, exports) est recalculé avec les mêmes
 * montants publiés. La première option est celle de l'observatoire.
 */
import { evaluate, label, type AnneeEntite, type Benchmark, type Indicateur } from "./benchmark";
import type { SiteLocale } from "./format";

export const AXES = {
  vie: ["sans", "avec"],
  placements: ["nets", "bruts"],
  produits: ["solde", "nets", "bruts"],
  roe: ["moyen", "fin"],
  cession: ["acquises", "emises"],
} as const;
export type Axe = keyof typeof AXES;
export type Choix = { [A in Axe]: (typeof AXES)[A][number] };
export const AXE_IDS = Object.keys(AXES) as Axe[];
export const DEFAUT = Object.fromEntries(AXE_IDS.map((a) => [a, AXES[a][0]])) as Choix;
/** Indicateurs touchés par chaque choix ; le premier sert d'exemple à l'écran. */
export const TOUCHES: Record<Axe, string[]> = {
  vie: ["sp_net.vie", "sp_brut.vie", "sp_net.global", "sp_brut.global"],
  placements: ["rendement_plac", "plac_pt"],
  produits: ["rendement_plac"],
  roe: ["roe", "rentabilite_brute"],
  cession: ["cession.nv", "cession.auto", "cession.incendie", "cession.transport", "cession.sante", "cession.rds"],
};

export const isDefault = (c: Choix) => AXE_IDS.every((a) => c[a] === DEFAUT[a]);
/** Adresse : seulement les choix qui s'écartent des définitions de l'observatoire, « vie.avec,roe.fin ». */
export const ecrireChoix = (c: Choix) => AXE_IDS.filter((a) => c[a] !== DEFAUT[a]).map((a) => `${a}.${c[a]}`).join(",");
export function lireChoix(raw: string): Choix {
  const out: Record<string, string> = { ...DEFAUT };
  for (const x of raw.split(",")) {
    const [a, v] = x.split(".") as [Axe, string | undefined];
    if (Object.hasOwn(AXES, a) && v && (AXES[a] as readonly string[]).includes(v)) out[a] = v;
  }
  return out as Choix;
}

type Noms = Record<"avec" | "emises" | "roeFin" | "raiFin" | "plac" | "rendement" | "solde" | "produits" | "produitsNets" | "nets" | "bruts", string>;
const NOMS: Record<SiteLocale, Noms> = {
  fr: { avec: "participation comprise", emises: "sur primes émises", roeFin: "ROE (résultat net / capitaux propres de fin d'exercice)", raiFin: "Résultat avant impôt / capitaux propres de fin d'exercice", plac: "Placements bruts / provisions techniques brutes", rendement: "Rendement des placements", solde: "solde financier", produits: "produits bruts", produitsNets: "produits nets de charges", nets: "placements nets moyens", bruts: "placements bruts moyens" },
  ar: { avec: "مع المشاركة في الأرباح", emises: "من الأقساط المصدرة", roeFin: "مردودية الأموال الذاتية (النتيجة الصافية / الأموال الذاتية في نهاية السنة)", raiFin: "النتيجة قبل الضريبة / الأموال الذاتية في نهاية السنة", plac: "التوظيفات الخام / المدخرات الفنية الخام", rendement: "مردود التوظيفات", solde: "الرصيد المالي", produits: "الإيرادات الخام", produitsNets: "الإيرادات بعد طرح الأعباء", nets: "متوسط التوظيفات الصافية", bruts: "متوسط التوظيفات الخام" },
  en: { avec: "profit sharing included", emises: "on written premiums", roeFin: "ROE (net result / year-end equity)", raiFin: "Result before tax / year-end equity", plac: "Gross investments / gross technical provisions", rendement: "Investment yield", solde: "financial balance", produits: "gross income", produitsNets: "income net of expenses", nets: "average net investments", bruts: "average gross investments" },
};
const LANGUES: SiteLocale[] = ["fr", "ar", "en"];

/** Définition de l'indicateur selon le choix ; l'indicateur reçu, inchangé, s'il n'est pas concerné. */
export function definir(ind: Indicateur, c: Choix): Indicateur {
  const nom = (f: (n: Noms, l: SiteLocale) => string) => {
    const [fr, ar, en] = LANGUES.map((l) => f(NOMS[l], l)) as [string, string, string];
    return { fr, ar, en, note: null, variante: true };
  };
  // « S/P brut — Vie » garde sa branche : la précision vient avant le tiret, que les exports savent couper
  const precise = (k: "avec" | "emises") => nom((n, l) => { const [a, ...b] = label(ind, l).split(" — "); return [`${a} (${n[k]})`, ...b].join(" — "); });
  const code = ind.code;
  if (c.vie === "avec" && TOUCHES.vie.includes(code)) return { ...ind, ...precise("avec"), num: [...ind.num, code.startsWith("sp_net") ? "PBVN" : "PBV"] };
  if (c.cession === "emises" && code.startsWith("cession.")) return { ...ind, ...precise("emises"), den: [code.replace("cession.", "") + ".pe"] };
  if (c.roe === "fin" && TOUCHES.roe.includes(code)) return { ...ind, ...nom((n) => (code === "roe" ? n.roeFin : n.raiFin)), den: ["CP", "RN"], coef: 1 };
  if (code === "plac_pt" && c.placements === "bruts") return { ...ind, ...nom((n) => n.plac), num: ["PLACB"] };
  if (code === "rendement_plac" && (c.placements === "bruts" || c.produits !== "solde")) {
    const brut = c.placements === "bruts";
    return { ...ind, ...nom((n) => `${n.rendement} (${c.produits === "bruts" ? n.produits : c.produits === "nets" ? n.produitsNets : n.solde} / ${brut ? n.bruts : n.nets})`),
      num: [c.produits === "solde" ? "RPLAC" : "PPLAC"], moins: c.produits === "nets" ? ["CPLAC"] : [], den: brut ? ["PLACB", "PLACB_1"] : ["PLAC", "PLAC_1"] };
  }
  return ind;
}

/** Benchmark recalculé avec les définitions choisies. */
export function appliquer(b: Benchmark, c: Choix): Benchmark {
  if (isDefault(c)) return b;
  const indicateurs = b.indicateurs.map((i) => definir(i, c));
  const changes = indicateurs.filter((i) => i.variante);
  return {
    ...b, indicateurs,
    entites: b.entites.map((e) => ({
      ...e, annees: Object.fromEntries(Object.entries(e.annees).map(([y, a]): [string, AnneeEntite] => {
        const ratios = { ...a.ratios };
        for (const i of changes) {
          const v = evaluate(i, a.v);
          if (v === null) delete ratios[i.code]; else ratios[i.code] = v;
        }
        return [y, { ...a, ratios }];
      })),
    })),
  };
}

export interface FormulesDict {
  title: string; intro: string; default: string; changed: string; reset: string; example: string; same: string; why: string;
  axes: Record<Axe, { label: string; options: Record<string, string>; help: string }>;
}
export const FORMULES_TXT: Record<SiteLocale, FormulesDict> = {
  fr: {
    title: "Choix de la formule", intro: "Un rapport peut donner un autre chiffre pour le même ratio, sans erreur : la définition change. Choisissez la sienne, tout le benchmark se recalcule avec les mêmes montants publiés.",
    default: "Définitions de l'observatoire", changed: "{n} définition(s) modifiée(s)", reset: "Revenir aux définitions de l'observatoire", example: "{i}, {e} {y}", same: "sans changement", why: "Formule modifiée",
    axes: {
      vie: { label: "S/P vie", options: { sans: "Sans participation", avec: "Avec participation" }, help: "La participation aux bénéfices versée aux assurés vie est-elle comptée comme un sinistre ?" },
      placements: { label: "Montant des placements", options: { nets: "Nets", bruts: "Bruts" }, help: "Après ou avant les amortissements et provisions sur les placements." },
      produits: { label: "Revenu des placements", options: { solde: "Solde financier", nets: "Produits nets", bruts: "Produits bruts" }, help: "Produits nets : après les charges des placements. Solde financier : après les charges et la part des assurés." },
      roe: { label: "Capitaux propres du ROE", options: { moyen: "Moyenne de deux ans", fin: "Fin d'exercice" }, help: "La moyenne évite qu'une augmentation de capital en fin d'année fausse le taux." },
      cession: { label: "Base du taux de cession", options: { acquises: "Primes acquises", emises: "Primes émises" }, help: "Les primes émises comprennent la part qui couvre l'année suivante." },
    },
  },
  ar: {
    title: "اختيار الصيغة", intro: "قد يعطي تقرير آخر رقما مختلفا لنفس النسبة دون خطأ: التعريف هو الذي يتغير. اختر تعريفه، فتُحسب كل المقارنة من جديد بنفس المبالغ المنشورة.",
    default: "تعريفات المرصد", changed: "تعريفات معدّلة: {n}", reset: "العودة إلى تعريفات المرصد", example: "{i}، {e} {y}", same: "دون تغيير", why: "صيغة معدّلة",
    axes: {
      vie: { label: "نسبة الحوادث للحياة", options: { sans: "دون المشاركة في الأرباح", avec: "مع المشاركة في الأرباح" }, help: "هل تُحتسب الأرباح الموزعة على المؤمن لهم ضمن الحوادث؟" },
      placements: { label: "مبلغ التوظيفات", options: { nets: "صاف", bruts: "خام" }, help: "بعد أو قبل استهلاكات التوظيفات ومدخراتها." },
      produits: { label: "مداخيل التوظيفات", options: { solde: "الرصيد المالي", nets: "الإيرادات الصافية", bruts: "الإيرادات الخام" }, help: "الإيرادات الصافية: بعد أعباء التوظيفات. الرصيد المالي: بعد الأعباء وحصة المؤمن لهم." },
      roe: { label: "الأموال الذاتية للمردودية", options: { moyen: "معدل سنتين", fin: "نهاية السنة" }, help: "المعدل يتجنب أن يشوّه الترفيع في رأس المال آخر السنة النسبة." },
      cession: { label: "قاعدة نسبة الإسناد", options: { acquises: "الأقساط المكتسبة", emises: "الأقساط المصدرة" }, help: "الأقساط المصدرة تشمل الجزء الذي يغطي السنة الموالية." },
    },
  },
  en: {
    title: "Choice of formula", intro: "A report may give another figure for the same ratio without any mistake: the definition differs. Choose its definition and the whole benchmark is recalculated from the same published amounts.",
    default: "Observatory definitions", changed: "{n} definition(s) changed", reset: "Back to the observatory definitions", example: "{i}, {e} {y}", same: "no change", why: "Changed formula",
    axes: {
      vie: { label: "Life loss ratio", options: { sans: "Without profit sharing", avec: "With profit sharing" }, help: "Is the profit sharing credited to life policyholders counted as a claim?" },
      placements: { label: "Amount of investments", options: { nets: "Net", bruts: "Gross" }, help: "After or before depreciation and provisions on investments." },
      produits: { label: "Investment income", options: { solde: "Financial balance", nets: "Net income", bruts: "Gross income" }, help: "Net income: after investment expenses. Financial balance: after expenses and the policyholders' share." },
      roe: { label: "Equity used in the ROE", options: { moyen: "Two-year average", fin: "Year end" }, help: "The average prevents a capital increase late in the year from distorting the rate." },
      cession: { label: "Basis of the cession rate", options: { acquises: "Earned premiums", emises: "Written premiums" }, help: "Written premiums include the part that covers the following year." },
    },
  },
};
