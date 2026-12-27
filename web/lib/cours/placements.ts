/** Placements : prix d'une obligation et part d'un portefeuille admise en couverture des provisions (arrêté du 27 février 2001, article 31). */
export const obligation = (nominal: number, coupon: number, marche: number, ans: number) =>
  Array.from({ length: ans }, (_, k) => (nominal * coupon) / (1 + marche) ** (k + 1)).reduce((s, x) => s + x, 0) + nominal / (1 + marche) ** ans;

export interface Portefeuille { etat: number; obligations: number; immobilier: number; actions: number; depots: number }
export const ETAT_MIN = 0.2;
/** Plafond de chaque catégorie, en part des provisions ; les titres de l'État n'en ont pas. */
export const PLAFONDS = { obligations: 0.5, immobilier: 0.2, actions: 0.5, depots: 0.5 } as const;
export function couvrir(v: Portefeuille, provisions: number) {
  const cles = Object.keys(PLAFONDS) as (keyof typeof PLAFONDS)[];
  const retenu = v.etat + cles.reduce((s, c) => s + Math.min(v[c], PLAFONDS[c] * provisions), 0);
  const total = v.etat + cles.reduce((s, c) => s + v[c], 0);
  return { total, retenu, ecarte: total - retenu, taux: retenu / provisions, etatSuffisant: v.etat >= ETAT_MIN * provisions - 1e-9, depasse: cles.filter((c) => v[c] > PLAFONDS[c] * provisions + 1e-9) };
}
