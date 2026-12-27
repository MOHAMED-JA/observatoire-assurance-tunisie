/** Provisions sur créances : décision du CGA n° 1 du 1er décembre 2021, articles 4 et 5. */
export const TAUX_CREANCES = { annee: 0, precedente: 0.2, ancienne: 1, contentieux: 1, intermediaires: 1 } as const;
export type Creances = Record<keyof typeof TAUX_CREANCES, number>;

/** Provision par famille de créances, puis total. Les montants sont la base, déductions de l'article 5 déjà faites. */
export function provisionner(c: Creances) {
  const lignes = Object.fromEntries(Object.entries(TAUX_CREANCES).map(([k, t]) => [k, c[k as keyof Creances] * t])) as Creances;
  return { lignes, base: Object.values(c).reduce((a, b) => a + b, 0), total: Object.values(lignes).reduce((a, b) => a + b, 0) };
}
