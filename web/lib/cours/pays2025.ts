/**
 * Chapitres 22 et 23 : données arrêtées à l'exercice 2025, contrôlées par les tests contre les données de l'édition (content/cours/donnees.json).
 * Compagnies : CGA, rapport annuel 2025, annexe 1 (primes nettes, MD). Maroc : ACAPS. Algérie : CNA et ONS.
 */
export const COMPAGNIES25 = [
  ["STAR", 482.8, 431.2], ["Assurances BIAT", 318.2, 279.6], ["Assurances Maghrebia", 294.0, 268.6], ["GAT", 289.9, 259.8], ["COMAR", 282.3, 270.6],
  ["ASTREE", 277.7, 253.4], ["Lloyd Tunisien", 246.8, 216.4], ["CTAMA", 234.0, 207.1], ["MAE", 215.9, 209.5], ["BH Assurance", 208.7, 199.7],
] as const;
export const BRANCHES_MARCHE = { vie: [1148.2, 1336.5], auto: [1516.1, 1658.9], sante: [580.8, 641.0], incendie: [202.3, 222.3], divers: [210.2, 218.2], autres: [162.0, 165.7], total: [3819.6, 4242.6] } as const;
/** Parts dans les affaires directes (%), regroupement commun de la page Tunisie, Maroc et Algérie. */
export const STRUCTURE = {
  tn2015: [18.2, 46.1, 14.3, 4.3, 17.1], tn: [31.6, 39.3, 15.2, 2.6, 11.3], ma: [46.6, 25.6, 9.5, 1.3, 17.0],
} as const;
export const PENETRATION = {
  annees: [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024],
  tn: [1.96, 2.04, 2.2, 2.1, 2.12, 2.3, 2.5, 2.4, 2.4, 2.45], ma: [3.17, 3.5, 3.7, 3.7, 3.9, 4.1, 3.9, 4.0, 3.8, 3.7], dz: [0.69, 0.67, 0.66, 0.63, 0.66, 0.69, 0.61, 0.51, 0.52, 0.51],
} as const;
/** Primes 2015 à 2025, chacune dans sa monnaie : MD tunisiens, millions de dirhams, milliards de dinars algériens. */
export const PRIMES_PAYS = {
  annees: [2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025],
  tn: [1678.235, 1855.801, 2087.846, 2251.749, 2414.358, 2572.083, 2833.204, 3184.955, 3445.888, 3819.632, 4242.598],
  ma: [30421, 35102, 38920, 41363, 44886, 45702, 50214, 54503, 56688, 59623, 64127],
  dz: [131.177, 133.537, 139.526, 143.335, 152.23, 144.885, 153.508, 163.89, 173.655, 184.272, 200.455],
} as const;
/** Taux annuel moyen entre deux valeurs. */
export const tcam = (a: number, b: number, ans: number) => (b / a) ** (1 / ans) - 1;
