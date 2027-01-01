/**
 * Rapport d'analyse du benchmark : à partir des chiffres publiés, rédige le rapport d'une compagnie (ou d'un groupe) ou
 * celui de toutes les compagnies. Le résultat est une suite de blocs, mise en forme par le Word, le PDF, le PowerPoint et
 * l'Excel : les quatre fichiers disent la même chose. Règles fixes, aucun texte inventé, aucune valeur estimée hors marge
 * de solvabilité (signalée).
 */
import {
  aggregate, favorable, gap, label, marketMembers, motifAbsence, rankOf, SECTIONS, unitFormat, valueOf, type Benchmark, type Entite, type Indicateur, type Section,
} from "./benchmark";
import { fmtInd } from "./benchmark-format";
import { fmtNumber, type SiteLocale } from "./format";
import { getBenchDict } from "./i18n-benchmark";
import { benchBranchEn } from "./i18n-benchmark-en";
import { indHint } from "./ind-hints";
import type { Anneau, Couverture } from "./rapport-charte";
import { getRapportDict, type RapportDict } from "./rapport-textes";

export type Ton = "bon" | "mauvais" | null;
export interface LigneTableau { c: string[]; fort?: boolean; tons?: Ton[] }
export interface Serie { nom: string; valeurs: (number | null)[]; textes: string[]; marque?: boolean }
export type Graphique =
  | { type: "barres"; etiquettes: string[]; series: Serie[] }
  | { type: "rang"; etiquettes: string[]; valeurs: number[]; textes: string[]; focus: number; ref: number | null; refTexte: string }
  | { type: "cascade"; etiquettes: string[]; valeurs: number[]; textes: string[]; totaux: boolean[] };
export type Bloc =
  | { g: "h1" | "h2"; x: string; id?: string }
  | { g: "p" | "puce" | "note"; x: string; ton?: Ton }
  | { g: "tableau"; titre?: string; tete: string[]; lignes: LigneTableau[]; dense?: boolean; texte?: boolean }
  | { g: "graphique"; titre: string; graph: Graphique }
  | { g: "lien"; x: string; url: string };

export interface Rapport { titre: string; sousTitre: string; mention: string; avertissement: string; couverture: Couverture; blocs: Bloc[] }
export interface RapportInput {
  b: Benchmark; year: number; locale: SiteLocale; site: string;
  /** Compagnie ou groupe ; absent : rapport de toutes les compagnies. */
  focus?: Entite;
  /** Nom de l'ensemble de comparaison et ses membres pour un exercice. */
  modeNom: string; peerOf: (y: number) => Entite[];
}

const BR = ["auto", "incendie", "transport", "sante", "rds"] as const;
const TOUTES = [...BR, "vie"] as const;
const SEUIL: Record<Indicateur["unite"], number> = { "%": 0.01, x: 0.05, nb: Infinity, dt: Infinity };
const THEMES: [string, string[]][] = [
  ["activite", ["croissance", "croissance.nv", "croissance.vie"]],
  ["technique", ["sp_brut.nv", "frais.nv", "combine.nv", "sp_net.nv", "rt_pa.global"]],
  ["reassurance", ["com_reass.nv"]],
  ["placements", ["rendement_plac", "plac_pt"]],
  ["rentabilite", ["roe", "ror", "rentabilite_brute"]],
  ["solidite", ["solvabilite", "fp_bilan", "creances_pe"]],
];
const POSITION = ["part.total", "croissance", "sp_brut.nv", "frais.nv", "combine.nv", "rendement_plac", "roe", "solvabilite"];
const LEXIQUE = ["sp_brut.nv", "sp_net.nv", "frais.nv", "combine.nv", "rt_pa.nv", "cession.nv", "solde_reass.nv", "com_reass.nv", "rendement_plac", "plac_pt", "plac.actions",
  "ror", "roe", "taux_is", "psap_pa", "creances_pe", "primes_par_salarie", "fp_bilan", "pt_fp", "solvabilite"];

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));

/** Outils d'écriture liés à un benchmark, une langue et un exercice. */
function outils(x: RapportInput) {
  const { b, year, locale } = x;
  const t: RapportDict = getRapportDict(locale);
  const ltr = (s: string) => (locale === "ar" ? `\u200e${s}\u200e` : s);
  const ind = (c: string) => b.indicateurs.find((i) => i.code === c)!;
  /** Un poste ; FP : fonds propres avec le résultat de l'exercice, comme dans les ratios (CP est publié avant résultat). */
  const v = (e: Entite, k: string, y = year): number | null => {
    const q = e.annees[String(y)]?.v;
    return k === "FP" ? (q?.CP === undefined || q.RN === undefined ? null : q.CP + q.RN) : q?.[k] ?? null;
  };
  const val = (e: Entite, c: string, y = year) => valueOf(e, c, y);
  const pctN = (r: number | null, d = 1) => (r === null ? t.na : ltr(`${fmtNumber(r * 100, locale, d)}${locale === "en" ? "%" : " %"}`));
  const signe = (r: number, texte: string) => ltr(`${!/[1-9]/.test(texte) ? "" : r > 0 ? "+" : "−"}${texte}`);
  const pctS = (r: number | null) => (r === null ? t.na : signe(r, `${fmtNumber(Math.abs(r) * 100, locale, 1)}${locale === "en" ? "%" : " %"}`));
  const mdt = (n: number | null, d = 1) => (n === null ? t.na : ltr(`${n < 0 && Math.abs(n) >= 5e4 ? "−" : ""}${fmtNumber(Math.abs(n) / 1e6, locale, d)}`));
  const mdtS = (n: number) => signe(n, fmtNumber(Math.abs(n) / 1e6, locale, 1)!);
  const pt = locale === "ar" ? "نقطة" : "pt";
  const ecart = (i: Indicateur, g: number | null) => {
    if (g === null) return t.na;
    if (i.unite === "%") return signe(g, `${fmtNumber(Math.abs(g) * 100, locale, 1)} ${pt}`);
    const f = unitFormat(i.unite, locale);
    return signe(g, `${fmtNumber(Math.abs(g) * f.scale, locale, f.digits)}${i.unite === "x" ? " x" : ""}`);
  };
  const moins = (s: string) => s.replace(/^[\u200e\u061c]?-/, /[1-9]/.test(s) ? "−" : "");
  const points = (g: number) => `${fmtNumber(Math.abs(g) * 100, locale, 1)} ${pt}`;
  const raison = (e: Entite, c: string, y = year) => {
    const m = motifAbsence(e, c, y);
    return m === "nd" ? t.na : m === "np" ? t.np : t.so;
  };
  const f = (e: Entite, c: string, y = year) => { const s = fmtInd(ind(c), val(e, c, y), locale); return s === null ? raison(e, c, y) : ltr(moins(s)); };
  const fi = (c: string, r: number | null) => { const s = fmtInd(ind(c), r, locale); return s === null ? t.na : ltr(moins(s)); };
  const br = (c: string) => {
    if (c === "vie") return getBenchDict(locale).cessionCard.life;
    const z = b.branches.find((q) => q.code === c);
    return (locale === "en" ? benchBranchEn(c) ?? z?.fr : z?.[locale]) ?? c;
  };
  const lab = (c: string) => label(ind(c), locale);
  const court = (c: string) => t.court[c] ?? lab(c);
  return { b, year, locale, t, ltr, ind, v, val, pctN, pctS, mdt, mdtS, ecart, points, f, fi, br, lab, court };
}
type O = ReturnType<typeof outils>;

const ratio = (a: number | null, d: number | null) => (a === null || d === null || d <= 0 ? null : a / d);
const somme = (xs: (number | null)[]) => (xs.some((z) => z === null) ? null : (xs as number[]).reduce((p, q) => p + q, 0));

// ------------------------------------------------------------------------------------------------ calculs

/** Du chiffre des primes au résultat net : chaque étape est un poste publié, les deux « autres » sont des soldes. */
export function pont(e: Entite, year: number): Record<string, number> | null {
  const q = e.annees[String(year)]?.v;
  const ks = ["PA", "CS", "FG", "SREA", "RPLAC", "RT", "RAI", "IS", "RN"];
  if (!q || ks.some((k) => q[k] === undefined)) return null;
  const g = (k: string) => q[k]!;
  return {
    PA: g("PA"), CS: -g("CS"), FG: -g("FG"), SREA: g("SREA"), RPLAC: g("RPLAC"), AUT: g("RT") - (g("PA") - g("CS") - g("FG") + g("SREA") + g("RPLAC")),
    RT: g("RT"), RNT: g("RAI") - g("RT"), IS: -g("IS"), EXC: g("RN") - (g("RAI") - g("IS")), RN: g("RN"),
  };
}
const ETAPES = ["PA", "CS", "FG", "SREA", "RPLAC", "AUT", "RT", "RNT", "IS", "EXC", "RN"];
const PETIT = 5e4; // moins de 0,05 MDT : n'apparaît pas à une décimale

