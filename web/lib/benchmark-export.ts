/**
 * Exports du benchmark au plan des fichiers de référence : présentation PowerPoint (comptes techniques par branche,
 * classement, S/P brut et net, placements, rentabilité, IS, résultat technique, effectifs, créances, actifs, points
 * d'attention) et classeur Excel (mêmes feuilles). Tout est fabriqué dans le navigateur à partir des chiffres de la
 * page, aux couleurs de la compagnie choisie, en thème sombre ou clair, en français, en arabe ou en anglais (textes anglais : benchmark-export-en.ts).
 * Une valeur absente reste « ND » (non disponible) : rien n'est estimé, sauf la marge de solvabilité (signalée).
 */
import {
  aggregate, attentionPoints, gap, inkOn, label, unitFormat, valueOf, type Benchmark, type Entite, type Indicateur,
} from "./benchmark";
import { cessionsOf } from "./benchmark-cession";
import { exportEn } from "./benchmark-export-en";
import { fmtNumber, pctSign, type SiteLocale } from "./format";
import { getBenchDict } from "./i18n-benchmark";
import { benchBranchEn, SOLV_EN } from "./i18n-benchmark-en";
import { conformXlsx, MIME } from "./selection-export";

export type Theme = "sombre" | "clair";
export type Fmt = "mdt" | "pct" | "x" | "rank" | "nb" | "kdt";

/** Format d'export d'un indicateur selon son unité (effectif : nombre ; montant par employé : milliers de DT). */
export const fmtOfUnit = (u: Indicateur["unite"]): Fmt => (u === "x" ? "x" : u === "nb" ? "nb" : u === "dt" ? "kdt" : "pct");

export interface Row {
  label: string;
  cells: (number | null)[];
  fmt: Fmt;
  /** Format propre à chaque cellule (tableau qui mêle des unités) ; sinon `fmt`. */
  cellFmt?: Fmt[];
  /** Sens favorable, pour la coloration (échelle rouge-jaune-vert) ; null = pas de coloration. */
  sens?: "up" | "down" | null;
  focus?: boolean;
  reference?: boolean;
  /** Ligne de ratio sous les montants (comptes techniques). */
  ratio?: boolean;
}

export interface Table {
  id: string;
  title: string;
  subtitle?: string;
  /** En-têtes groupés (ex. une branche sur trois exercices). */
  groups?: { label: string; span: number }[];
  head: string[];
  rows: Row[];
  /** Colonne de la compagnie choisie (tableaux en colonnes par société). */
  focusCol?: number;
  /** Indicateur à tracer à côté du tableau (compagnie et référence, par exercice). */
  chart?: Indicateur;
  note?: string;
  na?: boolean;
}

// ------------------------------------------------------------------------------------------------ textes

