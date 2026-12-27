/** Calculs des chapitres fraude, numérique et climat, et des sections flotte, décennale et IFRS 17. */

/** Un détecteur face à `n` dossiers : `taux` de fraude réelle, part des fraudes repérées, part des dossiers honnêtes signalés à tort. */
export const detecter = (n: number, taux: number, reperees: number, fausses: number) => {
  const fraudes = n * taux, vraies = fraudes * reperees, alertes = (n - fraudes) * fausses, total = vraies + alertes;
  return { fraudes, vraies, alertes, total, manquees: fraudes - vraies, fiabilite: total ? vraies / total : 0 };
};
/** Probabilité de vivre au moins une fois, en `annees`, un événement de période de retour `retour`. */
export const auMoinsUneFois = (retour: number, annees: number) => 1 - (1 - 1 / retour) ** annees;
/** Fonds des calamités agricoles : décrets n° 2018-821 et n° 2018-822. Résultat avant la limite des ressources du fonds. */
export const CALAMITE = { contribution: 0.025, seuil: 0.25, quotite: 0.6 } as const;
export const calamite = (valeur: number, degats: number) => ({ contribution: valeur * CALAMITE.contribution, dommage: valeur * degats, indemnite: degats + 1e-9 >= CALAMITE.seuil ? valeur * degats * CALAMITE.quotite : 0 });
/** Contrat paramétrique : rien au-dessus de `seuil`, tout le capital sous `sortie`, en ligne droite entre les deux. */
export const parametrique = (pluie: number, seuil: number, sortie: number, capital: number) => capital * Math.min(1, Math.max(0, (seuil - pluie) / (seuil - sortie)));
/** Prime d'un parc : la prime actuelle, corrigée du rapport entre S/P observé et S/P visé. */
export const parc = (prime: number, sinistres: number, primes: number, vise: number, prevention = 0) => { const sp = (sinistres / primes) * (1 - prevention); return { sp, prime: prime * (sp / vise) }; };
/** IFRS 17, modèle général simplifié, sans intérêt : marge de service contractuelle, ou perte immédiate. */
export const ifrs17 = (primes: number, flux: number, risque: number, annees: number) => { const marge = primes - flux - risque; return { csm: Math.max(0, marge), perte: Math.max(0, -marge), parAn: Math.max(0, marge) / annees }; };
/** Vente en ligne : visites, devis, contrats, coût d'un contrat gagné. */
export const entonnoir = (visites: number, devis: number, signature: number, budget: number) => { const d = visites * devis, c = d * signature; return { devis: d, contrats: c, cout: c ? budget / c : 0 }; };
/** Expertise automobile : barème de la FTUSA, hors TVA. `km` : trajet aller et retour. Lecture par tranches, plafond sur les seuls honoraires. */
export const EXPERTISE = { dossier: 25, seuil: 1_000, bas: 0.03, haut: 0.01, plafond: 600, carence: 30, inclus: 15, loin: 100, km: 0.2, kmLoin: 0.25 } as const;
export const expertise = (dommage: number, km: number) => {
  const E = EXPERTISE, brut = Math.min(dommage, E.seuil) * E.bas + Math.max(0, dommage - E.seuil) * E.haut, honoraires = Math.min(E.plafond, brut);
  const deplacement = Math.max(0, Math.min(km, E.loin) - E.inclus) * E.km + Math.max(0, km - E.loin) * E.kmLoin;
  return { brut, honoraires, deplacement, total: E.dossier + honoraires + deplacement, carence: E.carence + deplacement };
};