/** Écart de S/P non-vie à la référence : part due à la composition du portefeuille, part due à la sinistralité de
 *  chaque branche. Null si les branches publiées ne reconstituent pas le total. */
export function ecartSp(e: Entite, members: Entite[], year: number): { total: number; mix: number; propre: number } | null {
  const lire = (x: Entite) => {
    const q = x.annees[String(year)]?.v;
    if (!q || !q["nv.pa"] || q["nv.charges"] === undefined) return null;
    const pa = BR.map((z) => q[`${z}.pa`] ?? 0), ch = BR.map((z) => q[`${z}.charges`] ?? 0);
    const s = pa.reduce((p, c) => p + c, 0);
    return Math.abs(s / q["nv.pa"]! - 1) > 0.01 || pa.some((p) => p < 0) ? null : { pa, ch, s };
  };
  const own = lire(e), ms = members.map(lire).filter((z) => z !== null);
  if (!own || ms.length < 3) return null;
  const mpa = BR.map((_, k) => ms.reduce((p, z) => p + z.pa[k]!, 0)), mch = BR.map((_, k) => ms.reduce((p, z) => p + z.ch[k]!, 0));
  const ms0 = mpa.reduce((p, c) => p + c, 0);
  let mix = 0, propre = 0;
  for (let k = 0; k < BR.length; k++) {
    const we = own.pa[k]! / own.s, wm = mpa[k]! / ms0, spm = mpa[k] ? mch[k]! / mpa[k]! : 0;
    mix += (we - wm) * spm;
    if (own.pa[k]) propre += we * (own.ch[k]! / own.pa[k]! - spm);
    else if (own.ch[k]) propre += own.ch[k]! / own.s; // charges d'une branche arrêtée
  }
  return { total: mix + propre, mix, propre };
}

/** Couverture de la marge à partir de laquelle un écart défavorable n'est plus signalé (1,5 fois le minimum). */
const SOLV_AISE = 1.5;

interface Lu { i: Indicateur; own: number; ref: number | null; g: number | null; bon: boolean | null }
function lire(o: O, e: Entite, members: Entite[], code: string): Lu | null {
  const i = o.ind(code), own = o.val(e, code);
  if (!i || own === null) return null;
  const ref = aggregate(o.b, i, members, o.year).value, g = gap(own, ref);
  // le S/P vie (et le S/P global, qui le contient) mélange épargne et sinistres : pas de bon ni de mauvais côté
  if (/^sp_\w+\.(vie|global)$/.test(code)) return { i: { ...i, sens: null }, own, ref, g, bon: null };
  // la référence d'une part de marché est le marché entier (100 %) : l'écart n'apprend rien, le rang et l'évolution si
  if (code.startsWith("part.")) return { i: { ...i, sens: null }, own, ref, g: null, bon: null };
  // une marge très au-dessus du minimum n'est pas un point faible parce que d'autres en ont davantage
  if (code === "solvabilite" && own >= SOLV_AISE && g !== null && g < 0) return { i, own, ref, g, bon: null };
  return { i, own, ref, g, bon: g === null || Math.abs(g) < SEUIL[i.unite] ? null : favorable(i, g) };
}

// ------------------------------------------------------------------------------------------------ briques

const graphEvol = (o: O, e: Entite, peerOf: RapportInput["peerOf"], code: string): Bloc | null => {
  const ys = o.b.annees.filter((y) => y <= o.year), i = o.ind(code);
  const own = ys.map((y) => o.val(e, code, y)), ref = ys.map((y) => aggregate(o.b, i, peerOf(y), y).value);
  if (own.filter((z) => z !== null).length < 2) return null;
  return { g: "graphique", titre: o.lab(code), graph: { type: "barres", etiquettes: ys.map(String), series: [
    { nom: e.nom, valeurs: own, textes: own.map((z) => o.fi(code, z)), marque: true }, { nom: o.t.reference, valeurs: ref, textes: ref.map((z) => o.fi(code, z)) }] } };
};

const graphRang = (o: O, code: string, es: Entite[], focus: Entite | null, members: Entite[]): Bloc | null => {
  const i = o.ind(code);
  const xs = es.map((e) => ({ e, z: o.val(e, code) })).filter((q): q is { e: Entite; z: number } => q.z !== null).sort((p, q) => (i.sens === "down" ? p.z - q.z : q.z - p.z));
  if (xs.length < 3) return null;
  const ref = aggregate(o.b, i, members, o.year).value;
  return { g: "graphique", titre: `${o.lab(code)} · ${o.year}`, graph: { type: "rang", etiquettes: xs.map((q) => q.e.nom), valeurs: xs.map((q) => q.z), textes: xs.map((q) => o.fi(code, q.z)),
    focus: focus ? xs.findIndex((q) => q.e.id === focus.id) : -1, ref, refTexte: `${o.t.reference} ${o.fi(code, ref)}` } };
};

/** Tableau « compagnies en lignes, ratios en colonnes » : le tiers le plus favorable et le tiers le moins favorable sont signalés. */
function matrice(o: O, codes: string[], es: Entite[], focus: Entite | null, members: Entite[], noms?: string[]): Bloc {
  const gardes = codes.map((c, k) => ({ c, nom: noms?.[k] ?? o.court(c) })).filter(({ c }) => es.some((e) => o.val(e, c) !== null));
  const ton = (c: string, z: number | null): Ton => {
    const i = o.ind(c);
    if (z === null || !i.sens || c.startsWith("part.")) return null;
    const xs = es.map((e) => o.val(e, c)).filter((q): q is number => q !== null);
    if (xs.length < 5) return null;
    const mieux = xs.filter((q) => (i.sens === "up" ? q > z : q < z)).length / xs.length, pire = xs.filter((q) => (i.sens === "up" ? q < z : q > z)).length / xs.length;
    return mieux < 1 / 3 && pire > 1 / 2 ? "bon" : pire < 1 / 3 && mieux > 1 / 2 ? "mauvais" : null;
  };
  return {
    g: "tableau", dense: true, tete: [o.t.compagnie, ...gardes.map((q) => q.nom)],
    lignes: [
      ...es.map((e) => ({ c: [e.nom, ...gardes.map(({ c }) => o.f(e, c))], tons: [null, ...gardes.map(({ c }) => ton(c, o.val(e, c)))], fort: e.id === focus?.id })),
      { c: [o.t.reference, ...gardes.map(({ c }) => o.fi(c, aggregate(o.b, o.ind(c), members, o.year).value))], fort: true },
    ],
  };
}

const parPrimes = (o: O, es: Entite[]) => [...es].sort((p, q) => (o.v(q, "F.total") ?? -1) - (o.v(p, "F.total") ?? -1));

function forcesVigilances(o: O, e: Entite, members: Entite[], max: number): { f: string[]; w: string[] } {
  const lus = THEMES.flatMap(([, cs]) => cs).concat(["croissance"]).filter((c, k, a) => a.indexOf(c) === k && c !== "croissance.nv" && c !== "croissance.vie")
    .map((c) => lire(o, e, members, c)).filter((z): z is Lu => !!z && z.bon !== null)
    // écart rapporté à la dispersion des compagnies : un point de frais n'a pas le même poids qu'un point de solvabilité
    .map((z) => {
      const xs = members.map((m) => o.val(m, z.i.code)).filter((q): q is number => q !== null).sort((p, q) => p - q);
      const iqr = xs.length > 3 ? xs[Math.floor(xs.length * 0.75)]! - xs[Math.floor(xs.length * 0.25)]! : 0;
      return { z, w: iqr > 0 ? Math.abs(z.g!) / iqr : 0 };
    }).sort((p, q) => q.w - p.w);
  const txt = (z: Lu) => fill(o.t.contre, { i: o.court(z.i.code), v: o.fi(z.i.code, z.own), r: o.fi(z.i.code, z.ref) });
  const solv = o.val(e, "solvabilite");
  const alerte = solv !== null && solv < 1;
  return {
    f: lus.filter(({ z }) => z.bon && !(alerte && z.i.code === "solvabilite")).slice(0, max).map(({ z }) => txt(z)),
    w: [...(alerte ? [fill(o.t.solvTxt, { v: o.f(e, "solvabilite") })] : []), ...lus.filter(({ z }) => !z.bon && !(alerte && z.i.code === "solvabilite")).map(({ z }) => txt(z))].slice(0, max),
  };
}

/** Primes hors des six branches (crédit, grêle et mortalité du bétail) : le total moins les branches publiées. */
const resteBranches = (lire: (k: string) => number | null) => {
  const s = lire("F.total");
  return s === null ? null : TOUTES.reduce((q, c) => q - (lire(`F.${c}`) ?? 0), s);
};

