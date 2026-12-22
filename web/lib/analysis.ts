// Mise en forme des ratios d'analyse financière (analyse.json) : unité, objectif du cours, statut.
import { fmtNumber, pctSign, toNumber, type SiteLocale } from "./format";

/** Ratios exprimés en multiple (« 2,4 x ») ; les autres sont des pourcentages. */
export const MULTIPLES = new Set(["rotation_cp", "levier_plac", "productivite", "levier_fin", "pt_primes", "pt_cp"]);

export const GROUPS = ["roe", "technique", "placements", "roa", "prudentiel", "liquidite", "structure"] as const;

export function fmtRatio(code: string, v: string | null | undefined, locale: SiteLocale): string | null {
  const n = toNumber(v);
  if (n === null) return null;
  return MULTIPLES.has(code) ? `${fmtNumber(n, locale, 2)} x` : `${fmtNumber(n * 100, locale, 1)}${pctSign(locale)}`;
}

/** Objectif du cours (« > 9 % », « < 75 % », « < 3 x ») : vrai s'il est atteint, null sans objectif ou sans valeur. */
export function meetsTarget(cible: string | null | undefined, v: string | number | null | undefined): boolean | null {
  const n = toNumber(v);
  const m = cible?.match(/^([<>])\s*(-?\d+(?:[.,]\d+)?)\s*(%|x)$/);
  if (n === null || !m) return null;
  const t = Number(m[2]!.replace(",", ".")) / (m[3] === "%" ? 100 : 1);
  return m[1] === ">" ? n > t : n < t;
}

/** Valeur en dinars → millions de dinars, une décimale. */
export function fmtMDT(v: string | null | undefined, locale: SiteLocale): string | null {
  const n = toNumber(v);
  return n === null ? null : fmtNumber(n / 1e6, locale, 1);
}

/** Lien direct vers la page d'un PDF (les lecteurs des navigateurs suivent l'ancre #page=N). */
export function pageUrl(url: string, page: number | null | undefined): string {
  return page ? `${url}#page=${page}` : url;
}

const sign = (n: number, s: string) => (n > 0 ? `+${s}` : n < 0 ? `−${s.replace(/^[-−]/, "")}` : s);

/** Écart entre deux valeurs d'un ratio : en points pour un pourcentage (« +1,2 pt »), en multiple sinon (« −0,25 x »). */
export function fmtDelta(code: string, d: number | null, locale: SiteLocale, pt = "pt"): string | null {
  if (d === null || !Number.isFinite(d)) return null;
  return MULTIPLES.has(code)
    ? sign(d, `${fmtNumber(Math.abs(d), locale, 2)} x`)
    : sign(d, `${fmtNumber(Math.abs(d * 100), locale, 1)} ${pt}`);
}

/** Montant signé en millions de dinars (« +12,4 »). */
export function fmtMDTSigned(v: number | null, locale: SiteLocale): string | null {
  if (v === null || !Number.isFinite(v)) return null;
  return sign(v, fmtNumber(Math.abs(v) / 1e6, locale, 1)!);
}

/** Variation relative signée (« +4,5 % »). */
export function fmtPctSigned(v: number | null, locale: SiteLocale): string | null {
  if (v === null || !Number.isFinite(v)) return null;
  return sign(v, `${fmtNumber(Math.abs(v * 100), locale, 1)}${pctSign(locale)}`);
}