const TEXTES = {
  fr: {
    site: "Observatoire Assurance Tunisie",
    deck: "Benchmark du secteur des assurances",
    sub: "Analyse comparative — états financiers {y}",
    study: "Étude sectorielle · Exercice {y}",
    summary: "Sommaire",
    consolidated: "Vision consolidée sans élimination",
    amounts: "En millions de dinars",
    allBranches: "Toutes branches", vie: "Vie", global: "Global",
    tech: "Comptes techniques — {b}",
    ranking: "Classement des compagnies par branche",
    rankingSub: "Part de marché par branche (primes émises, FTUSA)",
    spBrut: "Évolution du ratio S/P brut par branche",
    spNet: "Évolution du ratio S/P net par branche",
    plac: "Rendement des placements",
    renta: "Rentabilité comparée",
    is: "Taux d'IS et rentabilité comparée (résultat brut)",
    rt: "Résultat technique / PA par branche",
    sal: "Évolution des salariés et coût moyen par salarié",
    salNa: "Effectif et charges de personnel : notes des états financiers de la société ; effectif du rapport annuel du CGA quand la société ne le publie pas. Non disponible quand la société ne publie pas ses charges de personnel.",
    cre: "Évolution du ratio créances / PE",
    immo: "Ratio actifs corporels et incorporels / fonds propres",
    adv: "Ratios avancés",
    advSub: "Ratio combiné, taux de cession, marge de solvabilité (estimation)",
    attention: "Points d'attention",
    attentionSub: "{e} face à la référence ({m}), exercice {y}",
    strengths: "Forces", watch: "Vigilances", none: "Aucun écart marqué.",
    method: "Méthode et sources",
    company: "Compagnie", rank: "Rang", total: "Total",
    indicator: "Indicateur", gap: "Écart", thousand: "mille DT",
    reference: "Référence : {m}",
    ref: "Référence",
    na: "ND",
    rows: {
      pe: "Chiffre d'affaires (primes émises)", pa: "Primes acquises", charges: "Charges de sinistres", ss: "Solde de souscription",
      facq: "Commissions et frais d'acquisition", fadm: "Frais d'administration", cag: "Charges d'acquisition et de gestion",
      sf: "Solde financier", ced: "Primes cédées", sr: "Résultat de réassurance", rt: "Résultat technique",
      mt: "Marge technique (solde de souscription / CA)", mf: "Marge financière (solde financier / CA)",
      tc: "Taux de commission (commissions / PA)", tf: "Taux de frais (frais d'administration / PA)", rca: "Résultat technique / CA",
    } as Record<string, string>,
    sheets: ["Indicateurs", "S.P brut par branche", "S.P net par branche", "Rendement placements", "Rentabilité comparée",
      "IS & Renta.comp on rslt brut", "Ratio Rst technique", "Evo.Salarié", "Evolution ratio créances", "Ration actifs corporel & incorp",
      "Comptes techniques", "Classement", "Ratios avancés", "Points d'attention", "Méthode et sources"],
    footer: "Source : {s} · Calculs : Observatoire Assurance Tunisie · {u}",
    srcEF: "états financiers publiés au CMF (annexe 13 pour les branches)",
    srcFtusa: "rapport annuel de la FTUSA",
    srcCga: "rapport annuel du CGA (effectifs)",
    methodItems: [
      "Ratios calculés à partir des postes publiés. La référence est un ratio agrégé (sommes des postes des sociétés qui publient tous les postes) : une moyenne pondérée.",
      "S/P net : (charges de sinistres − charges cédées) / (primes acquises − primes cédées) ; charges cédées = part des réassureurs dans les prestations payées et dans les charges de provisions.",
      "Groupes : vision consolidée sans élimination (somme des comptes publiés des sociétés). Un poste manquant chez une société rend le poste du groupe non disponible.",
      "ND : non disponible (poste non publié). Aucune valeur n'est estimée, sauf la marge de solvabilité, calculée selon les articles 58 et 58 bis du Code des assurances.",
      "Couleurs : dominante du logo officiel de la compagnie, ajustée pour un contraste d'au moins 4,5:1.",
    ],
    documents: "Documents utilisés",
    open: "Ouvrir",
    modes: { marche: "marché", categorie: "même catégorie", top5: "top 5", pairs: "concurrents choisis" } as Record<string, string>,
    file: "benchmark",
  },
  ar: {
    site: "مرصد التأمين في تونس",
    deck: "المقارنة المرجعية لقطاع التأمين",
    sub: "تحليل مقارن — القوائم المالية {y}",
    study: "دراسة قطاعية · السنة المالية {y}",
    summary: "المحتوى",
    consolidated: "رؤية مجمّعة دون حذف",
    amounts: "بملايين الدنانير",
    allBranches: "كل الفروع", vie: "الحياة", global: "الإجمالي",
    tech: "الحسابات الفنية — {b}",
    ranking: "ترتيب الشركات حسب الفرع",
    rankingSub: "الحصة السوقية حسب الفرع (الأقساط المصدرة)",
    spBrut: "تطور نسبة الحوادث الخام حسب الفرع",
    spNet: "تطور نسبة الحوادث الصافية حسب الفرع",
    plac: "مردود التوظيفات",
    renta: "المردودية المقارنة",
    is: "نسبة الضريبة والمردودية المقارنة (النتيجة الخام)",
    rt: "النتيجة الفنية / الأقساط المكتسبة حسب الفرع",
    sal: "تطور عدد الأعوان ومتوسط الكلفة",
    salNa: "عدد الأعوان وأعباء الأعوان: إيضاحات القوائم المالية للشركة؛ عدد الأعوان من التقرير السنوي للهيئة العامة للتأمين إذا لم تنشره الشركة. غير متوفر إذا لم تنشر الشركة أعباء أعوانها.",
    cre: "تطور نسبة المستحقات / الأقساط المصدرة",
    immo: "نسبة الأصول المادية وغير المادية / الأموال الذاتية",
    adv: "نسب متقدمة",
    advSub: "النسبة المجمعة، نسبة الإسناد، هامش الملاءة (تقدير)",
    attention: "نقاط تستحق الانتباه",
    attentionSub: "{e} مقارنة بالمرجع ({m})، السنة المالية {y}",
    strengths: "نقاط القوة", watch: "نقاط اليقظة", none: "لا فارق بارز.",
    method: "المنهجية والمصادر",
    company: "الشركة", rank: "الترتيب", total: "المجموع",
    indicator: "المؤشر", gap: "الفارق", thousand: "ألف د",
    reference: "المرجع: {m}",
    ref: "المرجع",
    na: "غ.م",
    rows: {
      pe: "رقم المعاملات (الأقساط المصدرة)", pa: "الأقساط المكتسبة", charges: "عبء الحوادث", ss: "رصيد الاكتتاب",
      facq: "العمولات ومصاريف الاقتناء", fadm: "مصاريف الإدارة", cag: "أعباء الاقتناء والتصرف",
      sf: "الرصيد المالي", ced: "الأقساط المسندة", sr: "نتيجة إعادة التأمين", rt: "النتيجة الفنية",
      mt: "الهامش الفني (رصيد الاكتتاب / رقم المعاملات)", mf: "الهامش المالي (الرصيد المالي / رقم المعاملات)",
      tc: "نسبة العمولات (العمولات / الأقساط المكتسبة)", tf: "نسبة المصاريف (مصاريف الإدارة / الأقساط المكتسبة)", rca: "النتيجة الفنية / رقم المعاملات",
    } as Record<string, string>,
    sheets: ["المؤشرات", "الحوادث الخام حسب الفرع", "الحوادث الصافية حسب الفرع", "مردود التوظيفات", "المردودية المقارنة",
      "الضريبة والمردودية الخام", "النتيجة الفنية", "تطور الأعوان", "تطور نسبة المستحقات", "الأصول المادية وغير المادية",
      "الحسابات الفنية", "الترتيب", "نسب متقدمة", "نقاط الانتباه", "المنهجية والمصادر"],
    footer: "المصدر: {s} · الحسابات: مرصد التأمين في تونس · {u}",
    srcEF: "القوائم المالية المنشورة لدى هيئة السوق المالية (الملحق 13 للفروع)",
    srcFtusa: "التقرير السنوي للجامعة التونسية لشركات التأمين",
    srcCga: "التقرير السنوي للهيئة العامة للتأمين (عدد الأعوان)",
    methodItems: [
      "تُحتسب النسب من البنود المنشورة. المرجع نسبة مجمّعة (مجموع بنود الشركات التي تنشر كل البنود): متوسط مرجّح.",
      "نسبة الحوادث الصافية: (عبء الحوادث − الأعباء المسندة) / (الأقساط المكتسبة − الأقساط المسندة)؛ الأعباء المسندة = حصة معيدي التأمين في الخدمات المدفوعة وفي أعباء المدخرات.",
      "المجمعات: رؤية مجمّعة دون حذف (مجموع الحسابات المنشورة للشركات). بند غير متوفر لدى إحدى الشركات يجعل بند المجمع غير متوفر.",
      "غ.م: غير متوفر (بند غير منشور). لا تُقدَّر أي قيمة باستثناء هامش الملاءة المحتسب حسب الفصلين 58 و58 مكرر من مجلة التأمين.",
      "الألوان: اللون الغالب في الشعار الرسمي للشركة، معدّل لتباين لا يقل عن 4,5:1.",
    ],
    documents: "الوثائق المستعملة",
    open: "فتح",
    modes: { marche: "السوق", categorie: "نفس الصنف", top5: "الخمس الأوائل", pairs: "منافسون مختارون" } as Record<string, string>,
    file: "benchmark",
  },
};
export type ExportDict = (typeof TEXTES)["fr"];
const T: Record<SiteLocale, ExportDict> = { ...TEXTES, en: exportEn };
export const exportDict = (l: SiteLocale): ExportDict => T[l];
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

// ------------------------------------------------------------------------------------------------ modèle

/** Colonnes des tableaux « par société » : vision consolidée (un groupe remplace ses sociétés), les dix premières
 *  par primes émises, plus la compagnie choisie si elle n'y figure pas. Le réassureur est exclu. */
export function consolidated(b: Benchmark, year: number, focus: Entite, max = 10): Entite[] {
  const inGroup = new Set(b.entites.filter((e) => e.type === "groupe").flatMap((g) => g.membres));
  const pool = b.entites.filter((e) => e.categorie !== "reassurance" && (e.type === "groupe" || !inGroup.has(e.membres[0]!)));
  const prime = (e: Entite) => e.annees[String(year)]?.v["F.total"] ?? -1;
  const list = pool.sort((x, y) => prime(y) - prime(x)).slice(0, max);
  if (!list.some((e) => e.id === focus.id)) list.push(focus);
  return list;
}