/** Liste « a, b et c » simple, sans virgule finale. */
const liste = (xs: string[], locale: SiteLocale) => xs.join(locale === "ar" ? "، " : ", ");

/** Postes qui ont le plus fait varier le résultat net, regroupés en grandes causes. */
export function causes(e: Entite, year: number): [string, number][] {
  const a = pont(e, year), z = pont(e, year - 1);
  if (!a || !z) return [];
  const d = (...ks: string[]) => ks.reduce((s, k) => s + a[k]! - z[k]!, 0);
  return ([["SOUS", d("PA", "CS", "FG")], ["REASS", d("SREA")], ["PLAC", d("RPLAC", "RNT")], ["IS", d("IS")], ["AUTRE", d("AUT", "EXC")]] as [string, number][])
    .sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]));
}

// ------------------------------------------------------------------------------------------------ rapport d'une entité

function chapitresEntite(o: O, x: RapportInput, e: Entite): Bloc[] {
  const { t, year } = o, members = x.peerOf(year), B: Bloc[] = [];
  const add = (...bs: (Bloc | null | false | undefined)[]) => { for (const z of bs) if (z) B.push(z); };
  const p = (s: string): Bloc => ({ g: "p", x: s }), puce = (s: string, ton: Ton = null): Bloc => ({ g: "puce", x: s, ton });
  const h1 = (id: string) => add({ g: "h1", x: (t.c as Record<string, string>)[id]!, id });
  const ys = o.b.annees.filter((y) => y <= year);
  const marche = marketMembers(o.b);
  const lu = (c: string) => lire(o, e, members, c);
  const aussi = (c: string) => o.fi(c, lu(c)?.ref ?? null);
  const comptes = o.v(e, "PA") !== null;
  const prec = year - 1, pe = o.v(e, "F.total"), pe1 = o.v(e, "F.total", prec);
  const questions: string[] = [];

  // 1. L'essentiel -----------------------------------------------------------------------------------------------
  h1("essentiel");
  const part = o.val(e, "part.total"), part1 = o.val(e, "part.total", prec);
  const rang = e.type === "societe" ? rankOf(e, o.ind("part.total"), marche, year) : null;
  if (pe !== null) add(puce(fill(rang ? t.taille : t.tailleSansRang, { e: e.nom, v: o.mdt(pe), y: year, p: o.pctN(part), r: rang?.rank ?? "", n: rang?.of ?? "" })));
  const cr = pe !== null && pe1 ? pe / pe1 - 1 : null;
  const m1 = o.b.marche[String(prec)]?.["M.F.total"], m0 = o.b.marche[String(year)]?.["M.F.total"];
  const crm = m0 && m1 ? m0 / m1 - 1 : null;
  if (cr !== null) {
    const d = part !== null && part1 !== null ? part - part1 : 0;
    add(puce(crm === null ? fill(t.croissanceSeule, { g: o.pctS(cr) })
      : fill(Math.abs(d) < 0.0005 ? t.croissanceEgal : d > 0 ? t.croissanceHaut : t.croissanceBas, { g: o.pctS(cr), m: o.pctS(crm), d: o.points(d) }), Math.abs(d) < 0.0005 ? null : d > 0 ? "bon" : "mauvais"));
    if (d <= -0.003) questions.push(fill(t.q.part, { d: o.points(d) }));
  }
  if (!comptes) add(puce(fill(t.sansComptes, { e: e.nom, y: year })));
  const rn = o.v(e, "RN"), rn1 = o.v(e, "RN", prec);
  if (rn !== null) {
    add(puce(rn1 === null ? fill(rn < 0 ? t.rnSeulPerte : t.rnSeul, { v: o.mdt(Math.abs(rn)) })
      : rn < 0 ? fill(t.rnPerte, { v: o.mdt(Math.abs(rn)), a: rn1 < 0 ? fill(t.perteDe, { v: o.mdt(Math.abs(rn1)) }) : `${o.mdt(rn1)} ${t.montant}` })
        : fill(rn >= rn1 ? t.rnHausse : t.rnBaisse, { v: o.mdt(rn), a: o.mdt(rn1), d: rn1 > 0 ? o.pctS(rn / rn1 - 1) : `${o.mdtS(rn - rn1)} ${t.montant}` }), rn < 0 || (rn1 !== null && rn < rn1) ? "mauvais" : "bon"));
  }
  const cs = causes(e, year).filter(([, d]) => Math.abs(d) >= PETIT);
  if (cs.length > 1) add(puce(fill(t.causeTxt, { a: fill(t.effet, { x: t.groupes[cs[0]![0]]!, v: o.mdtS(cs[0]![1]) }), b: fill(t.effet, { x: t.groupes[cs[1]![0]]!, v: o.mdtS(cs[1]![1]) }) })));
  const roe = lu("roe");
  if (roe) add(puce(fill(roe.own < 0 ? t.roePerte : t.roeTxt, { v: fmtNumber(Math.abs(roe.own) * 100, o.locale, 1)!, r: roe.ref === null ? t.na : fmtNumber(roe.ref * 100, o.locale, 1)! }), roe.bon === null ? null : roe.bon ? "bon" : "mauvais"));
  const sp = lu("sp_brut.nv"), cb = lu("combine.nv");
  if (sp) add(puce(fill(t.spTxt, { v: o.fi("sp_brut.nv", sp.own), r: aussi("sp_brut.nv") }), sp.bon === null ? null : sp.bon ? "bon" : "mauvais"));
  else if (o.val(e, "sp_brut.vie") !== null) add(puce(fill(t.spVieTxt, { v: o.f(e, "sp_brut.vie") })));
  if (cb) add(puce(fill(cb.own > 1 ? t.combineHaut : t.combineBas, { v: o.fi("combine.nv", cb.own) }), cb.own > 1 ? "mauvais" : "bon"));
  const solv = o.val(e, "solvabilite");
  if (solv !== null) add(puce(fill(t.solvTxt, { v: o.f(e, "solvabilite") }), solv < 1 ? "mauvais" : "bon"));

  // 2. Diagnostic --------------------------------------------------------------------------------------------------
  h1("diagnostic");
  add(p(`${fill(t.intro.reference, { m: x.modeNom })} ${fill(t.intro.diagnostic, { e: e.nom })}`));
  if (e.categorie === "vie") add({ g: "note", x: t.vieCompare });
  add({ g: "tableau", texte: true, tete: [t.theme, t.lecture, t.preuves], lignes: THEMES.map(([k, codes]) => {
    const xs = codes.map(lu).filter((z): z is Lu => !!z && z.ref !== null);
    const sig = xs.filter((z) => z.bon !== null), fav = sig.filter((z) => z.bon).length;
    const alerte = k === "solidite" && solv !== null && solv < 1;
    const n = !xs.length ? "nd" : alerte ? "faible" : !sig.length ? "moyen" : fav / sig.length > 0.6 ? "bon" : fav / sig.length < 0.4 ? "faible" : "moyen";
    return { c: [t.themes[k]!, t.niveau[n as keyof typeof t.niveau], xs.length ? xs.map((z) => `${o.court(z.i.code)} ${o.fi(z.i.code, z.own)} (${o.fi(z.i.code, z.ref)})`).join(" · ") : "—"],
      tons: [null, n === "bon" ? "bon" : n === "faible" ? "mauvais" : null, null] as Ton[] };
  }) });
  const fv = forcesVigilances(o, e, members, 4);
  if (comptes) add({ g: "h2", x: t.forces }, ...(fv.f.length ? fv.f.map((s) => puce(s, "bon")) : [p(t.aucun)]), { g: "h2", x: t.vigilances }, ...(fv.w.length ? fv.w.map((s) => puce(s, "mauvais")) : [p(t.aucun)]));

  // 3. Chiffres clés ------------------------------------------------------------------------------------------------
  h1("cles");
  add(p(t.intro.cles));
  const postes = Object.keys(t.postes).filter((k) => ys.some((y) => o.v(e, k, y) !== null));
  const y0 = ys[0]!, n0 = year - y0;
  add({ g: "tableau", tete: [t.montant, ...ys.map(String), t.variation, fill(t.tcam, { y: y0 })], lignes: postes.map((k) => {
    const vs = ys.map((y) => o.v(e, k, y)), a = o.v(e, k), z = o.v(e, k, prec), d = vs[0] ?? null;
    return { c: [t.postes[k]!, ...vs.map((q) => o.mdt(q)), a !== null && z !== null && z > 0 && a > 0 ? o.pctS(a / z - 1) : "—", n0 > 1 && a !== null && d !== null && d > 0 && a > 0 ? o.pctS((a / d) ** (1 / n0) - 1) : "—"] };
  }) });
  const g0 = o.v(e, "F.total", y0);
  if (pe !== null && g0 && n0 > 1) add(p(fill(t.tcamTxt, { y0, g: o.pctS((pe / g0) ** (1 / n0) - 1) })));

  // 4. Activité et portefeuille -------------------------------------------------------------------------------------
  h1("activite");
  const reste = (q: Entite | null, y: number) => resteBranches((k) => (q ? o.v(q, k, y) : o.b.marche[String(y)]?.[`M.${k}`] ?? null));
  const act = TOUTES.map((c) => ({ c, a: o.v(e, `F.${c}`), z: o.v(e, `F.${c}`, prec), poids: ratio(o.v(e, `F.${c}`), pe), m: ratio(o.b.marche[String(year)]?.[`M.F.${c}`] ?? null, m0 ?? null) })).filter((q) => q.a !== null && q.a > 0);
  if (act.length) {
    const tri = [...act].sort((q, r) => r.a! - q.a!), [un, deux] = tri;
    add(p(fill(t.portefeuille, { b: o.br(un!.c), p: o.pctN(un!.poids), m: o.pctN(un!.m) }) + (deux && un!.poids! + deux.poids! > 0.7 ? ` ${fill(t.concentration, { p: o.pctN(un!.poids! + deux.poids!) })}` : "")));
    if (act.length > 2 && un!.poids! > 0.6) questions.push(fill(t.q.concentration, { b: o.br(un!.c), p: o.pctN(un!.poids) }));
    if (pe1 && cr !== null) {
      const ctr = act.filter((q) => q.z !== null).map((q) => ({ c: q.c, k: (q.a! - q.z!) / pe1 })).sort((q, r) => r.k - q.k);
      const haut = ctr[0], bas = ctr[ctr.length - 1];
      if (ctr.length > 1 && cr > 0 && haut && haut.k > 0) add(p(fill(t.contribution, { g: o.pctS(cr), b: o.br(haut.c), c: `${o.ltr(`+${o.points(haut.k)}`)}` }) + (bas && bas.k < -0.001 ? ` ${fill(t.contribNeg, { b: o.br(bas.c), c: o.ltr(`−${o.points(bas.k)}`) })}` : "")));
      else if (bas && bas.k < -0.001) add(p(fill(t.contribNeg, { b: o.br(bas.c), c: o.ltr(`−${o.points(bas.k)}`) })));
    }
    add({ g: "tableau", tete: [t.branche, `${t.primes} ${prec}`, `${t.primes} ${year}`, t.variation, t.poids, t.poidsMarche, t.partMarche], lignes: tri.map((q) => {
      const c = q.z ? q.a! / q.z - 1 : null;
      return { c: [o.br(q.c), o.mdt(q.z), o.mdt(q.a), o.pctS(c), o.pctN(q.poids), o.pctN(q.m), o.f(e, `part.${q.c}`)] };
    }).concat(((a, z) => (a !== null && a >= PETIT ? [{ c: [t.autresBranches, o.mdt(z), o.mdt(a), o.pctS(z ? a / z - 1 : null), o.pctN(ratio(a, pe)), o.pctN(ratio(reste(null, year), m0 ?? null)), "—"] }] : []))(reste(e, year), reste(e, prec)))
      .concat([{ c: [t.total, o.mdt(pe1), o.mdt(pe), o.pctS(cr), o.pctN(1, 0), o.pctN(1, 0), o.f(e, "part.total")], fort: true } as LigneTableau]) as LigneTableau[] });
    add({ g: "graphique", titre: t.mixTitre, graph: { type: "barres", etiquettes: tri.map((q) => o.br(q.c)), series: [
      { nom: e.nom, valeurs: tri.map((q) => q.poids), textes: tri.map((q) => o.pctN(q.poids, 0)), marque: true }, { nom: t.marche, valeurs: tri.map((q) => q.m), textes: tri.map((q) => o.pctN(q.m, 0)) }] } });
    if (act.some((q) => q.c === "vie") && e.categorie !== "non_vie") questions.push(t.q.vie);
  }

  // 5. Technique ----------------------------------------------------------------------------------------------------
  const brs = BR.filter((c) => (o.v(e, `${c}.pa`) ?? 0) > 0);
  if (comptes && (brs.length || o.val(e, "sp_brut.vie") !== null)) {
    h1("technique");
    if (brs.length) {
      add(p(t.intro.technique));
      const dec = ecartSp(e, members, year);
      if (dec && Math.abs(dec.total) >= 0.01 && e.categorie !== "vie") add(p(fill(t.spEcart, { d: o.ecart(o.ind("sp_brut.nv"), dec.total), x: o.ecart(o.ind("sp_brut.nv"), dec.mix), z: o.ecart(o.ind("sp_brut.nv"), dec.propre) })), { g: "note", x: t.spEcartNote });
      add({ g: "tableau", tete: [t.branche, t.pa, t.charges, `${o.court("sp_brut.nv")} ${prec}`, `${o.court("sp_brut.nv")} ${year}`, t.reference, o.court("sp_net.nv"), t.rt], lignes: [...brs, "nv"].map((c) => {
        const q = lu(`sp_brut.${c}`), rt = o.v(e, `${c}.rt`);
        return { c: [o.br(c), o.mdt(o.v(e, `${c}.pa`)), o.mdt(o.v(e, `${c}.charges`)), o.f(e, `sp_brut.${c}`, prec), o.f(e, `sp_brut.${c}`), aussi(`sp_brut.${c}`), o.f(e, `sp_net.${c}`), o.mdt(rt)],
          tons: [null, null, null, null, q?.bon === true ? "bon" : q?.bon === false ? "mauvais" : null, null, null, rt === null || Math.abs(rt) < PETIT ? null : rt > 0 ? "bon" : "mauvais"] as Ton[], fort: c === "nv" };
      }) });
      const mouv = brs.map((c) => ({ c, a: o.val(e, `sp_brut.${c}`), z: o.val(e, `sp_brut.${c}`, prec), pa: o.v(e, `${c}.pa`)! })).filter((q): q is { c: typeof BR[number]; a: number; z: number; pa: number } => q.a !== null && q.z !== null)
        .sort((q, r) => Math.abs(r.a - r.z) * r.pa - Math.abs(q.a - q.z) * q.pa).filter((q) => Math.abs(q.a - q.z) >= 0.01);
      const evo = (c: string, k: string) => { const a = o.v(e, `${c}.${k}`), z = o.v(e, `${c}.${k}`, prec); return a !== null && z ? (z > 0 && a >= 0 ? o.pctS(a / z - 1) : `${o.mdtS(a - z)} ${t.montant}`) : t.na; };
      for (const q of mouv.slice(0, 3)) add(puce(fill(t.spBranche, { b: o.br(q.c), a: o.fi("sp_brut.nv", q.z), v: o.fi("sp_brut.nv", q.a), d: o.ecart(o.ind("sp_brut.nv"), q.a - q.z), s: evo(q.c, "charges"), p: evo(q.c, "pa") }), q.a < q.z ? "bon" : "mauvais"));
      const nets = o.val(e, "sp_net.nv");
      if (nets !== null && sp && e.categorie !== "vie") add(p(fill(t.spReass, { v: o.fi("sp_net.nv", nets), a: o.fi("sp_brut.nv", sp.own) })));
      const rts = brs.map((c) => ({ c, r: o.v(e, `${c}.rt`) })).filter((q): q is { c: typeof BR[number]; r: number } => q.r !== null).sort((q, r) => r.r - q.r);
      if (rts.length > 1 && rts[0]!.r > 0) {
        const pertes = rts.filter((q) => q.r <= -PETIT).reverse();
        add(p([fill(t.rtBranche, { b: o.br(rts[0]!.c), v: o.mdt(rts[0]!.r) }), ...(pertes.length ? pertes.map((q) => fill(t.rtPerte, { b: o.br(q.c), v: o.mdt(Math.abs(q.r)) })) : [t.rtToutes])].join(" ")));
      }
      add(e.categorie !== "vie" && graphEvol(o, e, x.peerOf, "sp_brut.nv"), e.categorie !== "vie" && graphRang(o, "sp_brut.nv", members, e, members));
      // questions : branches qui pèsent et dont le S/P dépasse nettement la référence, ou bondit
      const lourdes = brs.map((c) => ({ c, q: lu(`sp_brut.${c}`), pa: o.v(e, `${c}.pa`)!, z: o.val(e, `sp_brut.${c}`, prec) })).filter((q) => q.q && q.pa > 0.05 * (o.v(e, "nv.pa") ?? Infinity));
      for (const q of lourdes.filter((w) => w.q!.ref !== null && w.q!.g! > 0.05).sort((w, u) => u.q!.g! * u.pa - w.q!.g! * w.pa).slice(0, 2)) questions.push(fill(t.q.sp, { b: o.br(q.c), v: o.fi("sp_brut.nv", q.q!.own), r: o.fi("sp_brut.nv", q.q!.ref) }));
      for (const q of lourdes.filter((w) => w.z !== null && w.q!.own - w.z > 0.1).slice(0, 1)) questions.push(fill(t.q.spHausse, { b: o.br(q.c), d: o.points(q.q!.own - q.z!) }));
    }
    if (o.val(e, "sp_brut.vie") !== null) {
      add({ g: "h2", x: o.br("vie") }, p(fill(t.spVieTxt, { v: o.f(e, "sp_brut.vie") })));
      const ligne = (nom: string, k: string) => ({ c: [nom, ...ys.map((y) => o.mdt(o.v(e, k, y)))] });
      add({ g: "tableau", tete: [t.montant, ...ys.map(String)], lignes: [ligne(t.pa, "PAV"), ligne(t.chargesVie, "CSV"), ligne(t.rt, "RTV")].filter((l) => l.c.slice(1).some((z) => z !== t.na)) });
    }
  }

  // 6. Frais et combiné ---------------------------------------------------------------------------------------------
  const fr = lu("frais.nv");
  if (fr || lu("frais.global")) {
    h1("frais");
    if (fr && cb && sp && e.categorie !== "vie") add(p(`${fill(t.combineDetail, { s: fmtNumber(sp.own * 100, o.locale, 1)!, f: fmtNumber(fr.own * 100, o.locale, 1)! })} ${fill(cb.own > 1 ? t.combineHaut : t.combineBas, { v: o.fi("combine.nv", cb.own) })}`));
    if (fr && fr.g !== null && e.categorie !== "vie") {
      add(p(fill(t.fraisEcart, { d: o.ecart(fr.i, fr.g), r: o.fi("frais.nv", fr.ref) })));
      if (fr.g > 0.03) questions.push(fill(t.q.frais, { v: o.fi("frais.nv", fr.own), r: o.fi("frais.nv", fr.ref) }));
    }
    add(tableauAnnees(o, e, x.peerOf, ["sp_brut.nv", "frais.nv", "combine.nv", "frais.global", "acquisition", "administration"]), e.categorie !== "vie" && graphEvol(o, e, x.peerOf, "combine.nv"));
  }

  // 7. Réassurance ----------------------------------------------------------------------------------------------------
  const ces = lu("cession.nv"), srea = o.v(e, "SREA");
  if (ces || srea !== null) {
    h1("reassurance");
    if (ces && e.categorie !== "vie") add(p(fill(t.cessionTxt, { v: o.fi("cession.nv", ces.own), r: o.fi("cession.nv", ces.ref) })));
    if (srea !== null && Math.abs(srea) >= PETIT) {
      add(p(fill(srea < 0 ? t.reassCout : t.reassGain, { y: year, v: o.mdt(Math.abs(srea)) })));
      const cum = ys.map((y) => o.v(e, "SREA", y));
      if (ys.length > 2 && cum.every((z) => z !== null)) add(p(fill(t.reassCumul, { n: ys.length, a: y0, b: year, v: o.mdtS(somme(cum)!) })));
    }
    const rb = brs.filter((c) => o.val(e, `cession.${c}`) !== null);
    if (rb.length) add({ g: "tableau", tete: [t.branche, o.court("cession.nv"), t.reference, o.court("sp_brut.nv"), o.court("sp_reass.nv"), o.court("com_reass.nv"), t.soldeReass], lignes: [...rb, "nv"].map((c) => ({
      c: [o.br(c), o.f(e, `cession.${c}`), aussi(`cession.${c}`), o.f(e, `sp_brut.${c}`), o.f(e, `sp_reass.${c}`), o.f(e, `com_reass.${c}`), o.mdt(o.v(e, `${c}.sr`))], fort: c === "nv" })) });
    const forte = rb.map((c) => ({ c, q: lu(`cession.${c}`)!, pa: o.v(e, `${c}.pa`)! })).filter((q) => q.q.g !== null && q.q.g > 0.1 && q.pa > 0.05 * (o.v(e, "nv.pa") ?? Infinity)).sort((q, r) => r.q.g! * r.pa - q.q.g! * q.pa)[0];
    if (forte) questions.push(fill(t.q.cession, { b: o.br(forte.c), v: o.fi("cession.nv", forte.q.own) }));
  }

  // 8. Placements -----------------------------------------------------------------------------------------------------
  const rp = lu("rendement_plac"), cov = o.val(e, "plac_pt");
  if (rp || cov !== null) {
    h1("placements");
    const str = ["immobilier", "participations", "actions", "obligations", "autres"].map((k) => ({ k, z: o.val(e, `plac.${k}`) })).filter((q): q is { k: string; z: number } => q.z !== null).sort((q, r) => r.z - q.z);
    add(p([rp && fill(t.placTxt, { v: o.fi("rendement_plac", rp.own), r: o.fi("rendement_plac", rp.ref) }), str.length && fill(t.placStructure, { l: liste(str.filter((q) => q.z >= 0.1).slice(0, 3).map((q) => `${t.plac[q.k]!} (${o.pctN(q.z)})`), o.locale) }), cov !== null && fill(t.placCouvre, { v: fmtNumber(cov, o.locale, 2)! })].filter(Boolean).join(" ")));
    if (rp && rp.g !== null && rp.g < -0.01) questions.push(fill(t.q.rendement, { v: o.fi("rendement_plac", rp.own), r: o.fi("rendement_plac", rp.ref) }));
    if (cov !== null && cov < 0.9) questions.push(fill(t.q.plac, { v: fmtNumber(cov, o.locale, 2)! }));
    add(tableauAnnees(o, e, x.peerOf, ["rendement_plac", "plac_pt", "plac.immobilier", "plac.participations", "plac.actions", "plac.obligations", "plac.autres"]), graphEvol(o, e, x.peerOf, "rendement_plac"));
  }

  // 9. Rentabilité ------------------------------------------------------------------------------------------------------
  const pn = pont(e, year), pz = pont(e, prec);
  if (rn !== null) {
    h1("rentabilite");
    if (pn) {
      const as = pn.PA! + pn.CS! + pn.FG! + pn.SREA!;
      add(p(fill(as < 0 ? (rn > 0 ? t.pontAssurPerte : t.pontAssurPerteSeche) : t.pontAssur, { v: o.mdt(Math.abs(as)) }) + (as < 0 && e.categorie === "vie" ? ` ${t.pontVie}` : "")));
      if (as < -PETIT && e.categorie !== "vie") questions.push(t.q.assurance);
      const et = ETAPES.filter((k) => ["PA", "RT", "RN"].includes(k) || Math.abs(pn[k]!) >= PETIT);
      add({ g: "graphique", titre: fill(t.pontTitre, { y: year }), graph: { type: "cascade", etiquettes: et.map((k) => t.pont[k]!), valeurs: et.map((k) => pn[k]! / 1e6), textes: et.map((k) => o.mdt(pn[k]!)), totaux: et.map((k) => ["PA", "RT", "RN"].includes(k)) } });
      if (pz) add({ g: "tableau", titre: t.pontVar, tete: [t.montant, String(prec), String(year), t.pontAu], lignes: ETAPES.map((k) => {
        const d = pn[k]! - pz[k]!, tot = ["RT", "RN"].includes(k);
        return { c: [t.pont[k]!, o.mdt(pz[k]!), o.mdt(pn[k]!), o.mdtS(d)], fort: tot, tons: [null, null, null, Math.abs(d) < PETIT ? null : d > 0 ? "bon" : "mauvais"] as Ton[] };
      }) });
    }
    const ror = lu("ror");
    if (roe && ror && ror.own !== 0) {
      const k = (z: Lu, w: Lu) => (z.ref && w.ref ? fmtNumber(z.ref / w.ref, o.locale, 2)! : t.na);
      add(p(`${fill(t.dupont, { v: o.fi("roe", roe.own), m: o.fi("ror", ror.own), k: fmtNumber(roe.own / ror.own, o.locale, 2)! })} ${roe.ref !== null && ror.ref !== null ? fill(t.dupontRef, { m: o.fi("ror", ror.ref), k: k(roe, ror) }) : ""}`.trim()));
    }
    add(tableauAnnees(o, e, x.peerOf, ["roe", "ror", "rentabilite_brute", "taux_is", "rt_pa.global"]), graphEvol(o, e, x.peerOf, "roe"), graphRang(o, "roe", members, e, members));
  }

  // 10. Créances, personnel ------------------------------------------------------------------------------------------------
  const cre = lu("creances_pe"), eff = o.v(e, "EFF"), pers = o.v(e, "PERS"), pps = o.val(e, "primes_par_salarie");
  if (cre || eff !== null) {
    h1("gestion");
    if (cre) {
      add(p(fill(t.creances, { v: o.fi("creances_pe", cre.own), r: o.fi("creances_pe", cre.ref) })));
      if (cre.g !== null && cre.g > 0.05) questions.push(fill(t.q.creances, { v: o.fi("creances_pe", cre.own) }));
    }
    if (eff !== null) add(p([pps !== null ? fill(t.salaries, { n: fmtNumber(eff, o.locale, 0)!, p: fmtNumber(pps / 1000, o.locale, 0)! }) : fill(t.effectif, { n: fmtNumber(eff, o.locale, 0)! }),
      pers !== null && o.val(e, "cout_moyen_salarie") !== null && fill(t.cout, { v: o.mdt(pers), c: fmtNumber(o.val(e, "cout_moyen_salarie")! / 1000, o.locale, 0)! })].filter(Boolean).join(" ")));
    add(tableauAnnees(o, e, x.peerOf, ["creances_pe", "creances_assures", "creances_reass", "effectifs", "primes_par_salarie", "masse_salariale", "cout_moyen_salarie", "part_personnel"]));
  }

  // 11. Solidité -------------------------------------------------------------------------------------------------------------
  const cp = o.v(e, "FP"), ta = o.v(e, "TA"), sc = o.v(e, "SOL.C"), se = o.v(e, "SOL.E");
  if (cp !== null) {
    h1("solidite");
    add(p([fill(t.fondsPropres, { v: o.mdt(cp), p: o.pctN(ratio(cp, ta)) }), sc !== null && se !== null && solv !== null && fill(solv < 1 ? t.solvBas : t.solvHaut, { c: o.mdt(sc), x: o.mdt(se), v: o.f(e, "solvabilite") })].filter(Boolean).join(" ")));
    if (solv !== null && solv < 1.1) questions.push(fill(t.q.solv, { v: o.f(e, "solvabilite") }));
    const pa = o.v(e, "nv.pa");
    if (pa && e.categorie !== "vie" && rn !== null && rn > 0) add(p(fill(t.sensib, { v: o.mdt(pa * 0.01), p: o.pctN((pa * 0.01) / rn) })));
    add(tableauAnnees(o, e, x.peerOf, ["solvabilite", "fp_bilan", "fp_capital", "pt_fp", "psap_pa", "immo_fp"]), graphRang(o, "solvabilite", members, e, members));
  }

  // 12. Enjeux ----------------------------------------------------------------------------------------------------------------
  if (comptes) {
    h1("enjeux");
    add(p(`${fill(t.intro.enjeux, { y: year })} ${t.enjeuxCumul}`));
    const plm = (() => { const i = o.ind("rendement_plac"), q = e.annees[String(year)]?.v; return q && i.den.every((k) => q[k] !== undefined) ? i.den.reduce((s, k) => s + q[k]!, 0) * i.coef : null; })();
    const bases: [string, number | null][] = [
      ...(e.categorie === "vie" ? [] : [["sp_brut.nv", o.v(e, "nv.pa")], ["frais.nv", o.v(e, "nv.pa")]] as [string, number | null][]),
      ["rendement_plac", plm], ["creances_pe", o.v(e, "CA")], ...brs.map((c) => [`sp_brut.${c}`, o.v(e, `${c}.pa`)] as [string, number | null])];
    const ls = bases.map(([c, base]) => ({ c, base, q: lu(c) })).filter((w) => w.q && w.q.bon === false && w.base && w.base > 0).map((w) => ({ ...w, z: Math.abs(w.q!.g!) * w.base! }));
    if (ls.length) add({ g: "tableau", tete: [t.indicateur, e.nom, t.reference, t.enjeu.ecart, t.enjeu.base, t.enjeu.valeur], lignes: ls.map((w) => ({ c: [o.lab(w.c), o.fi(w.c, w.q!.own), o.fi(w.c, w.q!.ref), o.ecart(w.q!.i, w.q!.g), o.mdt(w.base), o.mdt(w.z)] })) });
    else add(p(t.aucunEnjeu));
  }
  if (questions.length) { h1("creuser"); add(p(t.intro.creuser), ...questions.slice(0, 9).map((q) => puce(q))); }

  // 13. Position ----------------------------------------------------------------------------------------------------------------
  h1("position");
  add(p(t.intro.position));
  const es = parPrimes(o, members.some((m) => m.id === e.id) ? members : [...members, e]);
  add(matrice(o, POSITION, es, e, members));
  add({ g: "h2", x: t.spParBranche }, matrice(o, [...BR, "nv"].map((c) => `sp_brut.${c}`), es, e, members, [...BR, "nv"].map(o.br)));
  add({ g: "h2", x: t.rtParBranche }, matrice(o, [...BR, "nv", "global"].map((c) => `rt_pa.${c}`), es, e, members, [...[...BR, "nv"].map(o.br), t.total]));
  add({ g: "h2", x: t.partParBranche }, matrice(o, TOUTES.map((c) => `part.${c}`).concat("part.total"), es, e, members, [...TOUTES.map(o.br), t.total]));

  // 14. Tous les indicateurs -------------------------------------------------------------------------------------------------------
  h1("tableau");
  const bd = getBenchDict(o.locale);
  for (const s of SECTIONS.filter((z) => z !== "synthese")) {
    const inds = o.b.indicateurs.filter((i) => i.section === s && ys.some((y) => o.val(e, i.code, y) !== null));
    if (!inds.length) continue;
    add({ g: "h2", x: bd.sections[s as Section] }, tousLes(o, e, inds, ys, x.peerOf));
  }
  return B;
}

