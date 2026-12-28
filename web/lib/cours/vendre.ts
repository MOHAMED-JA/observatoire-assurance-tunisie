/** Calculs partagés par les chapitres « Vendre et servir » et leurs simulateurs. */

/** Une remise réduit la prime et la commission. Les sinistres et les frais, eux, ne bougent pas. */
export const remiser = (prime: number, sinistres: number, frais: number, commission: number, remise: number) => {
  const nouvelle = prime * (1 - remise), marge = (p: number) => p * (1 - commission) - sinistres - frais;
  return { nouvelle, avant: marge(prime), apres: marge(nouvelle) };
};

/** Trésorerie d'une agence qui débute : `net` de commissions en plus chaque mois, charges fixes. */
export const demarrer = (apport: number, installation: number, charges: number, net: number, mois: number) => {
  const caisse = [apport - installation];
  for (let m = 1; m <= mois; m++) caisse.push(caisse[m - 1]! + net * m - charges);
  const creux = Math.min(...caisse);
  return { caisse, creux, moisCreux: caisse.indexOf(creux), equilibre: net > 0 ? Math.ceil(charges / net) : Infinity, besoin: apport - creux };
};

/** Campagne : contacts → rendez-vous → contrats, puis valeur d'un client fidèle. */
export const mesurerCampagne = (budget: number, contacts: number, rdv: number, signe: number, marge: number, fidelite: number) => {
  const visites = contacts * rdv, clients = visites * signe;
  return { visites, clients, cout: clients > 0 ? budget / clients : 0, valeur: marge / (1 - fidelite), gain: clients * (marge / (1 - fidelite)) - budget };
};

/** Attente moyenne en minutes avant d'être servi (formule d'Erlang). `null` : la file s'allonge sans fin. */
export const attendre = (arrivees: number, minutes: number, guichets: number): number | null => {
  const charge = (arrivees * minutes) / 60;
  if (charge >= guichets) return null;
  let terme = 1, somme = 1;
  for (let k = 1; k < guichets; k++) { terme *= charge / k; somme += terme; }
  const dernier = (terme * charge) / guichets / (1 - charge / guichets);
  return ((dernier / (somme + dernier)) * minutes) / (guichets - charge);
};

/** Note d'une offre : technique et prix, le moins cher recevant tous les points de prix. */
export const noterOffre = (technique: number, prix: number, moinsCher: number, poids: number) => technique * poids + (moinsCher / prix) * 100 * (1 - poids);
