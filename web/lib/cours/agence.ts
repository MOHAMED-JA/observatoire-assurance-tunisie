/** Vie courante d'une agence : avenants, paiement fractionné, feuille de caisse, coassurance ; et impôt du souscripteur d'un contrat vie. */
import { TAUX_TAXE } from "./prime";

/** Prime d'un avenant : différence de prime annuelle, au prorata des jours restants. Négative, c'est une ristourne. */
export const avenant = (ancienne: number, nouvelle: number, restants: number, com: number, total = 365) => {
  const nette = ((nouvelle - ancienne) * restants) / total;
  return { nette, taxe: nette * TAUX_TAXE, ttc: nette * (1 + TAUX_TAXE), commission: nette * com };
};
/** Échéances d'une prime annuelle nette payée en `n` fois, avec une majoration propre à la compagnie. */
export const fractionner = (annuelle: number, n: number, majoration: number) => {
  const nette = n === 1 ? annuelle : annuelle * (1 + majoration);
  return { nette, echeance: (nette / n) * (1 + TAUX_TAXE), ttc: nette * (1 + TAUX_TAXE), surcout: (nette - annuelle) * (1 + TAUX_TAXE) };
};
/** Retenue à la source sur les commissions : code de l'IRPP et de l'IS 2026, article 52, I, a. */
export const RETENUE = 0.1;
/** Reversement de l'agent : encaissements, moins sa commission, plus la retenue que la compagnie verse au Trésor. */
export const reverser = (encaisse: number, commission: number) => {
  const retenue = commission * RETENUE;
  return { retenue, net: commission - retenue, versement: encaisse - commission + retenue };
};

/** Barème de l'impôt sur le revenu, article 44, revenus réalisés depuis le 1er janvier 2025 : [début de tranche, taux]. */
export const BAREME = [[0, 0], [5_000, 0.15], [10_000, 0.25], [20_000, 0.3], [30_000, 0.33], [40_000, 0.36], [50_000, 0.38], [70_000, 0.4]] as const;
export const impot = (revenu: number): number => BAREME.reduce((s, [de, taux], i) => s + Math.max(0, Math.min(revenu, BAREME[i + 1]?.[0] ?? Infinity) - de) * taux, 0);
/** Primes vie déductibles jusqu'à 100 000 DT par an ; l'impôt ne descend pas sous 45 % de l'impôt sans déduction (article 39). */
export const PLAFOND_VIE = 100_000, MINIMUM_IMPOT = 0.45;
export const deduireVie = (revenu: number, primes: number) => {
  const deduit = Math.min(primes, PLAFOND_VIE, revenu), sans = impot(revenu), calcule = impot(revenu - deduit), minimum = sans * MINIMUM_IMPOT;
  const avec = Math.max(calcule, minimum);
  return { deduit, sans, calcule, minimum, avec, gain: sans - avec, limite: minimum > calcule };
};