const ind = (b: Benchmark, code: string) => b.indicateurs.find((i) => i.code === code)!;
const v = (e: Entite, y: number, k: string) => e.annees[String(y)]?.v[k] ?? null;
const ratio = (num: number | null, den: number | null) => (num === null || den === null || den <= 0 ? null : num / den);
const mdt = (x: number | null) => (x === null ? null : x / 1e6);

/** Nom d'une branche et méthode de solvabilité dans la langue du fichier. */
const branchName = (b: Benchmark, code: string, locale: SiteLocale) => {
  const x = b.branches.find((z) => z.code === code);
  return (locale === "en" ? benchBranchEn(code) ?? x?.fr : x?.[locale]) ?? code;
};
const solvency = (b: Benchmark, locale: SiteLocale) => (locale === "en" ? SOLV_EN : b.solvabilite_methode[locale]);

/** Comptes techniques d'une branche : sociétés en colonnes, postes puis ratios en lignes (montants en MDT). */
export function techTable(b: Benchmark, cols: Entite[], focus: Entite, year: number, branch: string, locale: SiteLocale): Table {
  const t = T[locale];
  const name = branch === "global" ? t.allBranches : branch === "vie" ? t.vie : branchName(b, branch, locale);
  const key = (k: string) => {
    if (branch === "global") return ({ pe: "CA", pa: "PA", charges: "CS", rt: "RT" } as Record<string, string>)[k];
    if (branch === "vie") return ({ pe: "CAV", pa: "PAV", charges: "CSV", rt: "RTV" } as Record<string, string>)[k];
    return `${branch}.${k}`;
  };
  const posts = branch === "global" || branch === "vie" ? ["pe", "pa", "charges", "rt"] : ["pe", "pa", "charges", "ss", "facq", "fadm", "cag", "sf", "ced", "sr", "rt"];
  const get = (e: Entite, k: string) => { const kk = key(k); return kk ? v(e, year, kk) : null; };
  const rows: Row[] = posts.map((k) => ({ label: t.rows[k]!, fmt: "mdt", cells: cols.map((e) => mdt(get(e, k))) }));
  const ratios: [string, string, string, "up" | "down"][] = branch === "global" || branch === "vie"
    ? [["rca", "rt", "pe", "up"]]
    : [["mt", "ss", "pe", "up"], ["mf", "sf", "pe", "up"], ["tc", "facq", "pa", "down"], ["tf", "fadm", "pa", "down"], ["rca", "rt", "pe", "up"]];
  for (const [k, n, d, sens] of ratios) rows.push({ label: t.rows[k]!, fmt: "pct", ratio: true, sens, cells: cols.map((e) => ratio(get(e, n), get(e, d))) });
  return {
    id: `tech-${branch}`, title: fill(t.tech, { b: name }), subtitle: `${t.amounts} · ${year}`,
    head: [name, ...cols.map((e) => e.nom)], rows, focusCol: cols.findIndex((e) => e.id === focus.id),
  };
}

/** Tableau « sociétés en lignes, exercices en colonnes » pour un ou plusieurs indicateurs, avec la référence. */
export function evolutionTable(b: Benchmark, id: string, title: string, codes: string[], rowsOf: Entite[], focus: Entite,
  refOf: (y: number) => Entite[], refLabel: string, locale: SiteLocale, subtitle?: string): Table {
  const t = T[locale];
  const inds = codes.map((c) => ind(b, c));
  const ys = b.annees;
  const cellFmt = inds.flatMap((i) => ys.map(() => fmtOfUnit(i.unite)));
  const mixed = new Set(cellFmt).size > 1;
  const rows: Row[] = rowsOf.map((e) => ({
    label: e.nom, focus: e.id === focus.id, fmt: fmtOfUnit(inds[0]!.unite), ...(mixed ? { cellFmt } : {}),
    sens: inds[0]!.sens, cells: inds.flatMap((i) => ys.map((y) => valueOf(e, i.code, y))),
  }));
  rows.push({ label: refLabel, reference: true, fmt: fmtOfUnit(inds[0]!.unite), ...(mixed ? { cellFmt } : {}), sens: null,
    cells: inds.flatMap((i) => ys.map((y) => aggregate(b, i, refOf(y), y).value)) });
  const unitNote = (i: Indicateur) => (i.unite === "dt" ? ` (${t.thousand})` : "");
  const lab = (i: Indicateur) => label(i, locale).replace(/ — .*$/, "") + unitNote(i);
  const branchLab = (i: Indicateur) => {
    const m = / — (.*)$/.exec(label(i, locale));
    return m ? m[1]! : lab(i);
  };
  const sameFamily = new Set(inds.map(lab)).size === 1 && inds.length > 1;
  return {
    id, title, subtitle, groups: inds.map((i) => ({ label: sameFamily ? branchLab(i) : lab(i), span: ys.length })),
    head: [t.company, ...inds.flatMap(() => ys.map(String))], rows, chart: inds[0],
  };
}

/** Classement par branche : parts de marché (primes émises FTUSA) de chaque entité, triées sur le total. */
export function rankingTable(b: Benchmark, cols: Entite[], focus: Entite, year: number, locale: SiteLocale): Table {
  const t = T[locale];
  const codes = ["part.auto", "part.incendie", "part.transport", "part.sante", "part.rds", "part.vie", "part.total"];
  const inds = codes.map((c) => ind(b, c));
  const sorted = [...cols].sort((x, y) => (valueOf(y, "part.total", year) ?? -1) - (valueOf(x, "part.total", year) ?? -1));
  return {
    id: "ranking", title: t.ranking, subtitle: `${t.rankingSub} · ${year}`,
    head: [t.company, ...inds.map((i) => (/ — (.*)$/.exec(label(i, locale))?.[1] ?? label(i, locale)))],
    rows: sorted.map((e) => ({ label: e.nom, focus: e.id === focus.id, fmt: "pct" as const, sens: "up" as const, cells: codes.map((c) => valueOf(e, c, year)) })),
  };
}

/** Compagnie choisie, avant et après cession : une ligne par branche. */
export function cessionTable(b: Benchmark, focus: Entite, year: number, locale: SiteLocale): Table {
  const c = getBenchDict(locale).cessionCard;
  const rows = cessionsOf(focus, year);
  const cellFmt: Fmt[] = ["mdt", "mdt", "mdt", "mdt", "pct", "pct", "mdt", "mdt"];
  return {
    id: "cession", title: c.title, subtitle: `${focus.nom} · ${year} · ${T[locale].amounts}`,
    groups: (["primes", "charges", "sp", "resultat"] as const).map((k) => ({ label: c.rows[k], span: 2 })),
    head: [c.branch, ...[1, 2, 3, 4].flatMap(() => [c.before, c.after])],
    rows: rows.map((x) => ({
      label: x.branch === "vie" ? c.life : branchName(b, x.branch, locale), fmt: "mdt" as const, cellFmt, sens: null,
      cells: [mdt(x.primes.avant), mdt(x.primes.apres), mdt(x.charges.avant), mdt(x.charges.apres), x.sp.avant, x.sp.apres, mdt(x.resultat.avant), mdt(x.resultat.apres)],
    })),
    ...(rows.length ? {} : { na: true, note: c.none }),
  };
}

