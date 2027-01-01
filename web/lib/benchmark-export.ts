/**
 * Exports du benchmark au plan des fichiers de référence : présentation PowerPoint (comptes techniques par branche,
 * classement, S/P brut et net, placements, rentabilité, IS, résultat technique, effectifs, créances, actifs, points
 * d'attention) et classeur Excel (mêmes feuilles). Tout est fabriqué dans le navigateur à partir des chiffres de la
 * page, aux couleurs de la compagnie choisie, en thème sombre ou clair, en français, en arabe ou en anglais (textes anglais : benchmark-export-en.ts).
 * Une valeur absente reste « ND » (non disponible) : rien n'est estimé, sauf la marge de solvabilité (signalée).
 */
import { charteDe, contraste, PAYSAGE, svgCouverture, svgCouverturePaysage, titrePaysage } from "./rapport-charte";
import {
  aggregate, attentionPoints, gap, inkOn, label, marketMembers, motifAbsence, unitFormat, valueOf, type Benchmark, type Entite, type Indicateur,
} from "./benchmark";
import { cessionsOf } from "./benchmark-cession";
import { exportEn } from "./benchmark-export-en";
import { fmtNumber, pctSign, type SiteLocale } from "./format";
import { getBenchDict } from "./i18n-benchmark";
import { benchBranchEn, SOLV_EN } from "./i18n-benchmark-en";
import { nomPoste } from "./benchmark-preuve";
import { construireRapport, type Bloc, type Rapport, type Ton } from "./rapport";
import { pngGraphique, svgGraphique, hauteur, LARGEUR, TEINTES } from "./rapport-graphiques";
import { getRapportDict } from "./rapport-textes";
import { conformXlsx, MIME, sansDossiers } from "./selection-export";

export type Theme = "sombre" | "clair";
export type Fmt = "mdt" | "pct" | "x" | "rank" | "nb" | "kdt";

/** Format d'export d'un indicateur selon son unité (effectif : nombre ; montant par employé : milliers de DT). */
export const fmtOfUnit = (u: Indicateur["unite"]): Fmt => (u === "x" ? "x" : u === "nb" ? "nb" : u === "dt" ? "kdt" : "pct");

export type Motif = ReturnType<typeof motifAbsence>;
/** « s. o. », « n. p. » ou « ND » dans la langue du fichier. */
export const mention = (m: Motif | undefined, l: SiteLocale) => { const t = getRapportDict(l); return m === "so" ? t.so : m === "np" ? t.np : t.na; };