/** Quelques indicateurs sur les exercices, avec la référence de l'exercice et la tendance. */
function tableauAnnees(o: O, e: Entite, peerOf: RapportInput["peerOf"], codes: string[]): Bloc | null {
  const ys = o.b.annees.filter((y) => y <= o.year);
  const gardes = codes.filter((c) => o.ind(c) && ys.some((y) => o.val(e, c, y) !== null));
  if (!gardes.length) return null;
  return { g: "tableau", tete: [o.t.indicateur, ...ys.map(String), `${o.t.reference} ${o.year}`, o.t.tendance], lignes: gardes.map((c) => {
    const tr = tendance(o, e, c);
    return { c: [o.lab(c), ...ys.map((y) => o.f(e, c, y)), o.fi(c, aggregate(o.b, o.ind(c), peerOf(o.year), o.year).value), tr.x], tons: [null, ...ys.map(() => null), null, tr.ton] };
  }) };
}

/** Évolution sur un an : 0,5 point, 0,05 fois ou 1 % pour être considérée comme un mouvement. */
export function tendance(o: Pick<O, "val" | "ind" | "t" | "year">, e: Entite, c: string): { x: string; ton: Ton } {
  const i = o.ind(c), a = o.val(e, c), z = o.val(e, c, o.year - 1);
  if (a === null || z === null) return { x: "—", ton: null };
  const d = a - z, seuil = i.unite === "%" ? 0.005 : i.unite === "x" ? 0.05 : Math.abs(z) * 0.01;
  if (Math.abs(d) < seuil) return { x: o.t.stable, ton: null };
  if (!i.sens) return { x: d > 0 ? o.t.monte : o.t.baisse, ton: null };
  if (/^sp_\w+\.(vie|global)$/.test(c)) return { x: d > 0 ? o.t.monte : o.t.baisse, ton: null };
  const ok = i.sens === "up" ? d > 0 : d < 0;
  return { x: ok ? o.t.ameliore : o.t.degrade, ton: ok ? "bon" : "mauvais" };
}

