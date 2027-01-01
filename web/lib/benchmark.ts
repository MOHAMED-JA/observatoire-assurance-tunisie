// Benchmark d'une société (ou d'un groupe) face au marché : lecture de benchmark.json (collecteur), agrégats
// pondérés des ensembles de comparaison, rangs, écarts et points d'attention. Aucune valeur n'est inventée :
// un poste manquant donne « non disponible » (null), jamais zéro.

import type { SiteLocale } from "./format";
import { benchLabelEn } from "./i18n-benchmark-en";

/** % : taux ; x : multiple ; nb : effectif (nombre) ; dt : dinars (montant par employé). */
export type Unite = "%" | "x" | "nb" | "dt";

/** Échelle d'affichage (valeur × échelle), nombre de décimales et suffixe de l'unité. */
export function unitFormat(u: Unite, locale: SiteLocale): { scale: number; digits: number; suffix: string } {
  if (u === "%") return { scale: 100, digits: 1, suffix: "%" };
  if (u === "x") return { scale: 1, digits: 2, suffix: "x" };
  if (u === "dt") return { scale: 0.001, digits: 0, suffix: locale === "ar" ? "ألف د" : locale === "en" ? "k TND" : "mille DT" };
  return { scale: 1, digits: 0, suffix: "" };
}
export type Sens = "up" | "down" | null;

export interface Indicateur {
  code: string;
  fr: string;
  ar: string;
  section: string;
  num: string[];
  den: string[];
  moins: string[];
  den_moins: string[];
  coef: number;
  sens: Sens;
  unite: Unite;
  estimation: boolean;
  note: string | null;
  /** Libellé anglais propre et marque d'une définition choisie par le lecteur (benchmark-formules.ts). */
  en?: string;
  variante?: boolean;
}

/** Source d'un poste : [indice du document, page] (page inconnue : null). */
export type Src = [number, number | null];

export interface AnneeEntite {
  v: Record<string, number>;
  ratios: Record<string, number>;
  /** Une source par poste (société) ou plusieurs (groupe : une par société). */
  src: Record<string, Src[]>;
  /** Raison d'une valeur absente : activité non exercée, calcul sans signification, poste non publié… (voir `motifAbsence`). */
  sans_objet?: Record<string, string>;
  solvabilite?: { nv_primes: number | null; nv_sinistres: number | null; vie: number | null } | null;
}

export interface Couleur {
  logo: string;
  sombre: string;
  clair: string;
  methode: "logo" | "manuelle" | "neutre";
  /** Deuxième couleur du logo (ex. le rouge de BH Assurance), absente quand le logo n'en a qu'une. */
  secondaire?: { logo: string; sombre: string; clair: string };
}

export interface Entite {
  id: string;
  type: "societe" | "groupe";
  categorie: string;
  nom: string;
  cle: string;
  membres: number[];
  couleur: Couleur;
  logo: string | null;
  annees: Record<string, AnneeEntite>;
}

export interface Benchmark {
  depuis: number;
  annees: number[];
  branches: { code: string; fr: string; ar: string }[];
  indicateurs: Indicateur[];
  libelles: Record<string, { fr: string; ar: string }>;
  solvabilite_methode: { fr: string[]; ar: string[]; source: string; articles: string };
  documents: string[];
  marche: Record<string, Record<string, number>>;
  entites: Entite[];
  couleurs_methode: string;
  note: string;
}

// ---------------------------------------------------------------------------------------------- préparation

type Raw = Record<string, unknown>;
const toNum = (o: Record<string, string | number>): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(o ?? {})) if (v !== null && Number.isFinite(Number(v))) out[k] = Number(v);
  return out;
};

/** Postes des comptes techniques « Toutes branches » et « Vie » (états financiers), utilisés par les exports. */
export const EXTRA_KEYS = ["CA", "PA", "CS", "RT", "CAV", "PAV", "CSV", "RTV", "PBV", "PBVN", "PLACB", "PLACB_1", "PPLAC", "CPLAC", "PM",
  "FG", "SREA", "RPLAC", "RAI", "IS", "RN", "CP", "PT", "PLAC", "TA", "CRE", "SOL.C", "SOL.E"];

/** Version allégée pour la page : nombres au lieu de chaînes, seuls les postes utilisés. Un groupe prend le logo
 *  (et, dans le collecteur, la couleur) de sa première société. */
