/** Probabilités du cours : loi binomiale exacte et tirages reproductibles. */
export function binomiale(n: number, p: number): number[] {
  const out = [Math.exp(n * Math.log(1 - p))];
  for (let k = 1; k <= n; k++) out.push((out[k - 1]! * (n - k + 1) * p) / (k * (1 - p)));
  return out;
}
/** Probabilité d'avoir plus de `k` sinistres. */
export const auDela = (n: number, p: number, k: number): number => 1 - binomiale(n, p).slice(0, k + 1).reduce((a, b) => a + b, 0);
export const ecartType = (n: number, p: number): number => Math.sqrt(n * p * (1 - p));
/** Générateur pseudo-aléatoire : mêmes tirages à chaque construction du cours. */
export function tirages(graine: number): () => number {
  let a = graine;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Fréquence observée après 1, 2, 3… tirages. */
export function frequences(n: number, p: number, graine: number): number[] {
  const h = tirages(graine);
  let k = 0;
  return Array.from({ length: n }, (_, i) => (k += h() < p ? 1 : 0) / (i + 1));
}