function tousLes(o: O, e: Entite, inds: Indicateur[], ys: number[], peerOf: RapportInput["peerOf"]): Bloc {
  const members = peerOf(o.year);
  return { g: "tableau", dense: true, tete: [o.t.indicateur, ...ys.map(String), o.t.reference, o.t.mediane, o.t.ecart, o.t.rang, o.t.lecture], lignes: inds.map((i) => {
    const q = lire(o, e, members, i.code), ag = aggregate(o.b, i, members, o.year), r = rankOf(e, i, members, o.year);
    const l = !q ? "—" : !q.i.sens || SEUIL[i.unite] === Infinity ? o.t.neutre : q.g === null ? "—" : i.code === "solvabilite" && q.bon === null && q.g < -0.01 ? o.t.suffisant : q.bon === null ? o.t.proche : q.bon ? o.t.favorable : o.t.defavorable;
    return { c: [label(i, o.locale), ...ys.map((y) => o.f(e, i.code, y)), o.fi(i.code, ag.value), o.fi(i.code, ag.median), q && q.g !== null ? o.ecart(i, q.g) : "—", r ? o.ltr(fill(o.t.sur, { r: r.rank, n: r.of })) : "—", l],
      tons: [null, ...ys.map(() => null), null, null, null, null, q?.bon === true ? "bon" : q?.bon === false ? "mauvais" : null] as Ton[] };
  }) };
}

