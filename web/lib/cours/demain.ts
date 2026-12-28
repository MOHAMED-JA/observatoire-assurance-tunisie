/** Calculs des chapitres « Assurance dans le monde », « Microassurance », « Éthique » et « L'assurance de demain ». */

/** Liens entre risques, dans l'ordre marché, contrepartie, vie, santé, non-vie (directive 2009/138/CE, annexe IV). */
const LIENS = [[1, 0.25, 0.25, 0.25, 0.25], [0.25, 1, 0.25, 0.25, 0.5], [0.25, 0.25, 1, 0.25, 0], [0.25, 0.25, 0.25, 1, 0], [0.25, 0.5, 0, 0, 1]] as const;
export type Chocs = readonly [marche: number, contrepartie: number, vie: number, sante: number, nonVie: number];
/** Réunir cinq chocs qui n'arrivent pas tous ensemble. */
export const agreger = (c: Chocs) => Math.sqrt(LIENS.reduce((s, l, i) => s + l.reduce<number>((a, k, j) => a + k * c[i]! * c[j]!, 0), 0));

/** Un petit contrat : ce qui reste, et la prime à partir de laquelle il ne perd plus d'argent. */
export function petitContrat(prime: number, fixe: number, commission: number, sinistres: number) {
  const part = 1 - commission - sinistres;
  return { commission: prime * commission, sinistres: prime * sinistres, reste: prime * part - fixe, seuil: part > 0 ? fixe / part : Infinity };
}

/** Payer plus cher pour une petite franchise : ce que l'on achète vraiment. */
export function choisirFranchise(supplement: number, petite: number, grande: number, chance: number) {
  const valeur = Math.max(0, grande - petite) * chance;
  return { valeur, tranquillite: supplement - valeur, equilibre: grande > petite ? supplement / (grande - petite) : Infinity };
}

/** Poids ressenti d'une chance de perdre (Tversky et Kahneman, 1992, paramètre 0,69 pour les pertes). */
export const ressenti = (q: number, g = 0.69) => (q <= 0 ? 0 : q >= 1 ? 1 : q ** g / (q ** g + (1 - q) ** g) ** (1 / g));

/** Moins d'accidents, mais plus chers : la prime suit le produit des deux. */
export const scenario = (prime: number, moins: number, plusCher: number) => ({ prime: prime * (1 - moins) * (1 + plusCher), equilibre: moins < 1 ? 1 / (1 - moins) - 1 : Infinity });
