/** Calculs viagers du chapitre 12, sur une table d'école (loi de Makeham simplifiée) : elle n'est pas une table réglementaire. */
export const AGE_MIN = 20, AGE_MAX = 100;
const q0 = (x: number) => Math.min(1, 0.0005 + 0.00002 * 1.1 ** x);
/** Survivants à chaque âge, arrondis à l'unité comme dans une table publiée ; 100 000 à 40 ans. */
export const TABLE: ReadonlyMap<number, number> = (() => {
  const t = new Map<number, number>([[40, 100_000]]);
  for (let x = 40; x < AGE_MAX; x++) t.set(x + 1, Math.round(t.get(x)! * (1 - q0(x))));
  for (let x = 40; x > AGE_MIN; x--) t.set(x - 1, Math.round(t.get(x)! / (1 - q0(x - 1))));
  return t;
})();
export const l = (x: number) => TABLE.get(x) ?? 0;
export const deces = (x: number) => l(x) - l(x + 1);
export const actualiser = (somme: number, taux: number, ans: number) => somme / (1 + taux) ** ans;

export interface Vie { age: number; duree: number; taux: number; capital: number }
/** Prix, en une fois et sans chargement, de : un capital payé à la fin de l'année du décès ; un capital payé en cas de vie au terme ; une annuité de 1 DT payée d'avance. */
export function primesPures({ age, duree, taux, capital }: Vie) {
  const annees = Array.from({ length: duree }, (_, k) => ({
    k: k + 1, survivants: l(age + k), deces: deces(age + k),
    valeur: (deces(age + k) / l(age)) * actualiser(capital, taux, k + 1),
  }));
  const decesPU = annees.reduce((s, a) => s + a.valeur, 0);
  const vie = (l(age + duree) / l(age)) * actualiser(capital, taux, duree);
  const annuite = annees.reduce((s, _, k) => s + (l(age + k) / l(age)) * actualiser(1, taux, k), 0);
  return { annees, deces: decesPU, vie, annuite, primeDeces: decesPU / annuite, primeVie: vie / annuite, primeMixte: (decesPU + vie) / annuite };
}
/** Provision mathématique d'un contrat mixte à prime annuelle constante, à la fin de chaque année. */
export function provisions(c: Vie) {
  const prime = primesPures(c).primeMixte, res = [{ annee: 0, pm: 0, interets: 0, deces: 0 }];
  for (let k = 0; k < c.duree; k++) {
    const x = c.age + k, q = deces(x) / l(x), avant = (res[k]!.pm + prime) * (1 + c.taux);
    res.push({ annee: k + 1, pm: (avant - q * c.capital) / (1 - q), interets: (res[k]!.pm + prime) * c.taux, deces: q * c.capital });
  }
  return { prime, annees: res };
}
/** Rente annuelle viagère, payée en fin d'année, que finance un capital. */
export function rente(capital: number, age: number, taux: number) {
  let a = 0; for (let k = 1; age + k <= AGE_MAX; k++) a += (l(age + k) / l(age)) * actualiser(1, taux, k);
  return { diviseur: a, rente: capital / a };
}
/** Épargne : versement en début d'année, frais sur versement, intérêts capitalisés. */
export function epargne(x: { versement: number; frais: number; taux: number; ans: number }) {
  const net = x.versement * (1 - x.frais), soldes: number[] = [];
  for (let k = 0; k < x.ans; k++) soldes.push(((soldes[k - 1] ?? 0) + net) * (1 + x.taux));
  return { net, soldes, verse: x.versement * x.ans };
}
/** Capital restant dû d'un prêt à annuités constantes. */
export function restantDu(pret: number, taux: number, ans: number) {
  const annuite = (pret * taux) / (1 - (1 + taux) ** -ans), r = [pret];
  for (let k = 0; k < ans; k++) r.push(Math.max(0, r[k]! * (1 + taux) - annuite));
  return { annuite, soldes: r };
}
