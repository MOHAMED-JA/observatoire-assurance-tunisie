// Mise en forme des ratios d'analyse financière (analyse.json) : unité, objectif du cours, statut.
import { fmtNumber, toNumber, type Locale } from "./format";

/** Ratios exprimés en multiple (« 2,4 x ») ; les autres sont des pourcentages. */
export const MULTIPLES = new Set(["rotation_cp", "levier_plac", "productivite", "levier_fin"]);

export const GROUPS = ["roe", "technique", "placements", "roa", "prudentiel"] as const;

export function fmtRatio(code: string, v: string | null | undefined, locale: Locale): string | null {
  const n = toNumber(v);
  if (n === null) return null;
  return MULTIPLES.has(code) ? `${fmtNumber(n, locale, 2)} x` : `${fmtNumber(n * 100, locale, 1)} %`;
}

/** Objectif du cours (« > 9 % », « < 75 % ») : vrai s'il est atteint, null sans objectif ou sans valeur. */
export function meetsTarget(cible: string | null, v: string | null | undefined): boolean | null {
  const n = toNumber(v);
  const m = cible?.match(/^([<>])\s*(-?\d+(?:[.,]\d+)?)\s*%$/);
  if (n === null || !m) return null;
  const t = Number(m[2]!.replace(",", ".")) / 100;
  return m[1] === ">" ? n > t : n < t;
}

/** Valeur en dinars → millions de dinars, une décimale. */
export function fmtMDT(v: string | null | undefined, locale: Locale): string | null {
  const n = toNumber(v);
  return n === null ? null : fmtNumber(n / 1e6, locale, 1);
}

/** Lien direct vers la page d'un PDF (les lecteurs des navigateurs suivent l'ancre #page=N). */
export function pageUrl(url: string, page: number | null | undefined): string {
  return page ? `${url}#page=${page}` : url;
}
