/** Provisions techniques du chapitre 16. */
/** Prime non acquise, au jour le jour : jours restants ÷ durée du contrat. */
export const ppna = (prime: number, joursCourus: number, duree = 365) => (prime * (duree - joursCourus)) / duree;
export interface Cadence { facteurs: number[]; complet: number[][]; ultimes: number[]; restes: number[]; total: number }
/** Chain ladder sur des paiements cumulés ; la ligne i a (n − i) valeurs. */
export function chainLadder(t: readonly (readonly number[])[]): Cadence {
  const n = t.length, facteurs: number[] = [];
  for (let j = 0; j < n - 1; j++) {
    let haut = 0, bas = 0;
    for (let i = 0; i < n - 1 - j; i++) { haut += t[i]![j + 1]!; bas += t[i]![j]!; }
    facteurs.push(haut / bas);
  }
  const complet = t.map((r) => { const v = [...r]; while (v.length < n) v.push(v[v.length - 1]! * facteurs[v.length - 1]!); return v; });
  const ultimes = complet.map((r) => r[n - 1]!), restes = t.map((r, i) => ultimes[i]! - r[r.length - 1]!);
  return { facteurs, complet, ultimes, restes, total: restes.reduce((a, b) => a + b, 0) };
}
/** Triangle du cours, en milliers de dinars. */
export const TRIANGLE = [[1000, 1640, 1860, 1953], [1100, 1700, 1981], [1200, 1940], [1400]] as const;
/** Risques en cours (arrêté du 27 février 2001, art. 18 et 19) : part de la charge qui dépasse 100 % des primes. */
export const risquesEnCours = (ratio: number, ppnaTotale: number) => Math.max(0, ratio - 1) * ppnaTotale;