export interface Plan {
  tables: Table[];
  /** Index de la feuille Excel de chaque tableau (plan du classeur de référence). */
  sheetOf: Record<string, number>;
}

/** Plan complet des exports (mêmes tableaux pour le PowerPoint et l'Excel). */
export function buildPlan(b: Benchmark, focus: Entite, year: number, mode: string, peerOf: (y: number) => Entite[], locale: SiteLocale): Plan {
  const t = T[locale];
  const cols = consolidated(b, year, focus);
  const refLabel = fill(t.reference, { m: t.modes[mode] ?? mode });
  const ev = (id: string, title: string, codes: string[], sub?: string) =>
    evolutionTable(b, id, title, codes, cols, focus, peerOf, refLabel, locale, sub ?? t.consolidated);
  const br = ["auto", "incendie", "transport", "rds", "sante", "nv"];
  const tables: Table[] = [
    ...["global", "auto", "incendie", "sante", "vie", "transport", "rds"].map((x) => techTable(b, cols, focus, year, x, locale)),
    rankingTable(b, cols, focus, year, locale),
    ev("sp_brut", t.spBrut, [...br.map((x) => `sp_brut.${x}`), "sp_brut.vie", "sp_brut.global"]),
    ev("sp_net", t.spNet, [...br.map((x) => `sp_net.${x}`), "sp_net.vie", "sp_net.global"]),
    ev("plac", t.plac, ["rendement_plac", "plac_pt"]),
    ev("renta", t.renta, ["roe", "ror", "croissance"]),
    ev("is", t.is, ["taux_is", "rentabilite_brute"]),
    ev("rt", t.rt, [...br.map((x) => `rt_pa.${x}`), "rt_pa.global"]),
    { ...ev("sal", t.sal, ["effectifs", "effectifs.croissance", "masse_salariale", "cout_moyen_salarie",
      "part_personnel", "primes_par_salarie"]), note: t.salNa },
    ev("cre", t.cre, ["creances_pe"]),
    ev("immo", t.immo, ["immo_fp", "immo_brut_fp"]),
    ev("adv", t.adv, ["combine.nv", "cession.nv", "solvabilite"], t.advSub),
    cessionTable(b, focus, year, locale),
  ];
  const sheetOf: Record<string, number> = {
    sp_brut: 1, sp_net: 2, plac: 3, renta: 4, is: 5, rt: 6, sal: 7, cre: 8, immo: 9, ranking: 11, adv: 12, cession: 12,
  };
  for (const tb of tables) if (tb.id.startsWith("tech-")) sheetOf[tb.id] = 10;
  return { tables, sheetOf };
}

// ------------------------------------------------------------------------------------------------ couleurs