export function prepareBenchmark(raw: Raw, logos: Record<number, string | null> = {}): Benchmark {
  const indicateurs = (raw.indicateurs as Raw[]).map((i) => ({ ...i, coef: Number(i.coef) })) as unknown as Indicateur[];
  // postes des indicateurs, plus ceux des comptes techniques par branche (exports) : rien d'autre n'est transmis
  const branches = new Set((raw.branches as { code: string }[]).map((x) => x.code));
  const used = new Set([...indicateurs.flatMap((i) => [...i.num, ...i.den, ...i.moins, ...i.den_moins]), ...EXTRA_KEYS]);
  const keep = (k: string) => used.has(k) || branches.has(k.split(".")[0]!);
  const entites = (raw.entites as Raw[]).map((e) => {
    const annees: Record<string, AnneeEntite> = {};
    for (const [y, a] of Object.entries(e.annees as Record<string, Raw>)) {
      const v = toNum(a.v as Record<string, string>);
      const src: Record<string, Src[]> = {};
      for (const [k, s] of Object.entries((a.src ?? {}) as Record<string, unknown>)) {
        if (!keep(k) || !Array.isArray(s) || !s.length) continue;
        src[k] = (Array.isArray(s[0]) ? s : [s]) as Src[];
      }
      const sol = a.solvabilite as Record<string, string | null> | undefined;
      annees[y] = {
        v: Object.fromEntries(Object.entries(v).filter(([k]) => keep(k))),
        ratios: toNum(a.ratios as Record<string, string>),
        src,
        sans_objet: a.sans_objet as Record<string, string> | undefined,
        solvabilite: sol ? {
          nv_primes: sol.nv_primes == null ? null : Number(sol.nv_primes),
          nv_sinistres: sol.nv_sinistres == null ? null : Number(sol.nv_sinistres),
          vie: sol.vie == null ? null : Number(sol.vie),
        } : null,
      };
    }
    const membres = e.membres as number[];
    return { ...e, cle: (e.cle as string | undefined) ?? (e.nom as string), membres, logo: logos[membres[0]!] ?? null, annees } as unknown as Entite;
  });
  const marche: Benchmark["marche"] = {};
  for (const [y, m] of Object.entries(raw.marche as Record<string, Record<string, string>>)) marche[y] = toNum(m);
  return { ...(raw as unknown as Benchmark), indicateurs, entites, marche };
}

// ---------------------------------------------------------------------------------------------- calcul

const keysOf = (i: Indicateur) => [...i.num, ...i.den, ...i.moins, ...i.den_moins];
const sum = (ks: string[], v: Record<string, number>) => ks.reduce((s, k) => s + v[k]!, 0);

/** Même calcul que le collecteur (oat.export_benchmark.evaluer) : null si un poste manque ou si le dénominateur n'est pas positif. */
export function evaluate(ind: Indicateur, v: Record<string, number | undefined>): number | null {
  if (keysOf(ind).some((k) => v[k] === undefined || v[k] === null)) return null;
  const vv = v as Record<string, number>;
  const num = sum(ind.num, vv) - sum(ind.moins, vv);
  if (ind.den.length === 0) return num; // valeur brute (effectif), pas un ratio
  const den = (sum(ind.den, vv) - sum(ind.den_moins, vv)) * ind.coef;
  return den > 0 ? num / den : null;
}

/** Valeur publiée de l'indicateur pour une entité (calculée par le collecteur), ou null. */
export function valueOf(e: Entite, code: string, year: number | string): number | null {
  const r = e.annees[String(year)]?.ratios[code];
  return r === undefined ? null : r;
}

/** Pourquoi une valeur manque : « so » (sans objet), « np » (la compagnie ne publie pas l'information) ou « nd » (document
 *  illisible ou absent). */
export function motifAbsence(e: Entite, code: string, year: number | string): "so" | "np" | "nd" {
  const a = e.annees[String(year)];
  if (!a) return "so"; // la société n'existait pas encore
  const s = a.sans_objet?.[code];
  return !s ? "nd" : s === "comptes" || s === "note" ? "np" : "so";
}

export type Mode = "marche" | "categorie" | "top5" | "pairs";
export const MODES: Mode[] = ["marche", "categorie", "top5", "pairs"];

/** Sociétés qui forment le marché : toutes les sociétés d'assurance directe (le réassureur est à part). */
export function marketMembers(b: Benchmark): Entite[] {
  return b.entites.filter((e) => e.type === "societe" && e.categorie !== "reassurance");
}

