// Transformations des données pour l'affichage (fonctions pures, testées).
import type { Activity, ActivityPoint, Market } from "./types";
import { kToM, parsePeriod, periodKey, toNumber, type PeriodKind } from "./format";

export const CMF_BASES = [
  "primes_emises", "primes_acquises", "primes_cedees", "commissions", "sinistres_regles",
  "charges_sinistres", "nb_sinistres_declares", "produits_placements",
] as const;

export const MARKET_BASES = ["primes_nettes_marche", "indemnisations_marche", "charges_techniques_marche"] as const;

export const NON_VIE_LEAVES = [
  "auto", "sante", "transport", "incendie", "credit_export", "agricole", "risques_divers",
  "accidents_travail", "acceptations",
] as const;

export interface Point {
  periode: string;
  valeur: number;
  doc: number;
  page: number | null;
}

/** Points d'une société pour un code d'indicateur, filtrés par type de période, triés. Valeurs converties en MDT
 * (sauf les nombres de sinistres). */
export function companyPoints(activity: Activity, companyId: number | string, code: string,
  kind?: PeriodKind): Point[] {
  const raw: ActivityPoint[] = activity.societes[String(companyId)]?.indicateurs[code] ?? [];
  const isCount = code.startsWith("nb_sinistres_declares");
  return raw
    .filter(([p]) => !kind || parsePeriod(p)?.kind === kind)
    .map(([periode, v, doc, page]) => ({
      periode, valeur: (isCount ? toNumber(v) : kToM(v)) ?? 0, doc, page,
    }))
    .sort((a, b) => periodKey(a.periode) - periodKey(b.periode));
}

/** Indicateurs (codes de base) publiés par une société, dans l'ordre de référence. */
export function companyBases(activity: Activity, companyId: number | string): string[] {
  const codes = Object.keys(activity.societes[String(companyId)]?.indicateurs ?? {});
  return CMF_BASES.filter((b) => codes.includes(`${b}.total`));
}

/** Branches publiées pour un indicateur de base (hors total). */
export function companyBranches(activity: Activity, companyId: number | string, base: string): string[] {
  const codes = Object.keys(activity.societes[String(companyId)]?.indicateurs ?? {});
  return codes.filter((c) => c.startsWith(`${base}.`) && c !== `${base}.total`).map((c) => c.split(".")[1]!);
}

/** Dernière période d'un type donné disposant d'une valeur. */
export function latestPeriod(points: Point[]): string | null {
  return points.length ? points[points.length - 1]!.periode : null;
}

export function marketSeries(market: Market, base: string, branche: string): { periode: string; valeur: number }[] {
  return (market.series[`${base}.${branche}`]?.serie ?? [])
    .map((p) => ({ periode: p.periode, valeur: toNumber(p.valeur) ?? 0 }))
    .sort((a, b) => Number(a.periode) - Number(b.periode));
}

export function marketYears(market: Market): string[] {
  const s = new Set<string>();
  for (const v of Object.values(market.series)) for (const p of v.serie) s.add(p.periode);
  return [...s].sort();
}

export function marketValue(market: Market, base: string, branche: string, year: string): number | null {
  const p = market.series[`${base}.${branche}`]?.serie.find((x) => x.periode === year);
  return p ? toNumber(p.valeur) : null;
}

/** Ratio indemnisations réglées / primes nettes (en %), calculé par l'observatoire. */
export function lossRatio(market: Market, branche: string, year: string): number | null {
  const ind = marketValue(market, "indemnisations_marche", branche, year);
  const pr = marketValue(market, "primes_nettes_marche", branche, year);
  if (ind === null || pr === null || pr === 0) return null;
  return (ind / pr) * 100;
}

/** Garde les n premières entrées et regroupe le reste en « autres ». */
export function topN<T extends { valeur: number }>(rows: T[], n: number, other: (sum: number, count: number) => T): T[] {
  const sorted = [...rows].sort((a, b) => b.valeur - a.valeur);
  if (sorted.length <= n + 1) return sorted;
  const rest = sorted.slice(n);
  return [...sorted.slice(0, n), other(rest.reduce((s, r) => s + r.valeur, 0), rest.length)];
}

/** Restreint une série datée à une fenêtre (en années) avant la dernière date. */
export function windowed<T extends { date: string }>(rows: T[], years: number | null): T[] {
  if (!years || rows.length === 0) return rows;
  const last = new Date(rows[rows.length - 1]!.date);
  const start = new Date(last);
  start.setUTCFullYear(last.getUTCFullYear() - years);
  return rows.filter((r) => new Date(r.date) >= start);
}

/** Trimestre le plus récent publié par la majorité des sociétés (ex. « 2026-T3 »). */
export function currentQuarter(activity: Activity): string | null {
  const counts = new Map<string, number>();
  for (const s of Object.values(activity.societes)) {
    if (s.dernier_trimestre) counts.set(s.dernier_trimestre, (counts.get(s.dernier_trimestre) ?? 0) + 1);
  }
  let best: string | null = null;
  for (const [q, n] of counts) {
    if (best === null || periodKey(q) > periodKey(best) || (q !== best && n > (counts.get(best) ?? 0) && periodKey(q) === periodKey(best))) best = q;
  }
  return best;
}

/** Valeur d'un indicateur pour toutes les sociétés à une période donnée (MDT), triée décroissante. */
export function companiesAt(activity: Activity, code: string, periode: string): { id: number; valeur: number; doc: number; page: number | null }[] {
  const out: { id: number; valeur: number; doc: number; page: number | null }[] = [];
  for (const [id, s] of Object.entries(activity.societes)) {
    const p = s.indicateurs[code]?.find(([per]) => per === periode);
    if (p) out.push({ id: Number(id), valeur: kToM(p[1]) ?? 0, doc: p[2], page: p[3] });
  }
  return out.sort((a, b) => b.valeur - a.valeur);
}
