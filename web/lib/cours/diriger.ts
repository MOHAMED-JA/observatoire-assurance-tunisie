/** Calculs partagés par les chapitres « Diriger » et leurs simulateurs. */

/** Premières années d'une compagnie, en MD : primes qui montent d'un même pas, frais fixes, fonds propres qui restent. */
export const fonder = (capital: number, depart: number, pas: number, sp: number, variables: number, fixes: number, garde: number, annees = 5) => {
  let fonds = capital;
  return Array.from({ length: annees }, (_, i) => {
    const primes = depart + pas * i, resultat = primes * (1 - sp - variables) - fixes;
    fonds += resultat;
    return { an: i + 1, primes, resultat, fonds, marge: 0.2 * primes * Math.max(0.5, garde) };
  });
};

/** Deux façons de calculer la prime d'un directeur commercial : sur les ventes, ou sur le résultat technique. */
export const recompenser = (primes: number, sp: number, frais: number, surVentes: number, surResultat: number) => {
  const resultat = primes * (1 - sp - frais);
  return { resultat, ventes: primes * surVentes, technique: Math.max(0, resultat) * surResultat };
};

/** Personnes nécessaires pour traiter un volume de dossiers. */
export const equiper = (dossiers: number, minutes: number, jours: number, heures: number, absence: number) => {
  const travail = (dossiers * minutes) / 60, personne = jours * heures * (1 - absence), exact = travail / personne;
  return { travail, personne, exact, equipe: Math.ceil(exact - 1e-9) };
};

/** Panne : ce qu'il faut ressaisir depuis la dernière copie, et ce que coûte l'arrêt. */
export const tomber = (parHeure: number, copie: number, arret: number, minutes: number, coutHeure: number, personnes: number) => {
  const perdues = parHeure * copie, ressaisie = (perdues * minutes) / 60;
  return { perdues, ressaisie, reprise: ressaisie * coutHeure, immobile: arret * personnes * coutHeure, total: ressaisie * coutHeure + arret * personnes * coutHeure };
};

/** Impôts sur le bénéfice d'un assureur (dinars) : impôt 40 %, contribution sociale 4 points, contribution de 4 % avec minimum. */
export const IS = 0.4, SOCIALE = 0.04, SECU = 0.04, SECU_MIN = 10_000, MINIMUM = 0.002;
export const imposer = (comptable: number, ajoute: number, retire: number, ca: number) => {
  const fiscal = Math.max(0, comptable + ajoute - retire), minimum = Math.max(500, ca * MINIMUM);
  const impot = Math.max(fiscal * IS, minimum), sociale = Math.max(500, fiscal * SOCIALE), secu = Math.max(SECU_MIN, fiscal * SECU);
  return { fiscal, minimum, auMinimum: minimum > fiscal * IS, impot, sociale, secu, total: impot + sociale + secu };
};

/** Fusion : actions nouvelles à créer pour les associés de la société absorbée. */
export const echanger = (valeurA: number, actionsA: number, valeurB: number, actionsB: number) => {
  const a = valeurA / actionsA, b = valeurB / actionsB, parite = b / a, nouvelles = actionsB * parite;
  return { a, b, parite, nouvelles, part: nouvelles / (actionsA + nouvelles) };
};

/** Étage de réassurance `portee` au-dessus de `priorite`, avec une reconstitution payante. */
export const reconstituer = (sinistre: number, priorite: number, portee: number, prime: number, taux: number) => {
  const reassureur = Math.min(portee, Math.max(0, sinistre - priorite)), usage = reassureur / portee;
  return { reassureur, usage, supplement: usage * prime * taux, trou: Math.max(0, sinistre - priorite - portee) };
};

/** Commission à échelle : taux de base, points gagnés ou perdus autour d'un S/P pivot, entre deux bornes. */
export const echelle = (sp: number, base = 0.3, pivot = 0.6, pente = 0.5, min = 0.25, max = 0.38) => Math.min(max, Math.max(min, base + (pivot - sp) * pente));