export interface Row {
  label: string;
  cells: (number | null)[];
  fmt: Fmt;
  /** Format propre à chaque cellule (tableau qui mêle des unités) ; sinon `fmt`. */
  cellFmt?: Fmt[];
  /** Sens favorable, pour la coloration (échelle rouge-jaune-vert) ; null = pas de coloration. */
  sens?: "up" | "down" | null;
  /** Pourquoi une cellule est vide : sans objet, non publié ou non disponible (par défaut). */
  motifs?: Motif[];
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
      "IS & Renta.comp on rslt brut", "Ratio Rst technique", "Evo.Salarié", "Evolution ratio créances", "Actifs corporels et incorporels",
      "Comptes techniques", "Classement", "Ratios avancés", "Points d'attention", "Méthode et sources"],
    footer: "Source : {s} · Calculs : Observatoire Assurance Tunisie · {u}",
    srcEF: "états financiers publiés au CMF (annexe 13 pour les branches)",
    srcFtusa: "rapport annuel de la FTUSA",
    srcCga: "rapport annuel du CGA (effectifs)",
    methodItems: [
      "Ratios calculés à partir des postes publiés. La référence est un ratio agrégé (sommes des postes des sociétés qui publient tous les postes) : une moyenne pondérée.",
      "S/P net : (charges de sinistres − charges cédées) / (primes acquises − primes cédées) ; charges cédées = part des réassureurs dans les prestations payées et dans les charges de provisions.",
      "Groupes : vision consolidée sans élimination (somme des comptes publiés des sociétés). Un poste manquant chez une société rend le poste du groupe non disponible.",
      "ND : non disponible. s. o. : sans objet (activité non exercée). n. p. : non publié par la compagnie. Aucune valeur n'est estimée, sauf la marge de solvabilité, calculée selon les articles 58 et 58 bis du Code des assurances.",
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
      "غ.م: غير متوفر. لا ينطبق: نشاط غير ممارس. غ.ن: غير منشور من الشركة. لا تُقدَّر أي قيمة باستثناء هامش الملاءة المحتسب حسب الفصلين 58 و58 مكرر من مجلة التأمين.",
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

/** Rapport de toutes les compagnies : aucune n'est mise en avant, couleurs de l'observatoire. */
export const TOUTES = "toutes";
export const entiteMarche = (locale: SiteLocale): Entite => ({
  id: TOUTES, type: "groupe", categorie: "marche", nom: getRapportDict(locale).marcheTitre, cle: "marche", membres: [], logo: null, annees: {},
  couleur: { clair: "#1550e0", sombre: "#8fb0ff" } as Entite["couleur"],
});

/** Colonnes des tableaux « par société » : vision consolidée (un groupe remplace ses sociétés), les dix premières
 *  par primes émises, plus la compagnie choisie si elle n'y figure pas. Le réassureur est exclu. */
export function consolidated(b: Benchmark, year: number, focus: Entite, max = 10): Entite[] {
  const inGroup = new Set(b.entites.filter((e) => e.type === "groupe").flatMap((g) => g.membres));
  const pool = b.entites.filter((e) => e.categorie !== "reassurance" && (e.type === "groupe" || !inGroup.has(e.membres[0]!)));
  const prime = (e: Entite) => e.annees[String(year)]?.v["F.total"] ?? -1;
  if (focus.id === TOUTES) return pool.sort((x, y) => prime(y) - prime(x));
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
  const code = branch === "global" ? "rt_pa.global" : `sp_brut.${branch}`;
  const motifs = cols.map((e) => motifAbsence(e, code, year));
  const rows: Row[] = posts.map((k) => ({ label: t.rows[k]!, fmt: "mdt", cells: cols.map((e) => mdt(get(e, k))), motifs }));
  const ratios: [string, string, string, "up" | "down"][] = branch === "global" || branch === "vie"
    ? [["rca", "rt", "pe", "up"]]
    : [["mt", "ss", "pe", "up"], ["mf", "sf", "pe", "up"], ["tc", "facq", "pa", "down"], ["tf", "fadm", "pa", "down"], ["rca", "rt", "pe", "up"]];
  for (const [k, n, d, sens] of ratios) rows.push({ label: t.rows[k]!, fmt: "pct", ratio: true, sens, motifs, cells: cols.map((e) => ratio(get(e, n), get(e, d))) });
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
    sens: inds[0]!.sens, cells: inds.flatMap((i) => ys.map((y) => valueOf(e, i.code, y))), motifs: inds.flatMap((i) => ys.map((y) => motifAbsence(e, i.code, y))),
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
    rows: sorted.map((e) => ({ label: e.nom, focus: e.id === focus.id, fmt: "pct" as const, sens: "up" as const, cells: codes.map((c) => valueOf(e, c, year)), motifs: codes.map((c) => motifAbsence(e, c, year)) })),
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
    ...(focus.id === TOUTES ? [] : [cessionTable(b, focus, year, locale)]),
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
  /** Colonne de la compagnie dans un en-tête ; ligne de référence ; une ligne sur deux. */
  focusHead: string; focusHeadInk: string; ref: string; refInk: string; zebra: string;
}

/** Encre d'un aplat : celle du site, ou noir/blanc quand une couleur moyenne ne lui laisse pas 4,5:1. */
const encre = (fond: string) => hex([inkOn(fond), "#ffffff", "#000000"].find((c) => contraste(c, fond) >= 4.5) ?? "#000000");

/** Palette de l'export : la charte du logo (la même que le Word et le PDF), sur fond blanc ou sur fond sombre teinté. */
export function palette(e: Entite, theme: Theme): Palette {
  const ch = charteDe(e), fond = hex(ch.fond), accent = hex(ch.accent), commun = { brand2: accent, focusHead: accent, focusHeadInk: encre(ch.accent) };
  if (theme === "clair") return { ...commun, bg: "FFFFFF", surface: "FFFFFF", head: fond, headInk: "FFFFFF", ink: "0B1630", ink2: "4A5878", line: "DFE5EF", brand: fond, brandInk: "FFFFFF",
    brandSoft: hex(ch.moyen), zebra: hex(ch.doux), ref: hex(ch.sombre), refInk: "FFFFFF", good: "CDEBD6", mid: "FFF0C2", bad: "F9CFCC", heatInk: "0B1630" };
  const surface = mix(fond, "0B0F19", 0.78);
  let brand = hex(e.couleur.sombre); // éclaircie au besoin : elle sert aussi aux titres
  while (contraste(`#${brand}`, `#${surface}`) < 4.6) brand = mix(brand, "FFFFFF", 0.06);
  const head = mix(fond, "000000", 0.3);
  return { ...commun, bg: mix(fond, "080B12", 0.88), surface, head, headInk: "F1F5FB", ink: "E8EEF8", ink2: "AAB6CF", line: mix(surface, "FFFFFF", 0.14), brand, brandInk: encre(`#${brand}`),
    brandSoft: mix(surface, brand, 0.28), zebra: mix(surface, "FFFFFF", 0.04), ref: head, refInk: "F1F5FB", good: "1E5A3A", mid: "5A4D17", bad: "6A2328", heatInk: "F1F5FB" };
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

export function fileName(kind: "pptx" | "xlsx" | "docx" | "pdf", e: Entite, year: number, locale: SiteLocale, theme: Theme): string {
  const slug = e.cle.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (kind === "docx" || kind === "pdf") return `${getRapportDict(locale).fichier}-${slug}-${year}-${locale}.${kind}`;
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
  wrap?: boolean; align?: "left" | "center" | "right"; borderColor?: string; bottomBorderColor?: string; bottomBorderStyle?: "medium" | "thin"; alignVertical?: "center"; height?: number; fontSize?: number; span?: number } | null;

export interface ExportInput {
  b: Benchmark; focus: Entite; year: number; mode: string; members: Entite[]; peerOf: (y: number) => Entite[]; locale: SiteLocale; theme: Theme; site: string;
}

/** « Toutes les compagnies » : la référence est toujours le marché entier. */
const avecReference = <X extends ExportInput>(x: X): X => (x.focus.id === TOUTES ? { ...x, peerOf: () => marketMembers(x.b) } : x);

/** Le rapport d'analyse du contenu exporté : les quatre fichiers disent la même chose. */
export function rapportDe(x: Omit<ExportInput, "theme" | "members">): Rapport {
  const tout = x.focus.id === TOUTES;
  return construireRapport({ b: x.b, year: x.year, locale: x.locale, site: x.site, focus: tout ? undefined : x.focus,
    modeNom: tout ? T[x.locale].modes.marche! : T[x.locale].modes[x.mode] ?? x.mode, peerOf: tout ? () => marketMembers(x.b) : x.peerOf });
}

/** Nombre contenu dans une case du rapport (« −3,2 % », « 1 234,5 », « +2,1 pt »), avec son format Excel ; null si c'est du texte. */
export function nombreDe(s: string, locale: SiteLocale): { v: number; format: string } | null {
  const net = s.replace(/[\u200e\u200f\u2066-\u2069]/g, "").replace(/[\u00a0\u202f]/g, " ").trim();
  const m = /^([+−-]?)([\d ,.]*\d)(?: ?(%|x|pt|نقطة))?$/.exec(net);
  if (!m) return null;
  const brut = m[2]!.replace(/ /g, ""), virgule = locale !== "en";
  const v = Number(virgule ? brut.replace(/\./g, "").replace(",", ".") : brut.replace(/,/g, ""));
  if (!Number.isFinite(v)) return null;
  const d = (virgule ? brut.split(",")[1] : brut.split(".")[1])?.length ?? 0, z = d ? `0.${"0".repeat(d)}` : "0", u = m[3];
  const signe = m[1] === "−" || m[1] === "-" ? -1 : 1, base = u === "%" ? `${z}%` : u ? `${z}" ${u}"` : `#,##${z}`;
  return { v: (signe * v) / (u === "%" ? 100 : 1), format: m[1] === "+" || u === "pt" || u === "نقطة" ? `+${base};-${base}` : base };
}

export async function buildBenchXlsx(entree: ExportInput & { logoUrl?: string | null }): Promise<Blob> {
  const x = avecReference(entree);
  const { default: writeXlsxFile } = await import("write-excel-file/browser");
  const { b, focus, year, locale, theme } = x;
  const t = T[locale];
  const p = palette(focus, theme);
  const plan = buildPlan(b, focus, year, x.mode, x.peerOf, locale), rap = rapportDe(x), tr = getRapportDict(locale), tout = focus.id === TOUTES;
  const rtl = locale === "ar";
  const c = (s: string) => `#${s}`;
  const octets = (data: string) => new Blob([Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (z) => z.charCodeAt(0))], { type: "image/png" });
  const logo = await logoData(entree.logoUrl ?? null, 600);
  /** Logo à sa taille (px), dans une boîte ; un petit logo n'est pas agrandi jusqu'au flou. */
  const imageLogo = (l: number, h: number, o: { offsetX?: number; offsetY?: number }) => {
    const w = Math.min(l, h * logo!.ratio, logo!.px * 1.1), ht = w / logo!.ratio;
    return { content: octets(logo!.data), contentType: "image/png", width: Math.round(w), height: Math.round(ht), dpi: 96, anchor: { row: 1, column: 1 }, offsetX: o.offsetX ?? 0, offsetY: Math.round((o.offsetY ?? 0) + (h - ht) / 2), title: focus.nom };
  };
  const base = { alignVertical: "center" as const, backgroundColor: c(p.surface), textColor: c(p.ink), borderColor: c(p.line) };
  const rlm = rtl ? "\u200f" : ""; // phrase arabe qui commence par un nom latin
  const title = (s: string): XCell => ({ value: s && rlm + s, fontWeight: "bold", fontSize: 14, backgroundColor: c(p.bg), textColor: c(p.brand),
    bottomBorderColor: c(p.brand2), bottomBorderStyle: "medium", height: 24 });
  const sub = (s: string): XCell => ({ value: s && rlm + s, backgroundColor: c(p.bg), textColor: c(p.ink2) });
  const head = (s: string, focusCol = false): XCell => ({ value: s, fontWeight: "bold", wrap: true, align: "center", alignVertical: "center",
    backgroundColor: c(focusCol ? p.focusHead : p.head), textColor: c(focusCol ? p.focusHeadInk : p.headInk), borderColor: c(p.line), bottomBorderColor: c(p.brand2), bottomBorderStyle: "medium" });
  const fmtX = (f: Fmt) => (f === "mdt" ? "#,##0.00" : f === "x" ? '0.00" x"' : f === "rank" || f === "nb" ? "#,##0" : f === "kdt" ? "#,##0," : "0.0%");
  const pad = (row: XCell[], n: number): XCell[] => { // le filet d'un titre court sur toute la largeur
    const f = row[0]?.bottomBorderStyle === "medium" && row[0].fontSize === 14 ? { bottomBorderColor: c(p.brand2), bottomBorderStyle: "medium" as const } : {};
    return [...row, ...Array.from({ length: Math.max(0, n - row.length) }, () => ({ value: null, backgroundColor: c(p.bg), ...f }))];
  };
  /** Hauteur d'une ligne d'en-têtes : celle du texte le plus long, mot à mot, dans la largeur de sa colonne. */
  const hauteTete = (row: XCell[], first: number, rest: number): XCell[] => {
    if (!row.some((z) => z?.fontWeight === "bold" && z.wrap && z.align === "center")) return row;
    const lignes = row.map((z, k) => {
      if (typeof z?.value !== "string") return 1;
      const max = (k ? rest * (z.span ?? 1) : first) * 0.84;
      let n = 1, l = 0;
      for (const mot of z.value.split(" ")) { const m = mot.length + (l ? 1 : 0); if (l && l + m > max) { n++; l = mot.length; } else l += m; n += Math.max(0, Math.ceil(l / max) - 1); if (l > max) l %= max; }
      return n;
    });
    return [{ ...(row[0] ?? { value: null }), height: 8 + 13.5 * Math.max(...lignes) }, ...row.slice(1)];
  };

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
    for (const [n, r] of tb.rows.entries()) {
      const nu = n % 2 ? p.zebra : p.surface;
      const strong = r.focus || r.reference;
      const lab: XCell = { value: r.label, fontWeight: strong || r.ratio ? "bold" : undefined, ...base,
        backgroundColor: c(r.focus ? p.brand : r.reference ? p.ref : nu), textColor: c(r.focus ? p.brandInk : r.reference ? p.refInk : p.ink) };
      const cells: XCell[] = r.cells.map((val, i) => {
        // coloration : par colonne pour les tableaux en lignes, par ligne pour les comptes techniques
        const colVals = tb.focusCol !== undefined ? r.cells : tb.rows.filter((z) => !z.reference).map((z) => z.cells[i] ?? null);
        const h = tb.focusCol !== undefined ? (r.ratio ? heat(colVals, i, r.sens, p) : null) : heat(colVals, tb.rows.filter((z) => !z.reference).indexOf(r), r.sens, p);
        const isFocus = r.focus || (tb.focusCol !== undefined && i === tb.focusCol);
        return {
          ...base, value: val, type: val === null ? undefined : Number, format: fmtX(r.cellFmt?.[i] ?? r.fmt), align: "right",
          ...(val === null ? { value: mention(r.motifs?.[i], locale), type: String } : {}),
          backgroundColor: c(h ?? (isFocus ? p.brandSoft : r.reference ? p.ref : nu)),
          textColor: c(h ? p.heatInk : r.reference ? p.refInk : p.ink), fontWeight: strong || isFocus ? "bold" : undefined,
        };
      });
      out.push([lab, ...cells]);
    }
    if (tb.note) out.push(pad([sub(tb.note)], width));
    return out;
  };

  const sheets: { sheet: string; data: XCell[][]; columns: { width: number }[]; rightToLeft?: boolean; showGridLines?: boolean; stickyRowsCount?: number; stickyColumnsCount?: number; images?: unknown[] }[] = [];
  const add = (name: string, data: XCell[][], first = 38, rest = 11, fige?: { stickyRowsCount: number; stickyColumnsCount: number }) => {
    const n = Math.max(1, ...data.map((r) => r.length));
    // une case « ND » est du texte : pas de format numérique (write-excel-file le refuse)
    const clean = [[{ value: null, height: 40, backgroundColor: c("FFFFFF") } as XCell, ...Array.from({ length: n - 1 }, () => ({ value: null, backgroundColor: c("FFFFFF") }) as XCell)], ...data.map((r) => hauteTete(r, first, rest))].map((r) => r.map((cell) => (cell && typeof cell.value === "string" && cell.type !== "Formula" ? { ...cell, type: String, format: undefined } : cell)));
    sheets.push({ sheet: name.slice(0, 31), data: clean, rightToLeft: rtl, showGridLines: false, ...fige, ...(logo ? { images: [imageLogo(240, 42, { offsetX: 4, offsetY: 5 })] } : {}), columns: [{ width: first }, ...Array.from({ length: n - 1 }, () => ({ width: rest }))] });
  };

  // Analyse : le rapport complet, texte et tableaux (les nombres restent des nombres)
  const LARG = 11, vide = () => ({ value: null, backgroundColor: c(p.bg) }) as XCell;
  const phrase = (s: string, o: Partial<NonNullable<XCell>> = {}): XCell[] => [
    { value: s, wrap: true, span: LARG, backgroundColor: c(p.bg), textColor: c(p.ink), alignVertical: "center", height: 2 + 15 * Math.ceil(s.length / 175), ...o } as XCell, ...Array.from({ length: LARG - 1 }, () => null)];
  const fondTon = (q: Ton | undefined) => (q === "bon" ? p.good : q === "mauvais" ? p.bad : null);
  const analyse: XCell[][] = [pad([title(`${rap.titre} — ${rap.sousTitre}`)], LARG), phrase(rap.mention, { textColor: c(p.ink2) }), phrase(rap.avertissement, { textColor: c(p.ink2) })];
  let chapitre = "";
  for (const z of rap.blocs) {
    if (z.g === "h1") chapitre = z.id ?? "";
    if (["lexique", "methode"].includes(chapitre) && z.g === "lien") continue; // les liens sont dans la feuille « Méthode et sources »
    if (z.g === "h1") analyse.push(pad([vide()], LARG), pad([title(z.x)], LARG));
    else if (z.g === "h2") analyse.push(phrase(z.x, { fontWeight: "bold", textColor: c(p.brand) }));
    else if (z.g === "p" || z.g === "note") analyse.push(phrase(z.x, z.g === "note" ? { textColor: c(p.ink2) } : {}));
    else if (z.g === "puce") analyse.push(phrase(`${z.ton === "bon" ? "▲" : z.ton === "mauvais" ? "▼" : "•"} ${z.x}`, fondTon(z.ton) ? { backgroundColor: c(fondTon(z.ton)!), textColor: c(p.heatInk) } : {}));
    else if (z.g === "tableau") {
      if (z.titre) analyse.push(phrase(z.titre, { fontWeight: "bold" }));
      analyse.push(z.texte ? z.tete.flatMap((h, k) => (k < z.tete.length - 1 ? [head(h)] : [{ ...head(h)!, span: LARG - k }, ...Array.from({ length: LARG - k - 1 }, () => null)])) : pad(z.tete.map((h) => head(h)), LARG));
      for (const [nl, l] of z.lignes.entries()) analyse.push(pad(l.c.map((s, k) => {
        const n = k && !z.texte ? nombreDe(s, locale) : null, f = fondTon(l.tons?.[k]);
        const long = z.texte && k === l.c.length - 1; // la dernière colonne d'un tableau de texte occupe toute la largeur
        return { ...base, backgroundColor: c(f ?? (l.fort ? p.brandSoft : nl % 2 ? p.zebra : p.surface)), textColor: c(f ? p.heatInk : p.ink), fontWeight: l.fort ? "bold" : undefined, wrap: !n,
          ...(n ? { value: n.v, type: Number, format: n.format, align: "right" } : { value: s, align: k && !z.texte ? "right" : undefined }),
          ...(long ? { span: LARG - k, height: 15 * Math.ceil(s.length / 110) } : {}) } as XCell;
      }).concat(z.texte ? Array.from({ length: LARG - l.c.length }, () => null) : []), LARG));
      analyse.push(pad([vide()], LARG));
    }
  }
  add(tr.feuilles.analyse, analyse, 44, 15);

  // 1. Indicateurs : la compagnie et la référence, indicateur par indicateur, sur les exercices
  const ys = b.annees;
  if (!tout) {
  const ind1: XCell[][] = [pad([title(`${t.deck} — ${focus.nom}`)], 2 + ys.length * 2), pad([sub(fill(t.sub, { y: year }))], 2),
    [head(t.indicator), ...ys.map((y) => head(`${focus.nom} ${y}`, true)), ...ys.map((y) => head(`${t.ref} ${y}`))]];
  for (const i of b.indicateurs) {
    ind1.push([{ ...base, value: label(i, locale) },
      ...ys.map((y) => { const val = valueOf(focus, i.code, y); return { ...base, backgroundColor: c(p.brandSoft), value: val ?? mention(motifAbsence(focus, i.code, y), locale), type: val === null ? String : Number, format: fmtX(fmtOfUnit(i.unite)), align: "right" as const }; }),
      ...ys.map((y) => { const val = aggregate(b, i, x.peerOf(y), y).value; return { ...base, value: val ?? t.na, type: val === null ? String : Number, format: fmtX(fmtOfUnit(i.unite)), align: "right" as const }; })]);
  }
  add(t.sheets[0]!, ind1, 52, 14);
  }
  const by = (k: number) => plan.tables.filter((tb) => plan.sheetOf[tb.id] === k);
  for (let k = 1; k <= 12; k++) {
    const tbs = by(k);
    if (!tbs.length) continue;
    const data: XCell[][] = [];
    for (const tb of tbs) { data.push(...tableRows(tb), [null]); }
    add(t.sheets[k]!, data, 36, k === 10 ? 14 : 9);
  }
  // tous les ratios et tous les montants publiés, compagnie par compagnie (valeurs exactes, sans arrondi)
  const gens = [...b.entites].filter((e) => e.categorie !== "reassurance").sort((e, f) => (e.type === f.type ? (v(f, year, "F.total") ?? -1) - (v(e, year, "F.total") ?? -1) : e.type === "societe" ? -1 : 1));
  const fige = { stickyRowsCount: 4, stickyColumnsCount: 1 };
  const moi = (e: Entite) => e.id === focus.id;
  for (const y of [...ys].reverse()) {
    add(`${tr.feuilles.ratios} ${y}`, [pad([title(`${tr.feuilles.ratios} ${y}`)], gens.length + 2), pad([sub(tr.absences)], gens.length + 2),
      [head(t.indicator), ...gens.map((e) => head(e.nom, moi(e))), head(t.ref)],
      ...b.indicateurs.map((i, ni) => [{ ...base, backgroundColor: c(ni % 2 ? p.zebra : p.surface), value: label(i, locale) } as XCell, ...[...gens.map((e) => ({ x: valueOf(e, i.code, y), m: mention(motifAbsence(e, i.code, y), locale), moi: moi(e) })),
        { x: aggregate(b, i, marketMembers(b), y).value, m: t.na, moi: false }].map((q) => ({ ...base, backgroundColor: c(q.moi ? p.brandSoft : ni % 2 ? p.zebra : p.surface), value: q.x ?? q.m, type: q.x === null ? String : Number, format: fmtX(fmtOfUnit(i.unite)), align: "right" }) as XCell)])], 52, 14, fige);
  }
  const postes = Object.keys(b.libelles).filter((k) => gens.some((e) => v(e, year, k) !== null));
  for (const y of [...ys].reverse().slice(0, 2)) {
    add(`${tr.feuilles.montants} ${y}`, [pad([title(`${tr.feuilles.montants} ${y}`)], gens.length + 1), pad([sub(tr.feuilles.montantsNote)], gens.length + 1),
      [head(tr.feuilles.poste), ...gens.map((e) => head(e.nom, moi(e)))],
      ...postes.map((k, nk) => { const br = k.includes(".") && !k.startsWith("F.") && !k.startsWith("SOL") && !k.startsWith("EFF") ? k.split(".")[0]! : null; return [{ ...base, backgroundColor: c(nk % 2 ? p.zebra : p.surface), value: br && locale !== "en" && !nomPoste(b, k, locale).includes(branchName(b, br, locale)) ? `${nomPoste(b, k, locale)} — ${branchName(b, br, locale)}` : nomPoste(b, k, locale) } as XCell,
        ...gens.map((e) => { const q = v(e, y, k); return { ...base, backgroundColor: c(moi(e) ? p.brandSoft : nk % 2 ? p.zebra : p.surface), value: q ?? "—", type: q === null ? String : Number, format: "#,##0", align: "right" } as XCell; })]; })], 52, 15, fige);
  }
  // points d'attention
  if (!tout) {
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
  }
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
  // couverture : le dessin de la charte, puis le sommaire cliquable des feuilles et le statut du document
  const png = await pngGraphique(svgCouverturePaysage(rap.couverture, charteDe(focus), rtl, { titre: rap.titre, sous: rap.sousTitre, mention: rap.mention, site: t.site }), 1.5);
  const blanc = (height?: number): XCell[] => [{ value: null, height, backgroundColor: c(p.bg) } as XCell, { value: null, backgroundColor: c(p.bg) } as XCell];
  const large = (s: string, o: Partial<NonNullable<XCell>> = {}): XCell[] => [{ value: s, type: String, wrap: true, span: 2, height: 15 * Math.ceil(s.length / 165), backgroundColor: c(p.bg), textColor: c(p.ink2), ...o } as XCell, null];
  const noms = sheets.map((z) => z.sheet), moitie = Math.ceil(noms.length / 2);
  const versFeuille = (nom: string | undefined, n: number): XCell => (nom === undefined ? blanc()[1]! : { value: `HYPERLINK("#'${nom.replace(/'/g, "''")}'!A1","${nom}")`, type: "Formula", height: 20, fontSize: 12, textColor: c(p.brand), backgroundColor: c(n % 2 ? p.zebra : p.bg),
    bottomBorderColor: c(p.line), bottomBorderStyle: "thin", alignVertical: "center" } as XCell);
  const couv: XCell[][] = [
    ...(png ? Array.from({ length: 32 }, () => blanc(15)) : [[{ value: rap.titre, fontWeight: "bold", fontSize: 26, backgroundColor: c(p.head), textColor: c(p.headInk), height: 46 } as XCell, { value: null, backgroundColor: c(p.head) } as XCell], large(`${rap.sousTitre} · ${rap.mention}`)]),
    blanc(12), [title(t.summary), title("")],
    ...Array.from({ length: moitie }, (_, k) => [versFeuille(noms[k], k), versFeuille(noms[k + moitie], k)]),
    blanc(12), [title(tr.couv.titre), title("")], large(rap.avertissement), large(rap.couverture.statut), ...(png ? [large(rap.couverture.legende)] : []),
  ];
  const L = 1120;
  sheets.unshift({ sheet: tr.couv.feuille, data: couv, rightToLeft: rtl, showGridLines: false, columns: [{ width: 80 }, { width: 80 }],
    ...(png ? { images: [{ content: octets(png.data), contentType: "image/png", width: L, height: 630, dpi: 96, anchor: { row: 1, column: 1 }, title: rap.titre, description: `${rap.titre}, ${rap.sousTitre}. ${rap.couverture.chiffres.map((z) => `${z.nom} : ${z.valeur}`).join(", ")}. ${rap.couverture.legende}` },
      ...(logo ? [imageLogo(300, 92, { offsetX: 51, offsetY: 14 })] : [])] } : {}) });
  const blob = await writeXlsxFile(sheets as never, { fontFamily: rtl ? "Arial" : "Calibri", fontSize: 10 } as never).toBlob();
  return conformXlsx(blob, true, charteDe(focus).fond, 1, rtl);
}