// ------------------------------------------------------------------------------------------------ rapport de toutes les compagnies

function chapitresMarche(o: O): Bloc[] {
  const { t, year, b } = o, B: Bloc[] = [], prec = year - 1, es = parPrimes(o, marketMembers(b)), ys = b.annees.filter((y) => y <= year);
  const add = (...bs: (Bloc | null | false | undefined)[]) => { for (const z of bs) if (z) B.push(z); };
  const p = (s: string): Bloc => ({ g: "p", x: s }), puce = (s: string, ton: Ton = null): Bloc => ({ g: "puce", x: s, ton });
  const h1 = (id: string) => add({ g: "h1", x: (t.c as Record<string, string>)[id]!, id });
  const M = (k: string, y = year) => b.marche[String(y)]?.[`M.F.${k}`] ?? null;
  const agg = (c: string, y = year) => aggregate(b, o.ind(c), es, y);
  const cr = (k: string) => { const a = M(k), z = M(k, prec); return a !== null && z ? a / z - 1 : null; };

  h1("essentiel");
  const parts = es.map((e) => ({ e, a: o.val(e, "part.total"), z: o.val(e, "part.total", prec) })).filter((q): q is { e: Entite; a: number; z: number } => q.a !== null && q.z !== null).map((q) => ({ ...q, d: q.a - q.z })).sort((q, r) => r.d - q.d);
  const br = TOUTES.map((c) => ({ c, a: M(c), g: cr(c) })).filter((q): q is { c: typeof TOUTES[number]; a: number; g: number | null } => q.a !== null);
  const gros = [...br].sort((q, r) => r.a - q.a)[0], vite = br.filter((q) => q.g !== null).sort((q, r) => r.g! - q.g!)[0];
  if (M("total") !== null) add(puce(fill(t.m.total, { v: o.mdt(M("total")), y: year, g: o.pctS(cr("total")) })));
  if (gros && vite) add(puce(fill(t.m.branche, { b: o.br(gros.c), p: o.pctN(ratio(gros.a, M("total"))), h: o.br(vite.c), g: o.pctS(vite.g) })));
  add(puce(fill(t.m.concentration, { p: o.pctN(es.slice(0, 5).reduce((s, e) => s + (o.val(e, "part.total") ?? 0), 0)) })));
  const dit = (q: typeof parts) => liste(q.map((z) => `${z.e.nom} (${o.ltr(`${z.d > 0 ? "+" : "−"}${o.points(z.d)}`)})`), o.locale);
  const gagne = parts.filter((q) => q.d > 0.0005).slice(0, 3), perd = parts.filter((q) => q.d < -0.0005).reverse().slice(0, 3);
  if (gagne.length) add(puce(fill(t.m.gagnants, { l: dit(gagne) }), "bon"));
  if (perd.length) add(puce(fill(t.m.perdants, { l: dit(perd) }), "mauvais"));
  const rns = es.map((e) => ({ e, r: o.v(e, "RN") })).filter((q): q is { e: Entite; r: number } => q.r !== null);
  add(puce(fill(t.m.resultat, { v: o.mdt(rns.reduce((s, q) => s + q.r, 0)), n: rns.filter((q) => q.r < 0).length })));
  const bornes = (c: string) => { const xs = es.map((e) => ({ e, z: o.val(e, c) })).filter((q): q is { e: Entite; z: number } => q.z !== null).sort((q, r) => q.z - r.z); return xs.length > 2 ? { lo: xs[0]!, hi: xs[xs.length - 1]!, n: xs.length } : null; };
  // S/P non-vie : hors compagnies vie, dont la non-vie est marginale
  const nv = es.filter((e) => e.categorie !== "vie" && o.val(e, "sp_brut.nv") !== null).sort((q, r) => o.val(q, "sp_brut.nv")! - o.val(r, "sp_brut.nv")!);
  if (nv.length > 2) add(puce(fill(t.m.dispersion, { a: o.f(nv[0]!, "sp_brut.nv"), x: nv[0]!.nom, b: o.f(nv[nv.length - 1]!, "sp_brut.nv"), z: nv[nv.length - 1]!.nom })));
  const roe = bornes("roe");
  if (roe) add(puce(fill(t.m.roe, { v: o.fi("roe", agg("roe").median), x: roe.hi.e.nom, a: o.fi("roe", roe.hi.z) })));

  h1("activite");
  add({ g: "tableau", tete: [t.branche, ...ys.map((y) => `${t.primes} ${y}`), t.variation, t.poids], lignes: [...[...br].sort((q, r) => r.a - q.a).map((q) => q.c as string), "reste", "total"].map((c) => {
    const z = (y: number) => (c === "reste" ? resteBranches((k) => M(k.slice(2), y)) : M(c, y)), a = z(year), d = z(prec);
    return { c: [c === "total" ? t.total : c === "reste" ? t.autresBranches : o.br(c), ...ys.map((y) => o.mdt(z(y))), o.pctS(a !== null && d ? a / d - 1 : null), o.pctN(ratio(a, M("total")))], fort: c === "total" };
  }) });
  add({ g: "graphique", titre: t.croissanceBranches, graph: { type: "barres", etiquettes: br.map((q) => o.br(q.c)), series: [{ nom: String(year), valeurs: br.map((q) => q.g), textes: br.map((q) => o.pctS(q.g)), marque: true }] } });
  add({ g: "tableau", titre: t.partsTitre, tete: [t.compagnie, `${t.primes} ${prec}`, `${t.primes} ${year}`, t.variation, `${t.partMarche} ${year}`, t.partVar], lignes: es.filter((e) => o.v(e, "F.total") !== null).map((e) => {
    const a = o.v(e, "F.total"), z = o.v(e, "F.total", prec), d = gap(o.val(e, "part.total"), o.val(e, "part.total", prec));
    return { c: [e.nom, o.mdt(z), o.mdt(a), o.pctS(a !== null && z ? a / z - 1 : null), o.f(e, "part.total"), d === null ? "—" : o.ecart(o.ind("part.total"), d)], tons: [null, null, null, null, null, d === null || Math.abs(d) < 0.0005 ? null : d > 0 ? "bon" : "mauvais"] as Ton[] };
  }) });

  h1("marcheRatios");
  add(p(fill(t.intro.reference, { m: t.marche })));
  const cles = ["croissance", "sp_brut.nv", "sp_net.nv", "frais.nv", "combine.nv", "cession.nv", "solde_reass.global", "com_reass.nv", "rt_pa.global", "rendement_plac", "plac_pt", "roe", "ror", "taux_is", "creances_pe", "psap_pa", "fp_bilan", "pt_fp", "solvabilite"];
  add({ g: "tableau", tete: [t.indicateur, ...ys.map(String), t.mediane, t.comptees], lignes: cles.map((c) => { const q = agg(c); return { c: [o.lab(c), ...ys.map((y) => o.fi(c, agg(c, y).value)), o.fi(c, q.median), o.ltr(fill(t.sur, { r: q.n, n: q.total }))] }; }) });
  add({ g: "tableau", titre: t.etendue, tete: [t.indicateur, t.mini, t.compagnie, t.mediane, t.maxi, t.compagnie], lignes: cles.map((c) => ({ c, q: bornes(c) })).filter((z) => z.q).map(({ c, q }) => ({ c: [o.lab(c), o.fi(c, q!.lo.z), q!.lo.e.nom, o.fi(c, agg(c).median), o.fi(c, q!.hi.z), q!.hi.e.nom] })) });
  add({ g: "note", x: t.etendueNote });

  h1("classements");
  add(p(t.intro.position));
  add(matrice(o, POSITION, es, null, es));
  add({ g: "h2", x: t.spParBranche }, matrice(o, [...BR, "nv"].map((c) => `sp_brut.${c}`), es, null, es, [...BR, "nv"].map(o.br)));
  add({ g: "h2", x: t.spNetParBranche }, matrice(o, [...BR, "nv"].map((c) => `sp_net.${c}`), es, null, es, [...BR, "nv"].map(o.br)));
  add({ g: "h2", x: t.rtParBranche }, matrice(o, [...BR, "nv", "global"].map((c) => `rt_pa.${c}`), es, null, es, [...[...BR, "nv"].map(o.br), t.total]));
  add({ g: "h2", x: t.partParBranche }, matrice(o, TOUTES.map((c) => `part.${c}`).concat("part.total"), es, null, es, [...TOUTES.map(o.br), t.total]));
  add({ g: "h2", x: t.c.gestion }, matrice(o, ["cession.nv", "com_reass.nv", "plac_pt", "ror", "taux_is", "creances_pe", "effectifs", "cout_moyen_salarie", "primes_par_salarie"], es, null, es));
  add(graphRang(o, "sp_brut.nv", nv, null, es), graphRang(o, "roe", es, null, es), graphRang(o, "solvabilite", es, null, es));

  h1("resultats");
  const ks = ["PA", "RT", "RN", "FP", "PT", "PLAC"];
  add({ g: "tableau", tete: [`${t.montant} · ${year}`, ...ks.map((k) => t.postesCourts[k]!), `${t.postesCourts.RN} ${prec}`], lignes: es.filter((e) => o.v(e, "RN") !== null).map((e) => { const r = o.v(e, "RN")!; return { c: [e.nom, ...ks.map((k) => o.mdt(o.v(e, k))), o.mdt(o.v(e, "RN", prec))], tons: [null, null, null, r < 0 ? "mauvais" : null] as Ton[] }; }) });

  h1("fiches");
  add(p(t.intro.fiches));
  for (const e of es) {
    add({ g: "h2", x: e.nom });
    const pe = o.v(e, "F.total"), z = o.v(e, "F.total", prec), rang = rankOf(e, o.ind("part.total"), es, year), rn = o.v(e, "RN"), rn1 = o.v(e, "RN", prec);
    const c = rn === null || rn1 === null ? undefined : causes(e, year).filter(([, d]) => Math.abs(d) >= PETIT && d * (rn - rn1) > 0)[0];
    add(p([
      pe !== null && rang ? fill(t.taille, { e: e.nom, v: o.mdt(pe), y: year, p: o.f(e, "part.total"), r: rang.rank, n: rang.of }) : null,
      pe !== null && z ? fill(t.croissanceSeule, { g: o.pctS(pe / z - 1) }) : null,
      rn === null ? fill(t.sansComptes, { e: e.nom, y: year }) : rn1 === null ? fill(rn < 0 ? t.rnSeulPerte : t.rnSeul, { v: o.mdt(Math.abs(rn)) })
        : rn < 0 ? fill(t.rnPerte, { v: o.mdt(Math.abs(rn)), a: rn1 < 0 ? fill(t.perteDe, { v: o.mdt(Math.abs(rn1)) }) : `${o.mdt(rn1)} ${t.montant}` }) : fill(rn >= rn1 ? t.rnHausse : t.rnBaisse, { v: o.mdt(rn), a: o.mdt(rn1), d: rn1 > 0 ? o.pctS(rn / rn1 - 1) : `${o.mdtS(rn - rn1)} ${t.montant}` }),
      c ? fill(t.causeUne, { a: fill(t.effet, { x: t.groupes[c[0]]!, v: o.mdtS(c[1]) }) }) : null,
    ].filter(Boolean).join(" ")));
    const q = forcesVigilances(o, e, es, 3);
    if (q.f.length) add(puce(`${t.forces}${o.locale === "fr" ? " :" : ":"} ${q.f.join(" · ")}`, "bon"));
    if (q.w.length) add(puce(`${t.vigilances}${o.locale === "fr" ? " :" : ":"} ${q.w.join(" · ")}`, "mauvais"));
  }
  return B;
}

