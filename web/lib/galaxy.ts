// Galaxie du marché : chaque compagnie devient une planète, d'après les parts de marché publiées par la FTUSA
// (primes émises par société, 2003 à 2025). Aucune valeur n'est ajoutée : la taille suit les primes publiées,
// l'orbite suit le rang publié, la couleur suit la croissance calculée d'une année publiée à la suivante.
import { toNumber } from "./format";
import type { SectorShareYear } from "./types";

export interface Planet {
  key: string;
  nom: string;
  company_id: number | null;
  rang: number;
  /** primes émises, en millions de dinars */
  primes: number;
  /** part de marché publiée, en % */
  part: number;
  /** croissance des primes par rapport à l'année précédente (en %), seulement si cette année-là est publiée */
  croissance: number | null;
}

export interface GalaxyYear {
  annee: number;
  /** primes émises du secteur, en millions de dinars */
  total: number | null;
  nb: number;
  url: string;
  page: number | null;
  planetes: Planet[];
}

/** Clé stable d'une société d'une année à l'autre : son identifiant de fiche, sinon la clé lue dans le rapport. */
export const planetKey = (s: { company_id: number | null; cle: string }) => (s.company_id !== null ? `c${s.company_id}` : `f:${s.cle}`);

export function buildGalaxy(parts: SectorShareYear[], names: Record<number, string>): GalaxyYear[] {
  const years = [...parts].sort((a, b) => a.annee - b.annee);
  const byYear = new Map<number, Map<string, number>>();
  for (const y of years) {
    const m = new Map<string, number>();
    for (const s of y.societes) { const v = toNumber(s.primes_dt); if (v !== null) m.set(planetKey(s), v / 1e6); }
    byYear.set(y.annee, m);
  }
  return years.map((y) => {
    const prev = byYear.get(y.annee - 1);
    const planetes: Planet[] = [];
    for (const s of y.societes) {
      const primes = toNumber(s.primes_dt);
      const part = toNumber(s.part_pct);
      if (primes === null || part === null) continue;
      const key = planetKey(s);
      const p0 = prev?.get(key);
      const mdt = primes / 1e6;
      planetes.push({
        key, nom: (s.company_id !== null ? names[s.company_id] : undefined) ?? s.libelle, company_id: s.company_id, rang: s.rang,
        primes: mdt, part, croissance: p0 && p0 > 0 ? Math.round(((mdt / p0 - 1) * 100) * 10) / 10 : null,
      });
    }
    planetes.sort((a, b) => a.rang - b.rang);
    const total = toNumber(y.total_dt);
    return { annee: y.annee, total: total === null ? null : total / 1e6, nb: y.nb_societes, url: y.url, page: y.page, planetes };
  });
}

/** Angle de départ d'une planète, tiré de sa clé (toujours le même d'une visite à l'autre). */
export function seedAngle(key: string): number {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  // mélange final : des clés voisines (c1, c2…) ne doivent pas donner des angles voisins
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return ((h >>> 0) / 4294967296) * Math.PI * 2;
}

/** Rayon de l'orbite (0 à 1) selon le rang : les plus grandes compagnies tournent près du centre. */
export function orbitRadius(rang: number, n: number): number {
  return 0.3 + 0.7 * Math.sqrt(Math.max(0, rang - 1) / Math.max(1, n - 1));
}

/** Rayon de la planète : sa surface est proportionnelle à la part de marché. */
export function planetRadius(part: number, maxPx: number, maxPart = 12): number {
  return Math.max(2.5, maxPx * Math.sqrt(Math.max(0, part) / maxPart));
}

/** Couleur divergente de la croissance : bleu si elle monte, rouge si elle baisse, gris près de zéro ou inconnue. */
export function growthColor(g: number | null): string {
  if (g === null) return "#8b93a7";
  const k = Math.min(1, Math.abs(g) / 25);
  // mélange depuis le gris neutre vers le pôle (OKLab via color-mix n'est pas dispo dans canvas : interpolation sRGB)
  const from = [139, 147, 167];
  const to = g >= 0 ? [61, 123, 255] : [229, 72, 77];
  const c = from.map((v, i) => Math.round(v + (to[i]! - v) * (0.35 + 0.65 * k)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