/** Les cinq premières sociétés par primes émises (FTUSA) de l'exercice. */
export function top5(b: Benchmark, year: number | string): Entite[] {
  return marketMembers(b)
    .filter((e) => e.annees[String(year)]?.v["F.total"] !== undefined)
    .sort((x, y) => y.annees[String(year)]!.v["F.total"]! - x.annees[String(year)]!.v["F.total"]!)
    .slice(0, 5);
}

/** Ensemble de comparaison d'une entité. Un groupe se compare aux autres groupes pour « même catégorie ». */
export function peerSet(b: Benchmark, e: Entite, mode: Mode, year: number | string, pairs: string[] = []): Entite[] {
  if (mode === "marche") return marketMembers(b);
  if (mode === "top5") return top5(b, year);
  if (mode === "pairs") return b.entites.filter((x) => pairs.includes(x.id) && x.id !== e.id);
  if (e.type === "groupe") return b.entites.filter((x) => x.type === "groupe");
  return marketMembers(b).filter((x) => x.categorie === e.categorie);
}

export interface Aggregate {
  /** Ratio de l'ensemble : sommes des postes des sociétés qui publient tous les postes (moyenne pondérée). */
  value: number | null;
  /** Sociétés comptées / sociétés de l'ensemble. */
  n: number;
  total: number;
  median: number | null;
}

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** Agrégat pondéré d'un indicateur sur un ensemble : une société n'est comptée que si elle publie tous les postes.
 *  Les postes « M.* » (totaux du marché) ne se somment pas : ils sont pris une fois dans `marche`. */
export function aggregate(b: Benchmark, ind: Indicateur, members: Entite[], year: number | string): Aggregate {
  const y = String(year);
  const m = b.marche[y] ?? {};
  // chaque poste une seule fois (un poste peut figurer au numérateur et au dénominateur : ROE, croissance)
  const own = [...new Set(keysOf(ind))].filter((k) => !k.startsWith("M."));
  const acc: Record<string, number> = {};
  let n = 0;
  const vals: number[] = [];
  for (const e of members) {
    const v = e.annees[y]?.v;
    const r = valueOf(e, ind.code, y);
    if (r !== null) vals.push(r);
    if (!v || own.some((k) => v[k] === undefined) || r === null) continue;
    for (const k of own) acc[k] = (acc[k] ?? 0) + v[k]!;
    n++;
  }
  for (const k of keysOf(ind)) if (k.startsWith("M.") && m[k] !== undefined) acc[k] = m[k]!;
  // valeur brute (effectif) : la référence est la moyenne par entité, pas la somme de l'ensemble
  const value = !n ? null : ind.den.length === 0 ? evaluate(ind, acc)! / n : evaluate(ind, acc);
  return { value, n, total: members.length, median: median(vals) };
}

export interface Rank {
  rank: number;
  of: number;
}

/** Rang de l'entité parmi l'ensemble (elle comprise), du plus favorable au moins favorable selon le sens. */
export function rankOf(e: Entite, ind: Indicateur, members: Entite[], year: number | string): Rank | null {
  const own = valueOf(e, ind.code, year);
  if (own === null || !ind.sens) return null;
  const pool = members.some((x) => x.id === e.id) ? members : [...members, e];
  const vals = pool.map((x) => valueOf(x, ind.code, year)).filter((v): v is number => v !== null);
  const better = vals.filter((v) => (ind.sens === "up" ? v > own : v < own)).length;
  return { rank: better + 1, of: vals.length };
}

/** Écart entité − référence : en points pour un pourcentage, en valeur pour un multiple. */
export function gap(own: number | null, ref: number | null): number | null {
  return own === null || ref === null ? null : own - ref;
}

/** L'écart est-il favorable ? null si l'indicateur n'a pas de sens (ex. taux d'impôt). */
export function favorable(ind: Indicateur, g: number | null): boolean | null {
  if (g === null || !ind.sens || g === 0) return null;
  return ind.sens === "up" ? g > 0 : g < 0;
}

// ---------------------------------------------------------------------------------------------- points d'attention

export interface Attention {
  code: string;
  own: number;
  ref: number;
  gap: number;
  good: boolean;
  /** Écart rapporté au seuil de signalement (pour classer). */
  weight: number;
}