const hex = (c: string) => c.replace("#", "").toUpperCase();
function mix(a: string, b: string, w: number): string {
  const p = (c: string) => [0, 2, 4].map((i) => parseInt(hex(c).slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return x.map((c, i) => Math.round(c * (1 - w) + y[i]! * w).toString(16).padStart(2, "0")).join("").toUpperCase();
}

export interface Palette {
  bg: string; surface: string; head: string; headInk: string; ink: string; ink2: string; line: string;
  brand: string; brandInk: string; brandSoft: string; brand2: string; good: string; mid: string; bad: string; heatInk: string;
}

/** Palette de l'export : fond, encre et couleur de la compagnie (variante adaptée au fond). */
export function palette(e: Entite, theme: Theme): Palette {
  const brand = hex(theme === "sombre" ? e.couleur.sombre : e.couleur.clair);
  const brandInk = hex(inkOn(`#${brand}`));
  // deuxième couleur du logo, si elle existe (sinon la première) : accents décoratifs seulement
  const sec = e.couleur.secondaire;
  const brand2 = sec ? hex(theme === "sombre" ? sec.sombre : sec.clair) : brand;
  return theme === "sombre"
    ? { bg: "0B0F19", surface: "121A2B", head: "1A2540", headInk: "E8EEF8", ink: "E8EEF8", ink2: "9AA8C4", line: "26324D",
        brand, brandInk, brandSoft: mix("121A2B", brand, 0.28), brand2, good: "1E5A3A", mid: "5A4D17", bad: "6A2328", heatInk: "F1F5FB" }
    : { bg: "FFFFFF", surface: "FFFFFF", head: "0B1630", headInk: "FFFFFF", ink: "0B1630", ink2: "4A5878", line: "D7DEEA",
        brand, brandInk, brandSoft: mix("FFFFFF", brand, 0.14), brand2, good: "B7E1C1", mid: "FFE9A8", bad: "F6B8B8", heatInk: "0B1630" };
}

/** Couleur d'échelle (rouge → jaune → vert) d'une valeur dans sa colonne, selon le sens favorable. */
export function heat(values: (number | null)[], i: number, sens: "up" | "down" | null | undefined, p: Palette): string | null {
  const x = values[i];
  const vals = values.filter((y): y is number => y !== null);
  if (x === null || x === undefined || !sens || vals.length < 3) return null;
  const lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1e-12) return null;
  let r = (x - lo) / (hi - lo);
  if (sens === "down") r = 1 - r;
  return r < 0.5 ? mix(p.bad, p.mid, r * 2) : mix(p.mid, p.good, (r - 0.5) * 2);
}

export function fmtCell(x: number | null, f: Fmt, locale: SiteLocale, digits?: number): string {
  if (x === null) return T[locale].na;
  if (f === "mdt") return fmtNumber(x, locale, digits ?? 2)!;
  if (f === "x") return `${fmtNumber(x, locale, digits ?? 2)} x`;
  if (f === "rank") return String(x);
  if (f === "nb") return fmtNumber(x, locale, 0)!;
  if (f === "kdt") return fmtNumber(x / 1000, locale, digits ?? 0)!;
  return `${fmtNumber(x * 100, locale, digits ?? 0)}${pctSign(locale)}`;
}

export function fileName(kind: "pptx" | "xlsx", e: Entite, year: number, locale: SiteLocale, theme: Theme): string {
  const slug = e.cle.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `${T[locale].file}-${slug}-${year}-${locale}-${locale === "en" ? (theme === "sombre" ? "dark" : "light") : theme}.${kind}`;
}

/** Documents utilisés pour l'entité et les colonnes (liens cliquables dans les deux exports). */
export function usedDocuments(b: Benchmark, ents: Entite[], year: number): string[] {
  const out = new Set<number>();
  for (const e of ents) for (const y of b.annees) if (y <= year) for (const s of Object.values(e.annees[String(y)]?.src ?? {})) for (const [d] of s) out.add(d);
  return [...out].map((d) => b.documents[d]!).filter(Boolean);
}

// ------------------------------------------------------------------------------------------------ Excel

type XCell = { value: string | number | null; type?: unknown; format?: string; fontWeight?: "bold"; textColor?: string; backgroundColor?: string;
  wrap?: boolean; align?: "left" | "center" | "right"; borderColor?: string; bottomBorderColor?: string; bottomBorderStyle?: "medium"; fontSize?: number; span?: number } | null;

export interface ExportInput {
  b: Benchmark; focus: Entite; year: number; mode: string; members: Entite[]; peerOf: (y: number) => Entite[]; locale: SiteLocale; theme: Theme; site: string;
}

export async function buildBenchXlsx(x: ExportInput): Promise<Blob> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const { b, focus, year, locale, theme } = x;
  const t = T[locale];
  const p = palette(focus, theme);
  const plan = buildPlan(b, focus, year, x.mode, x.peerOf, locale);
  const rtl = locale === "ar";
  const c = (s: string) => `#${s}`;
  const base = { backgroundColor: c(p.surface), textColor: c(p.ink), borderColor: c(p.line) };
  const title = (s: string): XCell => ({ value: s, fontWeight: "bold", fontSize: 14, backgroundColor: c(p.bg), textColor: c(p.brand),
    bottomBorderColor: c(p.brand2), bottomBorderStyle: "medium" });
  const sub = (s: string): XCell => ({ value: s, backgroundColor: c(p.bg), textColor: c(p.ink2) });
  const head = (s: string, focusCol = false): XCell => ({ value: s, fontWeight: "bold", wrap: true, align: "center",
    backgroundColor: c(focusCol ? p.brand : p.head), textColor: c(focusCol ? p.brandInk : p.headInk), borderColor: c(p.line) });
  const fmtX = (f: Fmt) => (f === "mdt" ? "#,##0.00" : f === "x" ? '0.00" x"' : f === "rank" || f === "nb" ? "#,##0" : f === "kdt" ? "#,##0," : "0.0%");
  const pad = (row: XCell[], n: number): XCell[] => [...row, ...Array.from({ length: Math.max(0, n - row.length) }, () => ({ value: null, backgroundColor: c(p.bg) }))];

  const tableRows = (tb: Table): XCell[][] => {
    const width = tb.head.length;
    const out: XCell[][] = [pad([title(tb.title)], width), pad([sub(tb.subtitle ?? "")], width)];
    if (tb.na) { out.push(pad([{ value: tb.note ?? t.na, wrap: true, backgroundColor: c(p.bg), textColor: c(p.ink) }], 1)); return out; }
    if (tb.groups) {
      const g: XCell[] = [head("")];
      for (const grp of tb.groups) { g.push({ ...head(grp.label)!, span: grp.span }); for (let k = 1; k < grp.span; k++) g.push(null); }
      out.push(g);
    }
    out.push(tb.head.map((h, i) => head(h, tb.focusCol !== undefined && i - 1 === tb.focusCol)));
    for (const r of tb.rows) {
      const strong = r.focus || r.reference;
      const lab: XCell = { value: r.label, fontWeight: strong || r.ratio ? "bold" : undefined, ...base,
        backgroundColor: c(r.focus ? p.brand : r.reference ? p.head : p.surface), textColor: c(r.focus ? p.brandInk : r.reference ? p.headInk : p.ink) };
      const cells: XCell[] = r.cells.map((val, i) => {
        // coloration : par colonne pour les tableaux en lignes, par ligne pour les comptes techniques
        const colVals = tb.focusCol !== undefined ? r.cells : tb.rows.filter((z) => !z.reference).map((z) => z.cells[i] ?? null);
        const h = tb.focusCol !== undefined ? (r.ratio ? heat(colVals, i, r.sens, p) : null) : heat(colVals, tb.rows.filter((z) => !z.reference).indexOf(r), r.sens, p);
        const isFocus = r.focus || (tb.focusCol !== undefined && i === tb.focusCol);
        return {
          ...base, value: val, type: val === null ? undefined : Number, format: fmtX(r.cellFmt?.[i] ?? r.fmt), align: "right",
          ...(val === null ? { value: t.na, type: String } : {}),
          backgroundColor: c(h ?? (isFocus ? p.brandSoft : r.reference ? p.head : p.surface)),
          textColor: c(h ? p.heatInk : r.reference ? p.headInk : p.ink), fontWeight: strong || isFocus ? "bold" : undefined,
        };
      });
      out.push([lab, ...cells]);
    }
    if (tb.note) out.push(pad([sub(tb.note)], width));
    return out;
  };

  const sheets: { sheet: string; data: XCell[][]; columns: { width: number }[]; rightToLeft?: boolean; showGridLines?: boolean }[] = [];
  const add = (name: string, data: XCell[][], first = 38, rest = 11) => {
    const n = Math.max(1, ...data.map((r) => r.length));
    // une case « ND » est du texte : pas de format numérique (write-excel-file le refuse)
    const clean = data.map((r) => r.map((cell) => (cell && typeof cell.value === "string" && cell.type !== "Formula" ? { ...cell, type: String, format: undefined } : cell)));
    sheets.push({ sheet: name.slice(0, 31), data: clean, rightToLeft: rtl, showGridLines: false, columns: [{ width: first }, ...Array.from({ length: n - 1 }, () => ({ width: rest }))] });
  };

  // 1. Indicateurs : la compagnie et la référence, indicateur par indicateur, sur les exercices
  const ys = b.annees;
  const ind1: XCell[][] = [pad([title(`${t.deck} — ${focus.nom}`)], 2 + ys.length * 2), pad([sub(fill(t.sub, { y: year }))], 2),
    [head(t.indicator), ...ys.map((y) => head(`${focus.nom} ${y}`, true)), ...ys.map((y) => head(`${t.ref} ${y}`))]];
  for (const i of b.indicateurs) {
    ind1.push([{ ...base, value: label(i, locale) },
      ...ys.map((y) => { const val = valueOf(focus, i.code, y); return { ...base, backgroundColor: c(p.brandSoft), value: val ?? t.na, type: val === null ? String : Number, format: fmtX(fmtOfUnit(i.unite)), align: "right" as const }; }),
      ...ys.map((y) => { const val = aggregate(b, i, x.peerOf(y), y).value; return { ...base, value: val ?? t.na, type: val === null ? String : Number, format: fmtX(fmtOfUnit(i.unite)), align: "right" as const }; })]);
  }
  add(t.sheets[0]!, ind1, 52, 14);
  const by = (k: number) => plan.tables.filter((tb) => plan.sheetOf[tb.id] === k);
  for (let k = 1; k <= 12; k++) {
    const tbs = by(k);
    if (!tbs.length) continue;
    const data: XCell[][] = [];
    for (const tb of tbs) { data.push(...tableRows(tb), [null]); }
    add(t.sheets[k]!, data, 36, k === 10 ? 14 : 9);
  }
  // points d'attention
  const att = attentionPoints(b, focus, x.members, year);
  const attRows: XCell[][] = [[title(t.attention)], [sub(fill(t.attentionSub, { e: focus.nom, m: t.modes[x.mode] ?? x.mode, y: year }))]];
  for (const [lab, list] of [[t.strengths, att.forces], [t.watch, att.vigilances]] as const) {
    attRows.push([head(lab), head(t.company), head(t.ref), head(t.gap)]);
    if (!list.length) attRows.push([{ ...base, value: t.none }]);
    for (const a of list) {
      const i = ind(b, a.code);
      const f = i.unite === "x" ? '0.00" x"' : "0.0%";
      attRows.push([{ ...base, value: label(i, locale) }, { ...base, value: a.own, type: Number, format: f }, { ...base, value: a.ref, type: Number, format: f },
        { ...base, value: a.gap, type: Number, format: i.unite === "x" ? '+0.00;-0.00' : '+0.0" pt";-0.0" pt"', textColor: c(a.good ? (theme === "sombre" ? "53C556" : "006C10") : (theme === "sombre" ? "EB6263" : "B42324")) }]);
    }
    attRows.push([null]);
  }
  add(t.sheets[13]!, attRows, 52, 14);
  // méthode et sources
  const docs = usedDocuments(b, [...consolidated(b, year, focus), focus], year);
  const link = (url: string): XCell => ({ value: `HYPERLINK("${url.replace(/"/g, "%22")}","${url.replace(/"/g, "'")}")`, type: "Formula", textColor: c(p.brand), backgroundColor: c(p.surface) });
  add(t.sheets[14]!, [
    [title(t.method)],
    ...t.methodItems.map((m) => [{ ...base, value: m, wrap: true } as XCell]),
    ...solvency(b, locale).map((m) => [{ ...base, value: m, wrap: true } as XCell]),
    [link(b.solvabilite_methode.source)],
    [null], [head(t.documents)], [link(x.site)], ...docs.map((u) => [link(u)]),
  ], 120, 10);
  const blob = await writeXlsxFile(sheets as never, { fontFamily: rtl ? "Arial" : "Calibri", fontSize: 10 } as never).toBlob();
  return conformXlsx(blob);
}