// ------------------------------------------------------------------------------------------------ rapport complet

/** Couverture : quatre chiffres publiés au plus et le dessin du portefeuille (ou des primes par exercice s'il n'y a qu'une ou deux branches). */
function couverture(o: O, e: Entite | undefined): Couverture {
  const { t, b, year } = o, k = t.couv, M = (c: string, y = year) => b.marche[String(y)]?.[`M.F.${c}`] ?? null;
  const pr = (c: string, y = year) => (e ? o.v(e, `F.${c}`, y) : M(c, y)), tot = pr("total"), avant = pr("total", year - 1);
  const rn = e ? o.v(e, "RN") : marketMembers(b).reduce((s, x) => s + (o.v(x, "RN") ?? 0), 0);
  const ch: [string, string | null][] = [
    [k.primes, tot === null ? null : `${o.mdt(tot)} ${k.mdt}`],
    e ? [k.part, o.val(e, "part.total") === null ? null : o.f(e, "part.total")] : [k.compagnies, String(marketMembers(b).length)],
    [k.rn, rn === null ? null : `${o.mdt(rn)} ${k.mdt}`],
    e ? [k.roe, o.val(e, "roe") === null ? null : o.f(e, "roe")] : [k.croissance, null],
    [k.croissance, tot !== null && avant ? o.pctS(tot / avant - 1) : null],
  ];
  const branches = TOUTES.map((c) => ({ nom: o.br(c), v: pr(c) })).filter((q): q is { nom: string; v: number } => q.v !== null && q.v > 0 && !!tot && q.v / tot >= 0.0005).sort((p, q) => q.v - p.v);
  const mix = branches.length > 2;
  const anneaux: Anneau[] = mix ? branches.map((q) => ({ nom: q.nom, texte: o.pctN(q.v / tot!), valeur: q.v }))
    : b.annees.filter((y) => y <= year).reverse().flatMap((y) => { const v = pr("total", y); return v ? [{ nom: String(y), texte: o.mdt(v), valeur: v }] : []; });
  return { chiffres: ch.filter((q): q is [string, string] => q[1] !== null).slice(0, 4).map(([nom, valeur]) => ({ nom, valeur })), anneaux,
    legende: fill(mix ? k.mix : k.annees, { y: year }), statut: e ? fill(k.statut, { e: e.nom }) : k.statutMarche };
}

