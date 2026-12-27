/** Exercice 2025 : chiffres repris des rapports annuels de la FTUSA et du CGA (publiés en 2026), absents des séries du site. Millions de dinars. */
export const FTUSA25 = {
  annee: 2025,
  /** Compte d'exploitation, affaires directes et acceptations (p. 40). */
  compte: { emises: 4242.598, acquises: 4167.924, sinistresPayes: 2355.501, provSinistres: 811.15, equilibrage: 1.014, autres: 5.093, souscription: 1005.354, frais: 991.77, financier: 699.629, reassurance: 288.779, technique: 424.434 },
  resultatBilans: 404.295, // p. 41
  /** Provisions techniques (p. 38). */
  provisions: { ppna: 902.117, mathematique: 4932.617, sapVie: 263.664, sapNonVie: 3350.384, pbVie: 109.48, pbNonVie: 69.1, egalisation: 58.07, autresVie: 7.556, autresNonVie: 64.296, total: 9757.283 },
  fondsPropres: 2210.146, placements: 11152.683, produitsPlacements: 739.773, // p. 40 et 41
  fraisDetail: { acquisition: 614.264, autres: 377.506 }, // p. 39
  /** Réassurance par branche, affaires directes (p. 30 et 31) : primes émises, cédées, sinistres réglés, part des réassureurs, commissions. */
  cessions: [
    { nom: "Incendie", emises: 222.271, cedees: 180.455, sinistres: 92.772, reassureurs: 61.124, commissions: 38.85 },
    { nom: "Transport", emises: 108.79, cedees: 78.733, sinistres: 18.288, reassureurs: 9.392, commissions: 13.519 },
    { nom: "Crédit", emises: 22.525, cedees: 14.089, sinistres: 7.22, reassureurs: 4.901, commissions: 3.769 },
    { nom: "Risques divers", emises: 218.351, cedees: 131.203, sinistres: 55.361, reassureurs: 21.37, commissions: 25.708 },
    { nom: "Risques agricoles", emises: 15.59, cedees: 7.977, sinistres: 8.461, reassureurs: 2.538, commissions: 1.434 },
    { nom: "Automobile", emises: 1658.818, cedees: 133.134, sinistres: 1034.026, reassureurs: 47.371, commissions: 42.555 },
    { nom: "Groupe maladie", emises: 640.962, cedees: 37.653, sinistres: 561.212, reassureurs: 15.408, commissions: 8.504 },
    { nom: "Vie", emises: 1336.459, cedees: 65.901, sinistres: 570.855, reassureurs: 24.721, commissions: 21.855 },
  ],
  cessionTotal: { emises: 4223.767, cedees: 649.146, reassureurs: 186.843, commissions: 156.193 },
  /** Années 2023, 2024, 2025. */
  trois: { annees: [2023, 2024, 2025], emises: [3445.888, 3819.632, 4242.598], payes: [1856.785, 2227.096, 2355.501], provisions: [8105.462, 8860.244, 9757.283], placements: [9188.972, 10033.811, 11152.683], technique: [272.163, 338.657, 424.434] },
};
export const CGA25 = {
  societes: { total: 24, anonymes: 22, mutuelles: 2, multi: 15, takaful: 3, vie: 7, credit: 1, reassurance: 1, offshore: 6 }, // p. 20
  intermediaires: { total: 1343, agents: 1171, courtiers: 70, producteurs: 102 }, // p. 20
  experts: 1213, commissaires: 100, actuaires: 30, employes: 4553, // p. 20, 21 et 36
};
/** Comptes d'exploitation par branche en 2025, en millions de dinars (FTUSA, pages 44 à 79). `sp` et `technique` : 2023, 2024, 2025. */
export const BRANCHE25 = {
  auto: { emises: 1658.818, acquises: 1595.343, charge: 1082.288, souscription: 522.508, frais: 472.423, financier: 244.735, reassurance: -37.493, sp: [75.87, 71.75, 67.84], technique: [84.901, 183.7, 257.327] },
  sante: { emises: 640.962, acquises: 642.06, charge: 568.627, souscription: 70.273, frais: 107.728, financier: 12.645, reassurance: -12.771, sp: [92.47, 89.92, 88.56], technique: [-33.504, -54.023, -37.581] },
  transport: { emises: 108.79, acquises: 109.588, charge: 26.42, souscription: 86.249, frais: 36.944, financier: 5.132, reassurance: -53.198, sp: [15.77, 17.73, 24.11], technique: [23.185, 5.964, 1.238] },
  incendie: { emises: 222.271, acquises: 219.416, charge: 83.453, souscription: 140.964, frais: 67.234, financier: 20.238, reassurance: -81.003, sp: [70.34, 34.89, 38.03], technique: [6.504, 22.344, 12.965] },
  divers: { emises: 218.351, acquises: 209.422, charge: 54.402, souscription: 159.277, frais: 88.391, financier: 31.364, reassurance: -88.799, sp: [32.84, 29.16, 25.98], technique: [42.088, 27.632, 13.45] },
  credit: { emises: 22.525, acquises: 22.22, charge: 9.511, souscription: 14.306, frais: 10.903, financier: 2.49, reassurance: -3.523, sp: [71.87, 21.55, 42.8], technique: [2.145, 2.491, 2.371] },
  agricole: { emises: 15.59, acquises: 15.131, charge: 8.052, souscription: 7.861, frais: 4.799, financier: 2.706, reassurance: -4.019, sp: [93.43, 44.43, 53.22], technique: [-3.419, 0.524, 1.749] },
  vie: { emises: 1336.459, souscription: -8.064, frais: 196.242, financier: 377.722, reassurance: -3.484, technique: [148.553, 149.103, 169.932], provisionMathematique: [3647.683, 4199.404, 4932.617], payes: [336.998, 565.826, 570.855] },
} as const;

