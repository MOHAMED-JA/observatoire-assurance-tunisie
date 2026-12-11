/**
 * Indice composite de santé du secteur : calcul de l'observatoire, non officiel.
 *
 * Chaque composante est un ratio agrégé (analyse.json, marche[].secteur) comparé à sa cible :
 *  - plus haut = mieux : note = 100 × min(1, valeur / cible)
 *  - plus bas = mieux  : note = 100 × min(1, cible / valeur)
 * L'indice est la moyenne simple des composantes disponibles ; il n'est publié que si
 * au moins MIN_COMPONENTS composantes sont disponibles pour l'exercice.
 */
export interface HealthComponent { code: string; cible: number; higherIsBetter: boolean }

export const HEALTH_COMPONENTS: HealthComponent[] = [
  { code: "roe", cible: 0.09, higherIsBetter: true },
  { code: "combine", cible: 1, higherIsBetter: false },
  { code: "rendement_plac", cible: 0.05, higherIsBetter: true },
  { code: "tms", cible: 1, higherIsBetter: true },
  { code: "couverture", cible: 1, higherIsBetter: true },
];
export const MIN_COMPONENTS = 4;

export interface HealthPart { code: string; valeur: number | null; note: number | null; societes: number }
export interface HealthYear { annee: number; indice: number | null; parts: HealthPart[]; disponibles: number }

export function componentScore(c: HealthComponent, v: number | null): number | null {
  if (v === null || !Number.isFinite(v)) return null;
  if (c.higherIsBetter) return v <= 0 ? 0 : 100 * Math.min(1, v / c.cible);
  return v <= 0 ? null : 100 * Math.min(1, c.cible / v);
}

type Agg = Record<string, { valeur: string | number | null; societes: number[] } | undefined>;

export function sectorHealth(marche: { annee: number; secteur: Agg }[], comps = HEALTH_COMPONENTS, min = MIN_COMPONENTS): HealthYear[] {
  return [...marche].sort((a, b) => a.annee - b.annee).map((m) => {
    const parts = comps.map((c) => {
      const a = m.secteur[c.code];
      const v = a?.valeur == null ? null : Number(a.valeur);
      return { code: c.code, valeur: v, note: componentScore(c, v), societes: a?.societes.length ?? 0 };
    });
    const ok = parts.filter((p) => p.note !== null);
    const indice = ok.length >= min ? ok.reduce((s, p) => s + p.note!, 0) / ok.length : null;
    return { annee: m.annee, indice, parts, disponibles: ok.length };
  });
}
