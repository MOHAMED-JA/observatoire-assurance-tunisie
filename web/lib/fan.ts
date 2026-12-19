// Projections en éventail : des milliers de trajectoires simulées en tirant au hasard des croissances annuelles déjà
// observées (rééchantillonnage), résumées par leurs quantiles. Ce sont des ESTIMATIONS de l'observatoire, jamais des
// données publiées. Calcul déterministe (graine fixe) fait au moment de la construction du site.
import type { YearPoint } from "./forecast";

/** Quantiles gardés pour chaque année projetée : 2,5 / 10 / 25 / 50 / 75 / 90 / 97,5 %. */
export const FAN_Q = [0.025, 0.1, 0.25, 0.5, 0.75, 0.9, 0.975] as const;
export interface FanStep { annee: number; q: number[] }
export interface FanBacktest { checks: number; inside80: number; mape: number | null }
export interface Fan { from: number; to: number; growths: number; paths: number; steps: FanStep[]; samples: number[][]; backtest: FanBacktest | null }

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedOf(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

/** Quantile d'un tableau trié (interpolation linéaire). */
export function quantile(sorted: number[], p: number): number {
  const i = (sorted.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (i - lo);
}

/** Croissances annuelles observées (en log) entre deux années consécutives publiées ; un trou ne crée pas de valeur. */
export function growths(points: YearPoint[]): { annee: number; g: number }[] {
  const s = [...points].filter((p) => p.valeur > 0).sort((a, b) => a.annee - b.annee);
  const out: { annee: number; g: number }[] = [];
  for (let i = 1; i < s.length; i++) if (s[i]!.annee === s[i - 1]!.annee + 1) out.push({ annee: s[i]!.annee, g: Math.log(s[i]!.valeur / s[i - 1]!.valeur) });
  return out;
}

export const MIN_GROWTHS = 8;

/** Trajectoires : chaque trajectoire tire sa tendance (moyenne d'un rééchantillon des croissances observées, ce qui
 *  traduit l'incertitude sur la tendance) puis, chaque année, un écart tiré parmi les écarts observés. */
export function simulate(g: number[], last: { annee: number; valeur: number }, h: number, seed: number, paths = 2000, keep = 0):
  { steps: FanStep[]; samples: number[][] } | null {
  if (g.length < MIN_GROWTHS) return null;
  const mean = g.reduce((a, b) => a + b, 0) / g.length;
  const dev = g.map((x) => x - mean);
  const r = rng(seed);
  const pick = () => Math.floor(r() * g.length);
  const at: number[][] = Array.from({ length: h }, () => []);
  const samples: number[][] = [];
  for (let p = 0; p < paths; p++) {
    let drift = 0;
    for (let i = 0; i < g.length; i++) drift += g[pick()]!;
    drift /= g.length;
    let v = Math.log(last.valeur);
    const path: number[] = [];
    for (let k = 0; k < h; k++) { v += drift + dev[pick()]!; at[k]!.push(Math.exp(v)); path.push(Math.exp(v)); }
    if (p < keep) samples.push(path);
  }
  return { samples, steps: at.map((vals, k) => { const s = vals.sort((a, b) => a - b); return { annee: last.annee + k + 1, q: FAN_Q.map((q) => quantile(s, q)) }; }) };
}

/** Contrôle a posteriori : projection refaite depuis chaque année passée (avec les seules données connues alors) ;
 *  on compte les valeurs réelles tombées dans la zone à 80 % (quantiles 10 et 90 %) et l'écart moyen de la médiane. */
export function backtest(points: YearPoint[], h: number, seed: number): FanBacktest | null {
  const s = [...points].filter((p) => p.valeur > 0).sort((a, b) => a.annee - b.annee);
  let checks = 0, inside = 0, ape = 0;
  for (let c = 0; c < s.length - 1; c++) {
    const known = s.slice(0, c + 1);
    const sim = simulate(growths(known).map((x) => x.g), known.at(-1)!, h, seed + c, 600);
    if (!sim) continue;
    for (const st of sim.steps) {
      const real = s.find((p) => p.annee === st.annee);
      if (!real) continue;
      checks++;
      if (real.valeur >= st.q[1]! && real.valeur <= st.q[5]!) inside++;
      ape += Math.abs(st.q[3]! / real.valeur - 1);
    }
  }
  return checks >= 3 ? { checks, inside80: inside, mape: Math.round((ape / checks) * 1000) / 10 } : null;
}

/** Éventail d'une série publiée, avec quelques trajectoires gardées pour le dessin. */
export function fanFor(id: string, points: YearPoint[], h = 5, keep = 24): Fan | null {
  const s = [...points].filter((p) => p.valeur > 0).sort((a, b) => a.annee - b.annee);
  if (!s.length) return null;
  const last = s.at(-1)!;
  const g = growths(s);
  const sim = simulate(g.map((x) => x.g), last, h, seedOf(id), 2000, keep);
  if (!sim) return null;
  return { from: s[0]!.annee, to: last.annee, growths: g.length, paths: 2000, steps: sim.steps, samples: sim.samples, backtest: backtest(s, 3, seedOf(id)) };
}

/** Croissance annuelle moyenne (en %) entre une valeur de départ et une valeur projetée à n ans. */
export const cagr = (from: number, to: number, n: number) => (Math.pow(to / from, 1 / n) - 1) * 100;