// ------------------------------------------------------------------------------------------------ PowerPoint

/** Logo réduit (au plus 480 × 240 px, PNG) avec ses proportions ; null si l'image n'est pas lisible ou hors navigateur. */
async function logoData(src: string | null): Promise<{ data: string; ratio: number } | null> {
  if (!src || typeof document === "undefined") return null;
  try {
    const img = new Image();
    await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error("logo")); img.src = src; });
    const k = Math.min(1, 480 / img.naturalWidth, 240 / img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { data: c.toDataURL("image/png"), ratio: c.width / c.height };
  } catch { return null; }
}

/** Position d'une image de proportions `ratio` centrée dans une boîte, sans déformation. */
export function fit(ratio: number, box: { x: number; y: number; w: number; h: number }) {
  const w = Math.min(box.w, box.h * ratio), h = w / ratio;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

export async function buildBenchPptx(x: ExportInput & { logoUrl: string | null }): Promise<Blob> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const { b, focus, year, locale, theme } = x;
  const t = T[locale];
  const p = palette(focus, theme);
  const plan = buildPlan(b, focus, year, x.mode, x.peerOf, locale);
  const rtl = locale === "ar";
  const font = rtl ? "Arial" : "Calibri";
  const base = { fontFace: font, lang: rtl ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR", rtlMode: rtl, align: rtl ? "right" : "left" } as const;
  const iso = (s: string) => (rtl ? `\u2066${s}\u2069` : s);
  const logo = await logoData(x.logoUrl);
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.rtlMode = rtl;
  pptx.title = `${t.deck} — ${focus.nom} ${year}`;
  pptx.company = t.site;
  pptx.author = t.site;
  const W = 13.33, H = 7.5;
  let n = 0;

  const frame = (title: string, subtitle: string | undefined, src: string) => {
    const s = pptx.addSlide();
    n++;
    s.background = { color: p.bg };
    // bandeau aux deux couleurs du logo (la secondaire du côté de la fin de lecture)
    s.addShape("rect", { x: rtl ? W * 0.3 : 0, y: 0, w: W * 0.7, h: 0.08, fill: { color: p.brand }, line: { color: p.brand } });
    s.addShape("rect", { x: rtl ? 0 : W * 0.7, y: 0, w: W * 0.3, h: 0.08, fill: { color: p.brand2 }, line: { color: p.brand2 } });
    s.addShape("rect", { x: rtl ? W - 0.5 : 0.35, y: 0.38, w: 0.08, h: 0.55, fill: { color: p.brand }, line: { color: p.brand } });
    s.addText(title, { ...base, x: 0.55, y: 0.25, w: W - 3.2, h: 0.55, fontSize: 22, bold: true, color: p.ink });
    if (subtitle) s.addText(subtitle, { ...base, x: 0.55, y: 0.78, w: W - 3.2, h: 0.32, fontSize: 12, color: p.ink2 });
    if (logo) {
      s.addShape("roundRect", { x: rtl ? 0.4 : W - 2.0, y: 0.25, w: 1.6, h: 0.8, fill: { color: "FFFFFF" }, line: { color: p.line }, rectRadius: 0.08 });
      s.addImage({ data: logo.data, ...fit(logo.ratio, { x: rtl ? 0.5 : W - 1.9, y: 0.32, w: 1.4, h: 0.66 }) });
    }
    s.addText(fill(t.footer, { s: src, u: x.site }), { ...base, x: 0.55, y: H - 0.4, w: W - 1.6, h: 0.3, fontSize: 8, color: p.ink2 });
    s.addText(String(n), { ...base, x: W - 0.9, y: H - 0.4, w: 0.5, h: 0.3, fontSize: 9, color: p.ink2, align: "right" });
    return s;
  };

  const cellOpt = (fillc: string, color: string, bold = false) => ({ fill: { color: fillc }, color, bold, valign: "middle" as const });

  const addTable = (s: ReturnType<typeof frame>, tb: Table, area: { x: number; y: number; w: number; h: number }) => {
    const wide = tb.head.length > 12;
    const rows: { text: string; options: Record<string, unknown> }[][] = [];
    if (tb.groups) {
      rows.push([{ text: "", options: cellOpt(p.head, p.headInk) },
        ...tb.groups.map((g) => ({ text: g.label, options: { ...cellOpt(p.head, p.headInk, true), colspan: g.span, align: "center" } }))]);
    }
    rows.push(tb.head.map((h, i) => {
      const fc = tb.focusCol !== undefined && i - 1 === tb.focusCol;
      return { text: i === 0 ? h : iso(h), options: { ...cellOpt(fc ? p.brand : p.head, fc ? p.brandInk : p.headInk, true), align: i === 0 ? base.align : "center" } };
    }));
    const body = tb.rows.filter((r) => !r.reference);
    for (const r of tb.rows) {
      const labFill = r.focus ? p.brand : r.reference ? p.head : r.ratio ? p.brandSoft : p.surface;
      const labInk = r.focus ? p.brandInk : r.reference ? p.headInk : p.ink;
      rows.push([{ text: r.label, options: { ...cellOpt(labFill, labInk, !!(r.focus || r.reference || r.ratio)) } },
        ...r.cells.map((val, i) => {
          const colVals = tb.focusCol !== undefined ? r.cells : body.map((z) => z.cells[i] ?? null);
          const h = tb.focusCol !== undefined ? (r.ratio ? heat(colVals, i, r.sens, p) : null) : (r.reference ? null : heat(colVals, body.indexOf(r), r.sens, p));
          const isFocus = r.focus || (tb.focusCol !== undefined && i === tb.focusCol);
          const f = r.cellFmt?.[i] ?? r.fmt;
          return { text: iso(fmtCell(val, f, locale, wide ? 0 : f === "pct" ? 1 : undefined)),
            options: { ...cellOpt(h ?? (isFocus ? p.brandSoft : r.reference ? p.head : p.surface), h ? p.heatInk : r.reference ? p.headInk : p.ink, isFocus || !!r.reference), align: "right" } };
        })]);
    }
    const nCols = tb.head.length;
    const first = wide ? 2.0 : Math.min(3.4, area.w * 0.32);
    const rest = (area.w - first) / Math.max(1, nCols - 1);
    // en-tête des comptes techniques : les noms de groupes passent sur plusieurs lignes, on lui réserve la place d'une ligne de plus
    const rowH = Math.min(0.34, area.h / Math.max(1, rows.length + (tb.focusCol !== undefined ? 1 : 0)));
    s.addTable(rows as never, { ...base, x: area.x, y: area.y, w: area.w, colW: [first, ...Array.from({ length: nCols - 1 }, () => rest)],
      fontSize: wide ? 7.5 : nCols > 9 ? 8.5 : 10, rowH, margin: 0.03, border: { type: "solid", pt: 0.5, color: p.line }, autoPage: false });
  };

  const chartFor = (s: ReturnType<typeof frame>, i: Indicateur, area: { x: number; y: number; w: number; h: number }) => {
    const k = unitFormat(i.unite, locale).scale;
    const r = (val: number | null) => (val === null ? null : Math.round(val * k * 10) / 10);
    const labels = b.annees.map(String);
    s.addChart("bar", [
      { name: focus.nom, labels, values: b.annees.map((y) => r(valueOf(focus, i.code, y))) as number[] },
      { name: T[locale].ref, labels, values: b.annees.map((y) => r(aggregate(b, i, x.peerOf(y), y).value)) as number[] },
    ], {
      x: area.x, y: area.y, w: area.w, h: area.h, barDir: "col", chartColors: [p.brand, p.ink2], showLegend: true, legendPos: "b",
      legendColor: p.ink2, legendFontFace: font, legendFontSize: 10, catAxisLabelColor: p.ink2, valAxisLabelColor: p.ink2,
      catAxisLabelFontFace: font, valAxisLabelFontFace: font, valGridLine: { color: p.line, size: 0.5 }, showValue: true,
      dataLabelColor: p.ink, dataLabelFontSize: 9, dataLabelFormatCode: i.unite === "x" ? "0.0" : i.unite === "%" ? '0.0"%"' : "#,##0", valAxisHidden: true,
      showTitle: true, title: label(i, locale), titleColor: p.ink, titleFontFace: font, titleFontSize: 11,
      plotArea: { fill: { color: p.bg } }, barGapWidthPct: 60,
    } as never);
  };

  // 1. couverture
  const cover = pptx.addSlide();
  n++;
  cover.background = { color: theme === "sombre" ? p.bg : p.head };
  cover.addShape("rect", { x: 0, y: 0, w: 0.25, h: H * 0.68, fill: { color: p.brand }, line: { color: p.brand } });
  cover.addShape("rect", { x: 0, y: H * 0.68, w: 0.25, h: H * 0.32, fill: { color: p.brand2 }, line: { color: p.brand2 } });
  cover.addShape("ellipse", { x: W - 5.5, y: -2.2, w: 8, h: 8, fill: { color: p.brand, transparency: 82 }, line: { color: p.brand, transparency: 60, width: 1 } });
  cover.addShape("ellipse", { x: W - 3.6, y: 3.6, w: 5, h: 5, fill: { color: p.brand2, transparency: 84 }, line: { color: p.brand2, transparency: 60, width: 1 } });
  cover.addText(t.site.toUpperCase(), { ...base, x: 0.8, y: 0.7, w: 8, h: 0.4, fontSize: 13, color: "A9B8D8", charSpacing: 2 });
  cover.addText(t.deck, { ...base, x: 0.8, y: 2.1, w: 9.5, h: 1.3, fontSize: 38, bold: true, color: "FFFFFF" });
  cover.addText(focus.nom, { ...base, x: 0.8, y: 3.4, w: 9.5, h: 0.7, fontSize: 26, bold: true, color: hex(focus.couleur.sombre) }); // couverture toujours sur fond nuit : variante pour fond sombre
  cover.addText(fill(t.sub, { y: year }), { ...base, x: 0.8, y: 4.15, w: 9.5, h: 0.5, fontSize: 16, color: "E8EEFB" });
  cover.addText(fill(t.study, { y: year }), { ...base, x: 0.8, y: 6.5, w: 8, h: 0.4, fontSize: 12, color: "A9B8D8" });
  if (logo) {
    cover.addShape("roundRect", { x: W - 3.3, y: 5.6, w: 2.6, h: 1.3, fill: { color: "FFFFFF" }, line: { color: "FFFFFF" }, rectRadius: 0.12 });
    cover.addImage({ data: logo.data, ...fit(logo.ratio, { x: W - 3.15, y: 5.72, w: 2.3, h: 1.06 }) });
  }

  // 2. sommaire
  const toc = frame(t.summary, `${focus.nom} · ${year}`, t.srcEF);
  const parts: [string, string][] = [
    [t.tech.replace(" — {b}", ""), [t.allBranches, ...["auto", "incendie", "sante"].map((c) => branchName(b, c, locale)), t.vie].join(" · ")],
    [t.ranking, t.rankingSub], [`${t.spBrut.replace(/ (?:par branche|by line of business)$/, "")}`, `${t.spBrut} · ${t.spNet}`], [t.plac, t.consolidated],
    [t.renta, `ROE · ROR · ${t.is}`], [t.immo, `${t.sal} · ${t.cre}`], [t.attention, t.adv],
  ];
  parts.forEach(([a, sub], i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x0 = 0.6 + col * 6.2, y0 = 1.35 + row * 1.35;
    toc.addShape("roundRect", { x: x0, y: y0, w: 5.9, h: 1.15, fill: { color: p.surface }, line: { color: p.line }, rectRadius: 0.1 });
    toc.addText(iso(String(i + 1).padStart(2, "0")), { ...base, x: x0 + 0.2, y: y0 + 0.15, w: 0.8, h: 0.8, fontSize: 26, bold: true, color: p.brand });
    toc.addText(a, { ...base, x: x0 + 1.05, y: y0 + 0.12, w: 4.7, h: 0.45, fontSize: 15, bold: true, color: p.ink });
    toc.addText(sub, { ...base, x: x0 + 1.05, y: y0 + 0.55, w: 4.7, h: 0.5, fontSize: 10, color: p.ink2 });
  });

  // 3-19 : tableaux au plan du fichier de référence
  for (const tb of plan.tables) {
    const src = tb.id === "ranking" ? t.srcFtusa : tb.id.startsWith("tech-") ? t.srcEF : tb.id === "sal" ? `${t.srcCga} · ${t.srcEF}` : `${t.srcEF} · ${t.srcFtusa}`;
    const s = frame(tb.title, tb.subtitle, src);
    if (tb.na) {
      s.addShape("roundRect", { x: 2, y: 2.6, w: W - 4, h: 1.6, fill: { color: p.surface }, line: { color: p.line }, rectRadius: 0.12 });
      s.addText(tb.note ?? t.na, { ...base, x: 2.3, y: 2.7, w: W - 4.6, h: 1.4, fontSize: 16, color: p.ink2, align: "center", valign: "middle" });
      continue;
    }
    const narrow = tb.head.length <= 10 && !tb.id.startsWith("tech-") && tb.id !== "ranking";
    if (tb.note) s.addText(tb.note, { ...base, x: 0.55, y: 6.55, w: W - 1.1, h: 0.4, fontSize: 9, color: p.ink2 });
    if (narrow && tb.chart) {
      addTable(s, tb, { x: 0.55, y: 1.3, w: 8.1, h: tb.note ? 5.1 : 5.6 });
      chartFor(s, tb.chart, { x: 8.85, y: 1.3, w: 4.0, h: 5.4 });
    } else {
      addTable(s, tb, { x: 0.4, y: 1.3, w: W - 0.8, h: 5.65 });
    }
  }

  // 20. points d'attention (générés automatiquement)
  const att = attentionPoints(b, focus, x.members, year, 5);
  const sa = frame(t.attention, fill(t.attentionSub, { e: focus.nom, m: t.modes[x.mode] ?? x.mode, y: year }), `${t.srcEF} · ${t.srcFtusa}`);
  ([[t.strengths, att.forces, theme === "sombre" ? "53C556" : "0AAC23"], [t.watch, att.vigilances, theme === "sombre" ? "EB6263" : "DC3C3D"]] as const).forEach(([lab, list, col], k) => {
    const x0 = 0.55 + k * 6.25;
    sa.addShape("roundRect", { x: x0, y: 1.3, w: 6.0, h: 5.6, fill: { color: p.surface }, line: { color: p.line }, rectRadius: 0.12 });
    sa.addShape("rect", { x: x0, y: 1.3, w: 6.0, h: 0.08, fill: { color: col }, line: { color: col } });
    sa.addText(lab, { ...base, x: x0 + 0.3, y: 1.5, w: 5.4, h: 0.5, fontSize: 18, bold: true, color: col });
    if (!list.length) sa.addText(t.none, { ...base, x: x0 + 0.3, y: 2.1, w: 5.4, h: 0.5, fontSize: 13, color: p.ink2 });
    list.forEach((a, j) => {
      const i = ind(b, a.code);
      const y0 = 2.1 + j * 0.95;
      sa.addText(label(i, locale), { ...base, x: x0 + 0.3, y: y0, w: 5.4, h: 0.45, fontSize: 13, bold: true, color: p.ink });
      const g = gap(a.own, a.ref)!;
      const gt = i.unite === "x" ? `${g > 0 ? "+" : "−"}${fmtNumber(Math.abs(g), locale, 2)} x` : `${g > 0 ? "+" : "−"}${fmtNumber(Math.abs(g * 100), locale, 1)} pt`;
      sa.addText(`${iso(fmtCell(a.own, i.unite === "x" ? "x" : "pct", locale, 1))}  ·  ${t.ref} ${iso(fmtCell(a.ref, i.unite === "x" ? "x" : "pct", locale, 1))}  ·  ${iso(gt)}`,
        { ...base, x: x0 + 0.3, y: y0 + 0.4, w: 5.4, h: 0.4, fontSize: 11, color: p.ink2 });
    });
  });

  // méthode et sources (remplace la dernière diapositive du fichier de référence)
  const sm = frame(t.method, undefined, `${t.srcEF} · ${t.srcFtusa}`);
  sm.addText([...t.methodItems, ...solvency(b, locale)].map((m) => ({ text: m, options: { bullet: true, breakLine: true } })),
    { ...base, x: 0.55, y: 1.2, w: W - 1.1, h: 3.6, fontSize: 10.5, color: p.ink, valign: "top", paraSpaceAfter: 4 });
  const docs = usedDocuments(b, [...consolidated(b, year, focus), focus], year).slice(0, 24);
  sm.addText(t.documents, { ...base, x: 0.55, y: 4.85, w: W - 1.1, h: 0.3, fontSize: 11, bold: true, color: p.ink });
  sm.addText(docs.map((u) => ({ text: u.replace(/^https:\/\/(www\.)?/, ""), options: { hyperlink: { url: u }, color: p.brand, breakLine: true } })),
    { ...base, x: 0.55, y: 5.15, w: W - 1.1, h: 1.85, fontSize: 7, valign: "top", align: "left", fit: "shrink" } as never);

  const blob = (await pptx.write({ outputType: "blob" })) as Blob;
  return new Blob([blob], { type: MIME.pptx });
}

