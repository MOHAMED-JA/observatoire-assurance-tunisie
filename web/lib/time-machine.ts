// Machine à remonter le temps : les séries publiées du secteur, année par année, avec les textes réglementaires.
// Aucune valeur n'est ajoutée ni interpolée : une année non publiée reste vide (« non disponible »).
import { toNumber } from "./format";
import type { Sector } from "./types";

export type TmId = "primes" | "penetration" | "habitant" | "cr3" | "hhi" | "societes";
export const TM_IDS: TmId[] = ["primes", "penetration", "habitant", "cr3", "hhi", "societes"];
export interface TmPoint { annee: number; valeur: number; url: string; page: number | null }
export interface TmSeries { id: TmId; points: TmPoint[] }
export interface TmLeader { annee: number; nom: string; part: number }

export function buildSeries(s: Sector): TmSeries[] {
  const fromValues = (vals: { annee: number; valeur: string; url: string; page: number | null }[]) =>
    vals.flatMap((v) => { const x = toNumber(v.valeur); return x === null ? [] : [{ annee: v.annee, valeur: x, url: v.url, page: v.page }]; });
  const fromParts = (pick: (p: Sector["parts"][number]) => number | null) =>
    s.parts.flatMap((p) => { const x = pick(p); return x === null ? [] : [{ annee: p.annee, valeur: x, url: p.url, page: p.page }]; });
  const sort = (pts: TmPoint[]) => [...pts].sort((a, b) => a.annee - b.annee);
  return [
    { id: "primes", points: sort(fromValues(s.primes_totales_md)) },
    { id: "penetration", points: sort(fromValues(s.penetration)) },
    { id: "habitant", points: sort(fromValues(s.primes_par_habitant)) },
    { id: "cr3", points: sort(fromParts((p) => toNumber(p.cr3_pct))) },
    { id: "hhi", points: sort(fromParts((p) => toNumber(p.hhi))) },
    { id: "societes", points: sort(fromParts((p) => (p.nb_societes > 0 ? p.nb_societes : null))) },
  ];
}

export function leaders(s: Sector, names: Record<number, string>): TmLeader[] {
  return s.parts.flatMap((p) => {
    const top = [...p.societes].sort((a, b) => a.rang - b.rang)[0];
    const part = top ? toNumber(top.part_pct) : null;
    if (!top || part === null) return [];
    return [{ annee: p.annee, nom: (top.company_id !== null ? names[top.company_id] : undefined) ?? top.libelle, part }];
  }).sort((a, b) => a.annee - b.annee);
}

/** Valeur publiée pour cette année exactement (null si l'année n'est pas publiée). */
export const pointAt = (s: TmSeries, y: number) => s.points.find((p) => p.annee === y) ?? null;

/** Variation sur un an en %, seulement si l'année précédente est publiée. */
export function yoy(s: TmSeries, y: number): number | null {
  const a = pointAt(s, y), b = pointAt(s, y - 1);
  if (!a || !b || b.valeur === 0) return null;
  return Math.round((a.valeur / b.valeur - 1) * 1000) / 10;
}

/** Morceaux continus de la courbe jusqu'à l'année y (une année manquante coupe la ligne). */
export function segmentsUpTo(s: TmSeries, y: number): TmPoint[][] {
  const out: TmPoint[][] = [];
  for (const p of s.points) {
    if (p.annee > y) break;
    const cur = out[out.length - 1];
    if (cur && cur[cur.length - 1]!.annee === p.annee - 1) cur.push(p); else out.push([p]);
  }
  return out;
}

export function yearSpan(series: TmSeries[]): [number, number] | null {
  const ys = series.flatMap((s) => s.points.map((p) => p.annee));
  return ys.length ? [Math.min(...ys), Math.max(...ys)] : null;
}