export function construireRapport(x: RapportInput): Rapport {
  const o = outils(x), { t, b, year, locale } = o, e = x.focus, bd = getBenchDict(locale);
  const blocs = e ? chapitresEntite(o, x, e) : chapitresMarche(o);
  blocs.push({ g: "h1", x: t.c.lexique, id: "lexique" });
  const vus = new Set<string>();
  blocs.push({ g: "tableau", texte: true, tete: [t.indicateur, t.explication], lignes: LEXIQUE.flatMap((c) => {
    const s = indHint(c, locale);
    if (!s || vus.has(s) || !o.ind(c)) return [];
    vus.add(s);
    return [{ c: [t.court[c] ?? label(o.ind(c), locale).replace(/ — .*$/, ""), s] }];
  }) });
  blocs.push({ g: "h1", x: t.c.methode, id: "methode" }, ...bd.methodItems.map((m): Bloc => ({ g: "puce", x: m })), { g: "h2", x: t.limites });
  if (e) {
    const so = e.annees[String(year)]?.sans_objet ?? {};
    const absents = b.indicateurs.filter((i) => valueOf(e, i.code, year) === null);
    const nd = absents.filter((i) => !so[i.code]), np = absents.filter((i) => so[i.code] === "note" || so[i.code] === "comptes"), sans = absents.length - nd.length - np.length;
    if (nd.length) blocs.push({ g: "puce", x: fill(t.ndTxt, { y: year, l: liste(nd.map((i) => label(i, locale)), locale) }) });
    if (np.length) blocs.push({ g: "puce", x: e.annees[String(year)]?.v.PA === undefined ? t.npComptes : fill(t.npTxt, { l: liste(np.map((i) => label(i, locale)), locale) }) });
    if (sans) blocs.push({ g: "puce", x: fill(t.soTxt, { n: sans }) });
    if (!nd.length) blocs.push({ g: "puce", x: fill(t.ndAucun, { y: year }) });
    if (/^c2[234]$/.test(e.id)) blocs.push({ g: "puce", x: t.takaful });
    if (e.type === "groupe") blocs.push({ g: "puce", x: t.groupe });
  } else blocs.push({ g: "puce", x: t.absences });
  if (e) {
    const docs = new Set<number>();
    for (const y of [year, year - 1]) for (const s of Object.values(e.annees[String(y)]?.src ?? {})) for (const [d] of s) docs.add(d);
    blocs.push({ g: "h2", x: t.sources }, ...[...docs].map((d) => b.documents[d]).filter((u): u is string => !!u).map((u): Bloc => ({ g: "lien", x: decodeURI(u).replace(/^https?:\/\/(www\.)?/, ""), url: u })));
  } else blocs.push({ g: "h2", x: t.sources }, { g: "p", x: t.sourcesMarche });
  blocs.push({ g: "lien", x: t.lien, url: x.site });
  return {
    titre: e ? e.nom : t.marcheTitre, sousTitre: `${t.rapport} · ${fill(t.exercice, { y: year })}`, mention: e ? fill(t.compare, { m: x.modeNom }) : fill(t.nbComp, { n: marketMembers(b).length }),
    avertissement: t.avertissement, couverture: couverture(o, e), blocs,
  };
}
