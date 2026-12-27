/** Les trois grands traités du chapitre 15, appliqués à un sinistre. */
export interface Risque { capital: number; prime: number; sinistre: number }
export interface Part { prime: number; sinistre: number }
/** Quote-part : le réassureur prend le même pourcentage de tout. */
export const quotePart = (r: Risque, cede: number): Part => ({ prime: r.prime * cede, sinistre: r.sinistre * cede });
/** Excédent de plein : la part cédée dépend du capital ; capacité = pleins × nombre. */
export function plein(r: Risque, retenu: number, pleins: number) {
  const cede = Math.min(Math.max(0, r.capital - retenu), retenu * pleins), taux = r.capital ? cede / r.capital : 0;
  return { cede, taux, prime: r.prime * taux, sinistre: r.sinistre * taux, decouvert: Math.max(0, r.capital - retenu - cede) };
}
/** Excédent de sinistre : le réassureur paie au-delà de la priorité, dans la limite de la portée. */
export const xl = (sinistre: number, priorite: number, portee: number) => Math.min(Math.max(0, sinistre - priorite), portee);
/** Excédent de perte annuelle : au-delà d'un S/P, jusqu'à un autre. */
export const stopLoss = (primes: number, sinistres: number, de: number, a: number) => Math.min(Math.max(0, sinistres - primes * de), primes * (a - de));
