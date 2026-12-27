/** Sociétés d'assurance cotées, exercice 2025 : fiches de tunis-stockexchange.com lues le 27/12/2026. Copie figée pour le livre.
 *  Capitaux propres et résultat en millions de dinars ; per, pbr et rendement (%) tels que publiés. */
export const COTEES = [
  { nom: "ASTREE", cp: 204.13, rn: 34.77, per: 7.9, pbr: 1.352, rendement: 5.4 },
  { nom: "Assurances Maghrebia", cp: 241.82, rn: 43.43, per: 5.9, pbr: 0.958, rendement: 5.1 },
  { nom: "Assurances Maghrebia Vie", cp: 152.51, rn: 23.36, per: 7.1, pbr: 1.09, rendement: 6.3 },
  { nom: "BH Assurance", cp: 103.99, rn: 11.13, per: 15.1, pbr: 1.456, rendement: 2.5 },
  { nom: "BNA Assurances", cp: 82.97, rn: 17.05, per: 16.1, pbr: 3.307, rendement: null },
  { nom: "STAR", cp: 450.15, rn: 38.89, per: 23.2, pbr: 1.514, rendement: 6.6 },
  { nom: "Tunis Re", cp: 275.53, rn: 26.98, per: 7.7, pbr: 0.753, rendement: 5.3 },
] as const;
export const mediane = (v: readonly number[]) => { const s = [...v].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