// ------------------------------------------------------------------------------------------------ PowerPoint

/** Logo réduit (au plus 480 × 240 px, PNG) avec ses proportions ; null si l'image n'est pas lisible ou hors navigateur. */
/** Marque de l'observatoire (public/favicon.svg, sans fond) pour le rapport de toutes les compagnies. */
export const LOGO_SITE = `data:image/svg+xml,${encodeURIComponent('<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path fill="#0a1a3f" d="M32 3 L57 12 V30 C57 46 46 56 32 61 C18 56 7 46 7 30 V12 Z"/><rect x="17" y="34" width="8" height="14" rx="2" fill="#6e9bff"/><rect x="28" y="26" width="8" height="22" rx="2" fill="#a9c2ff"/><rect x="39" y="17" width="8" height="31" rx="2" fill="#fff"/><circle cx="43" cy="12" r="4" fill="#e70013"/></svg>')}`;

export async function logoData(src: string | null, max = 480): Promise<{ data: string; ratio: number; px: number } | null> {
  if (!src || typeof document === "undefined") return null;
  try {
    const img = new Image();
    await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error("logo")); img.src = src; });
    const k = Math.min(1, max / img.naturalWidth, max / 2 / img.naturalHeight);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return { data: c.toDataURL("image/png"), ratio: c.width / c.height, px: c.width };
  } catch { return null; }
}

