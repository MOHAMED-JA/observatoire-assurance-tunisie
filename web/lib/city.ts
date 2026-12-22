// Ville de l'assurance : chaque compagnie est un immeuble. Seule la HAUTEUR porte une donnée (primes émises publiées
// par la FTUSA) ; l'emprise au sol est la même pour toutes et la parcelle ne change jamais d'une année à l'autre.
import type { MarketYear } from "./market-years";

/** Hauteur (en unités de scène) de la plus forte valeur de toutes les années : l'échelle ne bouge pas. */
export const MAX_HEIGHT = 34;
export const FOOTPRINT = 4;
/** Pas de la grille : l'immeuble et sa rue. */
export const PITCH = 8;

export interface Lot { key: string; nom: string; company_id: number | null; x: number; z: number; peak: number }
export interface City { lots: Lot[]; max: number; half: number }

/** Cases d'une grille en spirale carrée depuis le centre : 0,0 puis l'anneau suivant… */
export function spiral(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let r = 0; out.length < n; r++) {
    const ring: [number, number][] = [];
    for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) === r) ring.push([x, z]);
    ring.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
    out.push(...ring);
  }
  return out.slice(0, n);
}

/** Une parcelle par compagnie ayant existé, les plus grandes (maximum atteint) au centre. */
export function buildCity(years: MarketYear[]): City {
  const m = new Map<string, Omit<Lot, "x" | "z">>();
  for (const y of years) for (const p of y.compagnies) {
    const cur = m.get(p.key);
    m.set(p.key, { key: p.key, nom: p.nom, company_id: p.company_id, peak: Math.max(cur?.peak ?? 0, p.primes) });
  }
  const list = [...m.values()].sort((a, b) => b.peak - a.peak || a.key.localeCompare(b.key));
  const cells = spiral(list.length);
  const lots = list.map((l, i) => ({ ...l, x: cells[i]![0] * PITCH + 0, z: cells[i]![1] * PITCH + 0 }));
  const half = Math.max(0, ...lots.map((l) => Math.max(Math.abs(l.x), Math.abs(l.z)))) + PITCH / 2;
  return { lots, max: Math.max(1, ...list.map((l) => l.peak)), half };
}
export const heightOf = (primes: number, max: number) => (Math.max(0, primes) / max) * MAX_HEIGHT;

/** Position au sol sans traverser les immeubles ni sortir de la ville (glisse le long des façades). */
export function walk(from: [number, number], to: [number, number], blocks: { x: number; z: number }[], limit: number, margin = 0.7): [number, number] {
  const free = (x: number, z: number) => Math.abs(x) <= limit && Math.abs(z) <= limit && !blocks.some((b) => Math.abs(x - b.x) < FOOTPRINT / 2 + margin && Math.abs(z - b.z) < FOOTPRINT / 2 + margin);
  if (free(to[0], to[1])) return to;
  if (free(to[0], from[1])) return [to[0], from[1]];
  if (free(from[0], to[1])) return [from[0], to[1]];
  return from;
}
