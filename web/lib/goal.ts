// Calcul à rebours : on fixe l'arrivée (un rang, une part de marché, un ratio) et le site calcule le chemin.
// Arithmétique sur des chiffres publiés, pas une prévision : les hypothèses sur les concurrents sont affichées et modifiables.
import type { Benchmark, Entite, Indicateur } from "./benchmark";
import { toNumber } from "./format";
import type { SectorShareYear } from "./types";

export interface Runner { key: string; id: number | null; nom: string; primes: number; /** croissance annuelle moyenne passée, en fraction ; null si la compagnie n'était pas dans le tableau */ passe: number | null }

/** Compagnies du dernier tableau FTUSA et leur croissance annuelle moyenne depuis `span` exercices. */
export function runners(parts: SectorShareYear[], names: Record<number, string>, span = 3): { annee: number; depuis: number | null; url: string; page: number | null; list: Runner[] } {
  const ys = [...parts].sort((a, b) => b.annee - a.annee);
  const last = ys[0]!, old = ys.find((y) => y.annee === last.annee - span);
  const before = new Map((old?.societes ?? []).map((s) => [s.cle, toNumber(s.primes_dt)]));
  const list = last.societes.flatMap((s) => {
    const p = toNumber(s.primes_dt), o = before.get(s.cle) ?? null;
    return p === null ? [] : [{ key: s.cle, id: s.company_id, nom: (s.company_id !== null ? names[s.company_id] : undefined) ?? s.libelle, primes: p / 1e6, passe: o && o > 0 && p > 0 ? (p / o) ** (1 / span) - 1 : null }];
  }).sort((a, b) => b.primes - a.primes);
  return { annee: last.annee, depuis: old?.annee ?? null, url: last.url, page: last.page, list };
}

/** Allure des concurrents : comme par le passé, toutes comme le marché, ou immobiles. */
export type Pace = "past" | "market" | "flat";
export interface Path {
  /** croissance annuelle nécessaire, en fraction */
  taux: number; cible: number; depart: number; gain: number;
  points: { annee: number; moi: number; seuil: number }[];
  /** concurrent à rattraper (objectif de rang) */
  devant?: string;
}

const marketGrowth = (list: Runner[]) => {
  const known = list.filter((r) => r.passe !== null);
  const w = known.reduce((s, r) => s + r.primes, 0);
  return w > 0 ? known.reduce((s, r) => s + r.primes * r.passe!, 0) / w : 0;
};
export function rateOf(r: Runner, pace: Pace, list: Runner[]): number {
  if (pace === "flat") return 0;
  const g = marketGrowth(list);
  return pace === "market" ? g : r.passe ?? g;
}

function path(me: Runner, target: (h: number) => number, years: number, from: number, devant?: string): Path {
  const cible = target(years);
  const taux = me.primes > 0 ? (cible / me.primes) ** (1 / years) - 1 : 0;
  return { taux, cible, depart: me.primes, gain: cible - me.primes, devant,
    points: Array.from({ length: years + 1 }, (_, h) => ({ annee: from + h, moi: me.primes * (1 + taux) ** h, seuil: target(h) })) };
}

/** Croissance pour occuper le rang visé dans `years` ans : il faut atteindre la compagnie qui l'occuperait alors. */
export function pathToRank(list: Runner[], me: Runner, rank: number, years: number, pace: Pace, from: number): Path | null {
  const others = list.filter((r) => r !== me).map((r) => ({ r, end: r.primes * (1 + rateOf(r, pace, list)) ** years })).sort((a, b) => b.end - a.end);
  const x = others[rank - 1];
  if (!x || rank < 1 || years < 1) return null;
  const g = rateOf(x.r, pace, list);
  return path(me, (h) => x.r.primes * (1 + g) ** h, years, from, x.r.nom);
}

/** Croissance pour peser `share` (fraction) du marché dans `years` ans. */
export function pathToShare(list: Runner[], me: Runner, share: number, years: number, pace: Pace, from: number): Path | null {
  if (!(share > 0 && share < 1) || years < 1) return null;
  const others = list.filter((r) => r !== me);
  return path(me, (h) => (share / (1 - share)) * others.reduce((s, r) => s + r.primes * (1 + rateOf(r, pace, list)) ** h, 0), years, from);
}

export interface Lever { key: string; depuis: number; vers: number; delta: number; /** variation relative, en fraction */ pct: number }

/** Pour chaque poste de la formule, la valeur qui donnerait l'objectif si tous les autres restaient identiques. */
export function levers(ind: Indicateur, v: Record<string, number>, goal: number): Lever[] | null {
  const get = (ks: string[]) => ks.reduce<number | null>((s, k) => (s === null || v[k] === undefined ? null : s + v[k]!), 0);
  const n0 = get(ind.num), m0 = get(ind.moins), d0 = ind.den.length ? get(ind.den) : 1, x0 = get(ind.den_moins);
  if (n0 === null || m0 === null || d0 === null || x0 === null) return null;
  const n = n0 - m0, c = ind.den.length ? ind.coef : 1, d = (d0 - x0) * c;   // le coefficient porte sur le dénominateur
  if (!d || !c) return null;
  const out: Lever[] = [];
  const add = (key: string, delta: number) => { const depuis = v[key]!; if (depuis !== 0) out.push({ key, depuis, vers: depuis + delta, delta, pct: delta / Math.abs(depuis) }); };
  const dn = goal * d - n;                                  // ce qu'il faut ajouter au numérateur
  const dd = goal !== 0 ? (n / goal - d) / c : null;               // ce qu'il faut ajouter au dénominateur
  const both = new Set([...ind.num, ...ind.moins].filter((k) => ind.den.includes(k) || ind.den_moins.includes(k)));
  // un poste des deux côtés (résultat dans le ROE) : (n + s·x) / (d + c·t·x) = objectif
  for (const k of both) {
    const s = (ind.num.includes(k) ? 1 : 0) - (ind.moins.includes(k) ? 1 : 0), t = (ind.den.includes(k) ? 1 : 0) - (ind.den_moins.includes(k) ? 1 : 0);
    const q = s - goal * c * t;
    if (q !== 0) add(k, (goal * d - n) / q);
  }
  for (const k of ind.num) if (!both.has(k)) add(k, dn);
  for (const k of ind.moins) if (!both.has(k)) add(k, -dn);
  if (dd !== null) { for (const k of ind.den) if (!both.has(k)) add(k, dd); for (const k of ind.den_moins) if (!both.has(k)) add(k, -dd); }
  return out.filter((l) => l.vers >= 0 || l.depuis < 0);
}

/** Objectifs proposés et postes sur lesquels une compagnie peut agir (les comptes de l'exercice précédent sont figés). */
export const GOALS: Record<string, string[]> = {
  "combine.nv": ["nv.charges", "nv.cag", "nv.pa"], "sp_brut.global": ["CS", "PA"], "rt_pa.global": ["RT"], ror: ["RN"], roe: ["RN"], solvabilite: ["SOL.C"], primes_par_salarie: ["CA"],
};
export const goalYear = (b: Benchmark, e: Entite, code: string): number | null =>
  [...b.annees].sort((x, y) => y - x).find((y) => e.annees[String(y)]?.ratios[code] !== undefined) ?? null;