/** Position d'une image de proportions `ratio` centrée dans une boîte, sans déformation. */
export function fit(ratio: number, box: { x: number; y: number; w: number; h: number }) {
  const w = Math.min(box.w, box.h * ratio), h = w / ratio;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

export async function buildBenchPptx(entree: ExportInput & { logoUrl: string | null }): Promise<Blob> {
  const x = avecReference(entree);
  const { default: PptxGenJS } = await import("pptxgenjs");
  const { b, focus, year, locale, theme } = x;
  const t = T[locale];
  const p = palette(focus, theme);
  const plan = buildPlan(b, focus, year, x.mode, x.peerOf, locale), rap = rapportDe(x), tr = getRapportDict(locale), tout = focus.id === TOUTES;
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

  /** Sens de lecture : à répéter sur chaque morceau de texte, sinon une phrase arabe se lit à l'envers. */
  const sens = { rtlMode: rtl, align: base.align };
  const ch = charteDe(focus), sections: { nom: string; page: number }[] = [];
  /** Nouvelle partie : numérotée dans le sommaire et sur chacune de ses diapositives. */
  const partie = (nom: string) => { sections.push({ nom, page: n + 1 }); };
  const X = (x0: number, w: number) => (rtl ? W - x0 - w : x0);
  const plat = (color: string) => ({ fill: { color }, line: { color, width: 0 } });
  /** Logo collé au bord de fin de lecture (ou de début), jamais agrandi jusqu'au flou. */
  const poseLogo = (s: ReturnType<typeof pptx.addSlide>, bord: number, yc: number, wMax: number, hMax: number, fin: boolean) => {
    if (!logo) return 0;
    const w = Math.min(wMax, hMax * logo.ratio, logo.px / 90), h = w / logo.ratio, x0 = X(fin ? W - bord - w : bord, w);
    if (theme === "sombre" && fin) s.addShape("rect", { x: x0 - 0.12, y: yc - h / 2 - 0.08, w: w + 0.24, h: h + 0.16, ...plat("FFFFFF") });
    s.addImage({ data: logo.data, x: x0, y: yc - h / 2, w, h, altText: focus.nom });
    return w;
  };

  const frame = (title: string, subtitle: string | undefined, src: string) => {
    const s = pptx.addSlide(), num = sections.length;
    n++;
    s.background = { color: p.bg };
    if (num) s.addText(iso(String(num)), { ...base, x: X(0.55, 0.52), y: 0.3, w: 0.52, h: 0.52, margin: 0, fontSize: 17, bold: true, color: p.headInk, fill: { color: p.head }, align: "center", valign: "middle" });
    const x0 = num ? 1.22 : 0.55, w = W - x0 - 3.1;
    s.addText(title, { ...base, x: X(x0, w), y: 0.2, w, h: 0.5, margin: 0, fontSize: 23, bold: true, color: p.brand, valign: "middle" });
    if (subtitle) s.addText(subtitle, { ...base, x: X(x0, w), y: 0.68, w, h: 0.28, margin: 0, fontSize: 12, color: p.ink2, valign: "middle" });
    poseLogo(s, 0.55, 0.55, 2.3, 0.62, true);
    // filet aux deux couleurs du logo
    s.addShape("rect", { x: X(0.55, W - 1.1), y: 1.08, w: W - 1.1, h: 0.03, ...plat(p.brand) });
    s.addShape("rect", { x: X(0.55, 1.5), y: 1.06, w: 1.5, h: 0.07, ...plat(p.brand2) });
    s.addText(fill(t.footer, { s: src, u: x.site }), { ...base, x: X(0.55, W - 2.2), y: H - 0.4, w: W - 2.2, h: 0.3, margin: 0, fontSize: 8, color: p.ink2 });
    s.addText(iso(String(n)), { ...base, x: X(W - 1.05, 0.5), y: H - 0.4, w: 0.5, h: 0.3, margin: 0, fontSize: 10, bold: true, color: p.brand, align: rtl ? "left" : "right" });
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
      return { text: i === 0 ? h : iso(h), options: { ...cellOpt(fc ? p.focusHead : p.head, fc ? p.focusHeadInk : p.headInk, true), align: i === 0 ? base.align : "center" } };
    }));
    const body = tb.rows.filter((r) => !r.reference);
    for (const [nr, r] of tb.rows.entries()) {
      const nu = nr % 2 ? p.zebra : p.surface;
      const labFill = r.focus ? p.brand : r.reference ? p.ref : r.ratio ? p.brandSoft : nu;
      const labInk = r.focus ? p.brandInk : r.reference ? p.refInk : p.ink;
      rows.push([{ text: r.label, options: { ...cellOpt(labFill, labInk, !!(r.focus || r.reference || r.ratio)) } },
        ...r.cells.map((val, i) => {
          const colVals = tb.focusCol !== undefined ? r.cells : body.map((z) => z.cells[i] ?? null);
          const h = tb.focusCol !== undefined ? (r.ratio ? heat(colVals, i, r.sens, p) : null) : (r.reference ? null : heat(colVals, body.indexOf(r), r.sens, p));
          const isFocus = r.focus || (tb.focusCol !== undefined && i === tb.focusCol);
          const f = r.cellFmt?.[i] ?? r.fmt;
          return { text: val === null ? mention(r.motifs?.[i], locale) : iso(fmtCell(val, f, locale, wide ? 0 : f === "pct" ? 1 : undefined)),
            options: { ...cellOpt(h ?? (isFocus ? p.brandSoft : r.reference ? p.ref : nu), h ? p.heatInk : r.reference ? p.refInk : p.ink, isFocus || !!r.reference), align: "right" } };
        })]);
    }
    const nCols = tb.head.length;
    const first = wide ? 2.0 : Math.min(3.4, area.w * 0.32);
    const rest = (area.w - first) / Math.max(1, nCols - 1);
    // en-tête des comptes techniques : les noms de groupes passent sur plusieurs lignes, on lui réserve la place d'une ligne de plus
    const rowH = Math.min(0.42, area.h / Math.max(1, rows.length + (tb.focusCol !== undefined ? 1 : 0)));
    s.addTable(rows as never, { ...base, x: area.x, y: area.y, w: area.w, colW: [first, ...Array.from({ length: nCols - 1 }, () => rest)],
      fontSize: nCols > 25 ? 7 : wide ? 7.5 : nCols > 9 ? 8.5 : 10, rowH, valign: "middle", margin: wide ? 0.02 : 0.04, border: { type: "solid", pt: 0.5, color: p.line }, autoPage: false });
  };

  const chartFor = (s: ReturnType<typeof frame>, i: Indicateur, area: { x: number; y: number; w: number; h: number }) => {
    const k = unitFormat(i.unite, locale).scale;
    const r = (val: number | null) => (val === null ? null : Math.round(val * k * 10) / 10);
    const labels = b.annees.map(String);
    s.addChart("bar", [
      { name: focus.nom, labels, values: b.annees.map((y) => r(valueOf(focus, i.code, y))) as number[] },
      { name: T[locale].ref, labels, values: b.annees.map((y) => r(aggregate(b, i, x.peerOf(y), y).value)) as number[] },
    ], {
      x: area.x, y: area.y, w: area.w, h: area.h, barDir: "col", chartColors: [p.brand, theme === "sombre" ? p.ink2 : "9AA6BF"], showLegend: true, legendPos: "b",
      legendColor: p.ink2, legendFontFace: font, legendFontSize: 10, catAxisLabelColor: p.ink2, valAxisLabelColor: p.ink2,
      catAxisLabelFontFace: font, valAxisLabelFontFace: font, valGridLine: { color: p.line, size: 0.5 }, showValue: true,
      dataLabelColor: p.ink, dataLabelFontSize: 9, dataLabelFormatCode: i.unite === "x" ? "0.0" : i.unite === "%" ? '0.0"%"' : "#,##0", valAxisHidden: true,
      showTitle: true, title: label(i, locale), titleColor: p.ink, titleFontFace: font, titleFontSize: 11,
      plotArea: { fill: { color: p.bg } }, barGapWidthPct: 60,
    } as never);
  };

  // 1. couverture : la même que celle du Word et du PDF, en paysage ; les textes restent modifiables
  const cover = pptx.addSlide(), cv = rap.couverture, f = PAYSAGE, po = (u: number) => u / 96;
  n++;
  const fondCouv = await pngGraphique(svgCouverture(cv, ch, rtl, undefined, f), 1.5);
  if (fondCouv) cover.addImage({ data: fondCouv.data, x: 0, y: 0, w: W, h: H, altText: cv.legende });
  else { // hors navigateur : bande blanche, filet et aplat
    cover.addShape("rect", { x: 0, y: po(f.bande), w: W, h: po(f.filet), ...plat(hex(ch.accent)) });
    cover.addShape("rect", { x: 0, y: po(f.bande + f.filet), w: W, h: H - po(f.bande + f.filet), ...plat(hex(ch.fond)) });
  }
  const m0 = po(f.marge), blanc = { ...base, margin: 0, color: "FFFFFF" };
  poseLogo(cover, m0, po(f.bande / 2), 3.3, 1.02, false);
  cover.addText(t.site, { ...base, margin: 0, x: X(W - m0 - 4, 4), y: po(f.bande / 2) - 0.2, w: 4, h: 0.4, fontSize: 13, color: "4A5878", align: rtl ? "left" : "right", valign: "middle" });
  const { lignes, taille } = titrePaysage(rap.titre), hT = lignes.length * taille * 1.15 / 96;
  cover.addText(rap.titre, { ...blanc, x: X(m0, 6.5), y: 1.72, w: 6.5, h: hT + 0.1, fontSize: Math.round(taille * 0.75), bold: true, valign: "top" });
  cover.addText([rap.sousTitre, rap.mention].map((s) => ({ text: s, options: { ...sens, breakLine: true } })), { ...blanc, x: X(m0, 6), y: 1.95 + hT, w: 6, h: 0.75, fontSize: 16, valign: "top" });
  cv.chiffres.forEach((z, k) => {
    const pasC = po(f.chiffres.l) / cv.chiffres.length;
    cover.addText([{ text: z.nom, options: { ...sens, fontSize: 11, breakLine: true } }, { text: z.valeur, options: { ...sens, fontSize: 20, bold: true } }], { ...blanc, x: X(m0 + k * pasC, pasC - 0.1), y: po(f.chiffres.y) + 0.08, w: pasC - 0.1, h: 0.65, valign: "top" });
  });
  cover.addText(cv.statut, { ...blanc, x: X(m0, 6.5), y: 6.75, w: 6.5, h: 0.45, fontSize: 9, valign: "top" });

  // 2. sommaire : rempli à la fin, quand les numéros de diapositives sont connus
  const toc = frame(t.summary, `${focus.nom} · ${year}`, t.srcEF);

  // rapport d'analyse : un chapitre, une ou plusieurs diapositives (textes, puis tableaux et graphiques)
  const HORS = new Set(["position", "classements", "tableau", "lexique", "methode"]); // repris par les tableaux qui suivent
  const srcA = `${t.srcEF} · ${t.srcFtusa}`;
  type Texte = Exclude<Bloc, { g: "tableau" | "graphique" | "lien" }>;
  type Visuel = Extract<Bloc, { g: "tableau" | "graphique" }>;
  const poids = (z: Texte) => Math.ceil(z.x.length / 135) + (z.g === "h2" ? 0.9 : 0.35);
  const TONS = { bon: theme === "sombre" ? "53C556" : "1F8A4C", mauvais: theme === "sombre" ? "EB6263" : "C43D36" };
  const riche = (xs: Texte[]) => xs.flatMap((z) => {
    const o = { bold: z.g === "h2", fontSize: z.g === "h2" ? 17 : z.g === "note" ? 11 : 14, color: z.g === "h2" ? p.brand : z.g === "note" ? p.ink2 : p.ink, paraSpaceAfter: 8, rtlMode: rtl, align: base.align };
    const signe = z.g === "puce" ? [{ text: z.ton === "bon" ? "▲ " : z.ton === "mauvais" ? "▼ " : "• ", options: { ...o, color: z.ton ? TONS[z.ton] : p.brand } }] : [];
    return [...signe, { text: z.x, options: { ...o, breakLine: true } }];
  });
  const phrases = (titre: string, xs: Texte[]) => {
    let lot: Texte[] = [], n0 = 0;
    /** Les phrases se partagent la hauteur ; un constat est une ligne teintée, bordée de vert, de rouge ou de la marque. */
    const pose = () => {
      if (lot.length) {
        const s = frame(titre, `${focus.nom} · ${year}`, srcA), total = lot.reduce((a, z) => a + poids(z) + (z.g === "puce" ? 0.3 : 0), 0), pas = Math.min(0.42, 5.5 / total), grand = pas > 0.36;
        let y = 1.3;
        for (const z of lot) {
          const h = (poids(z) + (z.g === "puce" ? 0.3 : 0)) * pas, puce = z.g === "puce", avis = z.g === "puce" ? z.ton : undefined, ton = avis ? TONS[avis] : p.brand;
          if (puce) {
            s.addShape("rect", { x: 0.55, y, w: W - 1.1, h: h - 0.07, ...plat(p.zebra) });
            s.addShape("rect", { x: X(0.55, 0.07), y, w: 0.07, h: h - 0.07, ...plat(ton) });
          }
          const taille = z.g === "h2" ? 17 : z.g === "note" ? 11 : grand ? 15 : 13;
          s.addText([...(avis ? [{ text: avis === "bon" ? "▲  " : "▼  ", options: { ...sens, color: ton } }] : []), { text: z.x, options: { ...sens } }],
            { ...base, x: puce ? X(0.75, W - 1.5) : 0.55, y, w: W - (puce ? 1.5 : 1.1), h: h - 0.07, margin: 0, fontSize: taille, bold: z.g === "h2", color: z.g === "h2" ? p.brand : z.g === "note" ? p.ink2 : p.ink, valign: z.g === "h2" ? "bottom" : "middle", fit: "shrink" } as never);
          y += h;
        }
      }
      lot = []; n0 = 0;
    };
    xs.forEach((z, k) => {
      const suite = z.g === "h2" ? poids(z) + poids(xs[k + 1] ?? z) : poids(z); // un intertitre ne reste pas seul en bas
      if (n0 + suite > 17) pose();
      lot.push(z); n0 += poids(z);
    });
    pose();
  };
  const teintes = { ...TEINTES, fond: `#${p.surface}`, encre: `#${p.ink}`, encre2: `#${p.ink2}`, trait: `#${p.line}`, marque: `#${p.brand}`, bon: `#${TONS.bon}`, mauvais: `#${TONS.mauvais}` };
  /** Un tableau ou un graphique par diapositive ; un texte court passe au-dessus du premier. */
  const visuel = async (titre: string, z: Visuel, intro: Texte[]) => {
    const haut = intro.length ? 0.15 + intro.reduce((n, q) => n + poids(q), 0) * 0.3 : 0, y0 = 1.3 + haut;
    const neuve = (sousTitre?: string) => frame(titre, sousTitre ? `${sousTitre} · ${focus.nom}` : `${focus.nom} · ${year}`, srcA);
    const entete = (s: ReturnType<typeof neuve>) => { if (haut) s.addText(riche(intro), { ...base, x: 0.55, y: 1.25, w: W - 1.1, h: haut, valign: "top" } as never); };
    if (z.g === "graphique") {
      const png = await pngGraphique(svgGraphique(z.graph, z.titre, teintes, rtl));
      if (!png) return;
      const s = neuve(z.titre);
      entete(s);
      s.addImage({ data: png.data, altText: z.titre, ...fit(LARGEUR / hauteur(z.graph), { x: 0.55, y: y0, w: W - 1.1, h: 6.9 - y0 }) });
      return;
    }
    const n1 = z.tete.length, wT = W - 1.1, plein = (6.75 - y0) / (z.lignes.length + 1);
    const rang = z.texte ? Math.min(0.62, Math.max(0.5, plein)) : Math.min(z.lignes.length <= 8 ? 0.5 : 0.4, Math.max(0.27, plein)); // resserré plutôt qu'une ligne seule à la suite
    const w1 = z.texte ? (n1 === 2 ? 3 : 2.2) : n1 > 8 ? 2.6 : 3.4, lg = z.texte && n1 === 3 ? [2.2, 1.6, wT - 3.8] : [w1, ...Array.from({ length: n1 - 1 }, () => (wT - w1) / (n1 - 1))];
    for (let d = 0, page = 0; d < z.lignes.length; page++) {
      const y = page ? 1.3 : y0, place = Math.max(3, Math.floor((6.75 - y) / rang + 0.01) - 1), reste = z.lignes.length - d, par = Math.ceil(reste / Math.ceil(reste / place)), s = neuve(z.titre); // pages équilibrées
      if (!page) entete(s);
      s.addTable([z.tete.map((h, k) => ({ text: h, options: { ...cellOpt(p.head, p.headInk, true), align: k ? "center" : base.align } })),
        ...z.lignes.slice(d, d + par).map((l, nl) => l.c.map((q, k) => {
          const f = l.tons?.[k] === "bon" ? p.good : l.tons?.[k] === "mauvais" ? p.bad : null;
          return { text: q, options: { ...cellOpt(f ?? (l.fort ? p.brandSoft : nl % 2 ? p.zebra : p.surface), f ? p.heatInk : p.ink, !!l.fort || (!!z.texte && !k)), align: k && !z.texte ? "right" : base.align } };
        }))] as never, { ...base, x: 0.55, y, w: wT, colW: lg, fontSize: z.texte ? 12 : n1 > 8 ? 9 : z.lignes.length <= 8 ? 13 : 11, rowH: rang - 0.02, valign: "middle", margin: 0.05, border: { type: "solid", pt: 0.5, color: p.line }, autoPage: false });
      d += par;
    }
  };
  const chap: { titre: string; id: string; blocs: Bloc[] }[] = [];
  for (const z of rap.blocs) { if (z.g === "h1") chap.push({ titre: z.x, id: z.id ?? "", blocs: [] }); else chap.at(-1)?.blocs.push(z); }
  for (const q of chap.filter((z) => !HORS.has(z.id))) {
    partie(q.titre);
    // parties séparées par les intertitres : celles qui n'ont que du texte se suivent sur la même diapositive
    const parties: { textes: Texte[]; visuels: Visuel[] }[] = [{ textes: [], visuels: [] }];
    for (const z of q.blocs) {
      if (z.g === "h2") parties.push({ textes: [z], visuels: [] });
      else if (z.g === "tableau" || z.g === "graphique") parties.at(-1)!.visuels.push(z);
      else if (z.g !== "lien") parties.at(-1)!.textes.push(z);
    }
    let attente: Texte[] = [];
    for (const { textes, visuels } of parties) {
      const court = visuels.length > 0 && textes.reduce((n, z) => n + poids(z), 0) <= 6.5;
      if (!court) attente.push(...textes);
      if (visuels.length) { phrases(q.titre, attente); attente = []; }
      for (const [k, z] of visuels.entries()) await visuel(q.titre, z, court && !k ? textes : []);
    }
    phrases(q.titre, attente);
  }

  // 3-19 : tableaux au plan du fichier de référence
  const PARTIES: Record<string, string> = { "tech-global": t.tech.replace(" — {b}", ""), sp_brut: t.spBrut.replace(/ (?:par branche|by line of business)$/, ""), renta: t.renta };
  const SUITE = new Set(["sp_net", "is", "rt"]); // même partie que le tableau précédent
  for (const tb of plan.tables) {
    if (PARTIES[tb.id] || !(SUITE.has(tb.id) || tb.id.startsWith("tech-"))) partie(PARTIES[tb.id] ?? tb.title);
    const src = tb.id === "ranking" ? t.srcFtusa : tb.id.startsWith("tech-") ? t.srcEF : tb.id === "sal" ? `${t.srcCga} · ${t.srcEF}` : `${t.srcEF} · ${t.srcFtusa}`;
    const s = frame(tb.title, tb.subtitle, src);
    if (tb.na) {
      s.addShape("roundRect", { x: 2, y: 2.6, w: W - 4, h: 1.6, fill: { color: p.surface }, line: { color: p.line }, rectRadius: 0.12 });
      s.addText(tb.note ?? t.na, { ...base, x: 2.3, y: 2.7, w: W - 4.6, h: 1.4, fontSize: 16, color: p.ink2, align: "center", valign: "middle" });
      continue;
    }
    if (tout) { // aucune compagnie mise en avant : le tableau prend toute la largeur
      addTable(s, tb, { x: 0.55, y: 1.3, w: W - 1.1, h: tb.note ? 5.1 : 5.65 });
      if (tb.note) s.addText(tb.note, { ...base, x: 0.55, y: 6.55, w: W - 1.1, h: 0.4, fontSize: 9, color: p.ink2 });
      continue;
    }
    const narrow = tb.head.length <= 10 && !tb.id.startsWith("tech-") && tb.id !== "ranking";
    if (tb.note) s.addText(tb.note, { ...base, x: 0.55, y: 6.55, w: W - 1.1, h: 0.4, fontSize: 9, color: p.ink2 });
    if (narrow && tb.chart && b.annees.some((y) => valueOf(focus, tb.chart!.code, y) !== null)) {
      addTable(s, tb, { x: 0.55, y: 1.3, w: 8.1, h: tb.note ? 5.1 : 5.6 });
      chartFor(s, tb.chart, { x: 8.85, y: 1.3, w: 4.0, h: 5.4 });
    } else {
      addTable(s, tb, { x: 0.55, y: 1.3, w: W - 1.1, h: 5.65 });
    }
  }

  // points d'attention (générés automatiquement)
  if (!tout) {
  const att = attentionPoints(b, focus, x.members, year, 5);
  partie(t.attention);
  const sa = frame(t.attention, fill(t.attentionSub, { e: focus.nom, m: t.modes[x.mode] ?? x.mode, y: year }), `${t.srcEF} · ${t.srcFtusa}`);
  ([[t.strengths, att.forces, TONS.bon], [t.watch, att.vigilances, TONS.mauvais]] as const).forEach(([lab, list, col], k) => {
    const x0 = 0.55 + k * 6.25;
    sa.addShape("rect", { x: x0, y: 1.3, w: 6.0, h: 5.6, ...plat(p.zebra) });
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

  }

  // méthode et sources (remplace la dernière diapositive du fichier de référence)
  partie(t.method);
  const sm = frame(t.method, undefined, `${t.srcEF} · ${t.srcFtusa}`);
  sm.addText([...t.methodItems, ...solvency(b, locale)].map((m) => ({ text: `•  ${m}`, options: { ...sens, breakLine: true } })),
    { ...base, x: 0.55, y: 1.2, w: W - 1.1, h: 3.6, fontSize: 10.5, color: p.ink, valign: "top", paraSpaceAfter: 4 });
  const docs = usedDocuments(b, [...consolidated(b, year, focus), focus], year).slice(0, 24);
  sm.addText(t.documents, { ...base, x: 0.55, y: 4.85, w: W - 1.1, h: 0.3, fontSize: 11, bold: true, color: p.ink });
  [docs.slice(0, 12), docs.slice(12)].filter((l) => l.length).forEach((l, k) => sm.addText(l.map((u) => ({ text: u.replace(/^https:\/\/(www\.)?/, ""), options: { hyperlink: { url: u }, color: p.brand, breakLine: true } })),
    { ...base, margin: 0, x: X(0.65 + k * 6.15, 5.9), y: 5.2, w: 5.9, h: 1.75, fontSize: 7, valign: "top", align: "left", rtlMode: false, fit: "shrink" } as never));

  // sommaire : deux colonnes, chaque ligne mène à sa partie
  const rangs = Math.ceil(sections.length / 2), hS = Math.min(0.46, 4.9 / rangs);
  sections.forEach((z, k) => {
    const x0 = 0.55 + Math.floor(k / rangs) * 6.3, y0 = 1.3 + (k % rangs) * hS, o = { ...base, margin: 0, y: y0, h: hS, fontSize: 13, valign: "middle" as const };
    toc.addText(iso(String(k + 1)), { ...o, x: X(x0, 0.5), w: 0.5, bold: true, color: p.brand });
    toc.addText(z.nom, { ...o, x: X(x0 + 0.5, 4.9), w: 4.9, color: p.ink, fit: "shrink" } as never);
    toc.addText(iso(String(z.page)), { ...o, x: X(x0 + 5.4, 0.5), w: 0.5, color: p.ink2, align: rtl ? "left" : "right" });
    toc.addShape("rect", { x: X(x0, 5.9), y: y0 + hS - 0.01, w: 5.9, h: 0.01, ...plat(p.line) });
    toc.addShape("rect", { x: X(x0, 5.9), y: y0, w: 5.9, h: hS - 0.02, fill: { color: p.bg, transparency: 100 }, line: { color: p.bg, transparency: 100 }, hyperlink: { slide: z.page, tooltip: z.nom } } as never);
  });
  toc.addText([{ text: tr.couv.titre, options: { ...sens, bold: true, color: p.ink, breakLine: true } }, { text: `${cv.statut} ${cv.legende}`, options: { ...sens } }], { ...base, x: 0.55, y: 6.33, w: W - 1.1, h: 0.66, fontSize: 9, color: p.ink2, fill: { color: p.zebra }, valign: "middle" });

  // pptxgenjs n'applique pas la compression à un Blob : on recompresse l'archive (environ 9 Mo → 1 Mo)
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync((await pptx.write({ outputType: "arraybuffer" })) as ArrayBuffer);
  sansDossiers(zip);
  return zip.generateAsync({ type: "blob", mimeType: MIME.pptx, compression: "DEFLATE" });
}

