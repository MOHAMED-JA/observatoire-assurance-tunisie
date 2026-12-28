/** Calculs partagés par les chapitres de la partie « Les sinistres » et leurs simulateurs. */

/** SMIG annuel du régime de 40 heures en 2026 : 470,251 DT par mois, soit 5 643 DT par an une fois arrondi. */
export const SMIG40 = 5_643;

export const AGES_POINT = ["moins de 18 ans", "18 à 24", "25 à 29", "30 à 39", "40 à 59", "60 et plus"];
/** Valeur du point d'incapacité, en % du SMIG annuel (code des assurances, article 133). Première colonne : taux maximal de la tranche. */
export const POINT: readonly (readonly [number, ...number[]])[] = [
  [5, 10, 10, 10, 10, 9, 9], [10, 11, 11, 11, 11, 11, 9], [15, 12, 12, 12, 12, 11, 9], [20, 14, 12, 12, 12, 11, 11], [30, 15, 14, 14, 14, 12, 11],
  [40, 16, 15, 15, 14, 12, 11], [50, 16, 16, 15, 15, 13, 11], [70, 17, 17, 16, 16, 14, 12], [90, 23, 18, 17, 17, 15, 13], [100, 26, 21, 20, 20, 17, 16],
];
export const DEGRES = ["sans effet", "faible", "moyen", "important", "grave", "très grave"];
export const AGES_METIER = ["18 à 24 ans", "25 à 29", "30 à 34", "35 à 39", "40 à 44", "45 à 49", "50 et plus"];
/** Préjudice professionnel, en % du revenu annuel (article 134). Une ligne par degré. */
export const METIER: readonly (readonly number[])[] = [
  [0, 0, 0, 0, 0, 0, 0], [10, 10, 8, 8, 6, 6, 5], [30, 25, 20, 15, 15, 10, 10], [50, 45, 40, 35, 30, 25, 15], [70, 65, 60, 55, 45, 35, 25], [100, 90, 80, 70, 60, 50, 40],
];
const rang = (age: number, bornes: number[]) => { const i = bornes.findIndex((b) => age < b); return i < 0 ? bornes.length : i; };
/** Valeur d'un point, en % du SMIG annuel. */
export const valeurPoint = (age: number, taux: number): number => POINT.find((l) => taux <= l[0])![1 + rang(age, [18, 25, 30, 40, 60])]!;
/** Préjudice corporel : points × valeur du point. */
export const corporelIpp = (age: number, taux: number, smig = SMIG40): number => (taux < 1 ? 0 : (taux * valeurPoint(age, taux) * smig) / 100);
/** Part du revenu annuel versée pour le préjudice professionnel. Le tableau commence à 18 ans. */
export const partMetier = (age: number, degre: number): number => METIER[degre]![rang(age, [25, 30, 35, 40, 45, 50])]!;

/** Stock présent un jour donné, d'après les livres. Marge exprimée en part du prix de vente. */
export const stockComptable = (debut: number, achats: number, ventes: number, marge: number): number => debut + achats - ventes * (1 - marge);

/** Partage d'un recours : ce que rembourse l'autre assureur, réparti au prorata entre la compagnie et son assuré. */
export function partagerRecours(dommage: number, franchise: number, part: number, moisRetard = 0) {
  const paye = Math.max(0, dommage - franchise), rendu = dommage * part, compagnie = dommage ? (rendu * paye) / dommage : 0;
  return { paye, rendu, compagnie, assure: rendu - compagnie, interet: rendu * 0.01 * moisRetard, reste: paye - compagnie };
}

/** Valeur aujourd'hui d'une somme attendue dans plusieurs années. */
export const valeurAujourdhui = (somme: number, ans: number, taux: number): number => somme / (1 + taux) ** ans;
