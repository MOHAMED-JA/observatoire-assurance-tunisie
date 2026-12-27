/** Calcul d'une indemnité, dans l'ordre d'usage : règle proportionnelle, franchise, plafond. */
export interface Dossier { dommage: number; assure: number; valeur: number; franchise: number; minimum: number; plafond: number }
export function indemniser(d: Dossier) {
  const rapport = Math.min(1, d.assure / d.valeur), reduite = d.dommage * rapport;
  const franchise = Math.min(reduite, Math.max(d.minimum, reduite * d.franchise));
  return { rapport, reduite, franchise, indemnite: Math.min(d.plafond, reduite - franchise) };
}