/** Seuil de signalement : 5 points pour un pourcentage, 0,25 pour un multiple. */
// effectif et montant par employé : pas de seuil absolu commun, pas de point d'attention automatique
const THRESHOLD: Record<Unite, number> = { "%": 0.05, x: 0.25, nb: Infinity, dt: Infinity };

/** Points d'attention automatiques : écarts significatifs à la référence, les plus marqués d'abord. Les parts de
 *  marché sont exclues (une part n'a pas de « norme ») ; la solvabilité estimée sous 100 % est toujours signalée. */
export function attentionPoints(b: Benchmark, e: Entite, members: Entite[], year: number | string, max = 4): { forces: Attention[]; vigilances: Attention[] } {
  const out: Attention[] = [];
  for (const ind of b.indicateurs) {
    if (!ind.sens || ind.section === "parts") continue;
    const own = valueOf(e, ind.code, year);
    const ref = aggregate(b, ind, members, year).value;
    const g = gap(own, ref);
    if (g === null || own === null || ref === null) continue;
    const t = THRESHOLD[ind.unite];
    const good = favorable(ind, g)!;
    const alarm = ind.code === "solvabilite" && own < 1;
    if (Math.abs(g) < t && !alarm) continue;
    out.push({ code: ind.code, own, ref, gap: g, good: alarm ? false : good, weight: alarm ? 99 : Math.abs(g) / t });
  }
  out.sort((x, y) => y.weight - x.weight);
  return { forces: out.filter((a) => a.good).slice(0, max), vigilances: out.filter((a) => !a.good).slice(0, max) };
}

/** Encre lisible sur une couleur (blanc ou nuit), d'après la luminance relative (WCAG). */
export function inkOn(hexColor: string): "#ffffff" | "#0b1630" {
  const h = hexColor.replace("#", "");
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  const l = 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  // contraste avec le blanc (1,05 / (l + 0,05)) contre contraste avec la nuit ((l + 0,05) / (l(nuit) + 0,05))
  const night = 0.0108;
  return 1.05 / (l + 0.05) >= (l + 0.05) / (night + 0.05) ? "#ffffff" : "#0b1630";
}

// ---------------------------------------------------------------------------------------------- sources

export interface SourceRef {
  url: string;
  page: number | null;
}

/** Documents (et pages) d'où viennent les postes d'un indicateur pour une entité et un exercice. */
export function sourcesOf(b: Benchmark, e: Entite, ind: Indicateur, year: number | string): SourceRef[] {
  const src = e.annees[String(year)]?.src ?? {};
  const seen = new Map<string, SourceRef>();
  for (const k of keysOf(ind)) {
    for (const [d, p] of src[k] ?? []) {
      const url = b.documents[d];
      if (url && !seen.has(`${d}:${p}`)) seen.set(`${d}:${p}`, { url, page: p });
    }
  }
  return [...seen.values()];
}

/** Exercices disponibles (au moins un indicateur) pour une entité, du plus récent au plus ancien. */
export function yearsOf(b: Benchmark, e: Entite): number[] {
  return b.annees.filter((y) => Object.keys(e.annees[String(y)]?.ratios ?? {}).length > 0).sort((x, y) => y - x);
}

/** Libellé d'un indicateur dans la langue de la page. */
export function label(ind: Indicateur, locale: SiteLocale): string {
  return locale === "ar" ? ind.ar : (locale === "en" ? ind.en ?? benchLabelEn(ind) : undefined) ?? ind.fr;
}

/** Ordre des rubriques : celui du classeur de référence, puis les ratios avancés. */
export const SECTIONS = ["synthese", "sp_brut", "sp_net", "placements", "rentabilite", "impot", "rt_pa", "combine", "salaries", "creances", "immobilisations", "cession", "parts", "solvabilite"] as const;
export type Section = (typeof SECTIONS)[number];

/** Indicateurs de la synthèse (première rubrique, comme la feuille « Indicateurs » du classeur). */
export const SYNTHESE = ["part.total", "croissance", "sp_brut.global", "rt_pa.global", "ror", "roe", "rendement_plac", "solvabilite"];

export function indicatorsOf(b: Benchmark, s: Section): Indicateur[] {
  if (s === "synthese") return SYNTHESE.map((c) => b.indicateurs.find((i) => i.code === c)).filter((i): i is Indicateur => !!i);
  return b.indicateurs.filter((i) => i.section === s);
}
