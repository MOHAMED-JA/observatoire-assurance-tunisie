/** La vie comptable d'un contrat, de la signature à la clôture (chapitre 18). Montants en dinars, prime hors taxe. */
export interface Dossier { prime: number; taxe: number; commission: number; restants: number; paye: number; reste: number; fraisGestion: number; cession: number; commissionRea: number }
export const CONTRAT: Dossier = { prime: 1_460, taxe: 0.12, commission: 0.15, restants: 273, paye: 400, reste: 500, fraisGestion: 0.05, cession: 0.4, commissionRea: 0.3 };
export function tenir(d: Dossier) {
  const taxe = d.prime * d.taxe, com = d.prime * d.commission, ppna = (d.prime * d.restants) / 365, far = (com * d.restants) / 365;
  const sap = d.reste * (1 + d.fraisGestion), acquise = d.prime - ppna, sinistres = d.paye + sap, frais = com - far, brut = acquise - sinistres - frais;
  const cede = { acquise: acquise * d.cession, sinistres: (d.paye + d.reste) * d.cession, commission: d.prime * d.cession * d.commissionRea };
  const reassurance = cede.sinistres + cede.commission - cede.acquise;
  return { taxe, ttc: d.prime + taxe, com, ppna, far, sap, acquise, sinistres, frais, brut, cede, reassurance, net: brut + reassurance, banque: d.prime - com - d.paye };
}