/** Compte d'exploitation 2025 par branche, affaires directes, en millions de dinars (FTUSA, rapport annuel 2025, p. 85). */
export const COMPTE25 = [
  { nom: "Automobile", emises: 1658.818, acquises: 1595.343, prestations: 1072.835, acquisition: 280.109, gestion: 192.314, financier: 244.735, cedees: 133.134, sinistresCedes: 47.371, commissionsRecues: 42.555, reassurance: -37.493, technique: 257.327 },
  { nom: "Vie", emises: 1336.459, acquises: 1336.459, prestations: 1344.523, acquisition: 129.208, gestion: 67.035, financier: 377.722, cedees: 65.901, sinistresCedes: 24.721, commissionsRecues: 21.855, reassurance: -3.484, technique: 169.932 },
  { nom: "Groupe maladie", emises: 640.962, acquises: 642.06, prestations: 571.787, acquisition: 63.431, gestion: 44.296, financier: 12.645, cedees: 37.653, sinistresCedes: 15.408, commissionsRecues: 8.504, reassurance: -12.771, technique: -37.581 },
  { nom: "Incendie", emises: 222.271, acquises: 219.416, prestations: 78.452, acquisition: 44.55, gestion: 22.684, financier: 20.238, cedees: 180.455, sinistresCedes: 61.124, commissionsRecues: 38.85, reassurance: -81.003, technique: 12.965 },
  { nom: "Risques divers", emises: 218.351, acquises: 209.422, prestations: 50.145, acquisition: 61.901, gestion: 26.49, financier: 31.364, cedees: 131.203, sinistresCedes: 21.37, commissionsRecues: 25.708, reassurance: -88.799, technique: 13.45 },
  { nom: "Transport", emises: 108.79, acquises: 109.588, prestations: 23.34, acquisition: 24, gestion: 12.944, financier: 5.132, cedees: 78.733, sinistresCedes: 9.392, commissionsRecues: 13.519, reassurance: -53.198, technique: 1.238 },
  { nom: "Crédit", emises: 22.525, acquises: 22.22, prestations: 7.914, acquisition: 3.492, gestion: 7.411, financier: 2.49, cedees: 14.089, sinistresCedes: 4.901, commissionsRecues: 3.769, reassurance: -3.523, technique: 2.371 },
  { nom: "Agricole", emises: 15.59, acquises: 15.131, prestations: 7.271, acquisition: 2.87, gestion: 1.928, financier: 2.706, cedees: 7.977, sinistresCedes: 2.538, commissionsRecues: 1.434, reassurance: -4.019, technique: 1.749 },
] as const;
/** Total du marché 2025, affaires directes et acceptations (même source, p. 38 à 41 et 85). */
export const TOTAL25 = {
  emises: 4242.598, variationPpna: -74.673, acquises: 4167.924, prestations: 3162.57, payes: 2355.501, variationSap: 811.15, egalisation: 1.014, autresTechniques: 5.093,
  souscription: 1005.354, acquisition: 614.264, gestion: 377.506, frais: 991.77, produitsPlacements: 739.773, participation: 40.144, financier: 699.629, reassurance: -288.779, technique: 424.434,
  cedees: 657.549, sinistresCedes: 187.75, commissionsRecues: 158.022,
  provisions: { ppna: 902.117, mathematique: 4932.617, sapVie: 263.664, sapNonVie: 3350.384, participationVie: 109.48, participationNonVie: 69.1, egalisation: 58.07, autresVie: 7.556, autresNonVie: 64.296, total: 9757.283 },
  fondsPropres: 2210.146, placements: 11152.683, resultat: 404.295,
} as const;
