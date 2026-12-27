/** Remboursement complémentaire : le plus petit de trois montants. */
export function rembourser(a: { frais: number; cnam: number; taux: number; plafond: number }) {
  const contrat = Math.max(0, Math.min(a.frais * a.taux, a.plafond, a.frais - a.cnam));
  return { contrat, reste: a.frais - a.cnam - contrat };
}
/** Prime de renouvellement d'un groupe : remboursements attendus ÷ S/P visé. */
export function renouveler(g: { salaries: number; prime: number; sinistres: number; derive: number; cible: number }) {
  const primes = g.salaries * g.prime, attendus = g.sinistres * (1 + g.derive), necessaire = attendus / g.cible;
  return { primes, sp: g.sinistres / primes, attendus, necessaire, hausse: necessaire / primes - 1 };
}
