/** Économie de prime et perte d'indemnité quand un capital est sous-déclaré (règle proportionnelle de capitaux). `taux` : prime par dinar assuré. */
export function sousAssurance(x: { valeur: number; assure: number; dommage: number; taux: number }) {
  const rapport = Math.min(1, x.assure / x.valeur), indemnite = Math.min(x.dommage * rapport, x.assure);
  return { rapport, indemnite, perte: x.dommage - indemnite, economie: Math.max(0, x.valeur - x.assure) * x.taux };
}
/** Avarie commune : chacun contribue en proportion de sa valeur, y compris la marchandise sacrifiée. */
export function avarieCommune(valeurs: readonly number[], sacrifices: readonly number[], depenses: number) {
  const masse = valeurs.reduce((a, b) => a + b, 0), aPartager = sacrifices.reduce((a, b) => a + b, 0) + depenses, taux = aPartager / masse;
  return { masse, aPartager, taux, parts: valeurs.map((v) => v * taux), soldes: valeurs.map((v, i) => sacrifices[i]! - v * taux) };
}
