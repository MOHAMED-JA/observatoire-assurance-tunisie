/** Marge de solvabilité minimale : code des assurances, article 58 bis. Montants dans l'unité des données. */
export interface NonVie { primes: number; retenues: number; sinistres: number; netSinistres: number }
export interface Vie { provisions: number; netProvisions: number; capitaux: number; netCapitaux: number }
const NUL_NV: NonVie = { primes: 0, retenues: 1, sinistres: 0, netSinistres: 1 }, NUL_V: Vie = { provisions: 0, netProvisions: 1, capitaux: 0, netCapitaux: 1 };
export function exigence(n: NonVie = NUL_NV, v: Vie = NUL_V) {
  const primes = 0.2 * n.primes * Math.max(0.5, n.retenues), sinistres = 0.25 * n.sinistres * Math.max(0.5, n.netSinistres);
  const provisions = 0.04 * v.provisions * Math.max(0.85, v.netProvisions), capitaux = 0.003 * v.capitaux * Math.max(0.5, v.netCapitaux);
  const nonVie = Math.max(primes, sinistres), vie = provisions + capitaux;
  return { primes, sinistres, nonVie, provisions, capitaux, vie, total: nonVie + vie };
}
/** Marge constituée : article 58. */
export const constituee = (x: { libere: number; nonLibere: number; reserves: number; report: number; pertes: number; incorporels: number }) =>
  x.libere + 0.5 * x.nonLibere + x.reserves + x.report - x.pertes - x.incorporels;
/** Compagnie fictive du chapitre « Solvabilité et contrôle », en millions de dinars. */
export const JASMIN = {
  nonVie: { primes: 60, retenues: 0.6, sinistres: 44, netSinistres: 0.75 }, vie: { provisions: 90, netProvisions: 0.95, capitaux: 800, netCapitaux: 0.4 },
  fonds: { libere: 15, nonLibere: 5, reserves: 9, report: 1, pertes: 0, incorporels: 1.5 },
};
