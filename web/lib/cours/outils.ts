/** Calculs de la partie « Approfondir » : hasard, tableur, takaful. Textes et simulateurs les partagent. */
export const moyenne = (x: readonly number[]) => x.reduce((a, b) => a + b, 0) / x.length;
export const mediane = (x: readonly number[]) => { const t = [...x].sort((a, b) => a - b), m = t.length / 2; return t.length % 2 ? t[Math.floor(m)]! : (t[m - 1]! + t[m]!) / 2; };
export const ecart = (x: readonly number[]) => { const m = moyenne(x); return Math.sqrt(moyenne(x.map((v) => (v - m) ** 2))); };
/** Vingt coûts de sinistres, en dinars : la feuille « Hasard » du classeur. */
export const VINGT = [300, 350, 400, 450, 500, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950, 1000, 1100, 1250, 1400, 26_000] as const;
/** Chance d'avoir exactement k événements quand on en attend `m`. */
export function poisson(m: number, k: number): number { let p = Math.exp(-m); for (let i = 1; i <= k; i++) p *= m / i; return p; }
export const poissonAuDela = (m: number, k: number) => Math.max(0, 1 - Array.from({ length: k + 1 }, (_, i) => poisson(m, i)).reduce((a, b) => a + b, 0));
/** Une alerte sur `total` cas : combien sont vraies ? */
export function alerter(total: number, rare: number, detecte: number, fausse: number) {
  const vrais = total * rare, justes = vrais * detecte, fausses = (total - vrais) * fausse;
  return { vrais, justes, fausses, alertes: justes + fausses, fiable: justes + fausses > 0 ? justes / (justes + fausses) : 0 };
}
/** Sondage : marge à 95 % autour d'une part observée. */
export const marge95 = (part: number, n: number) => 2 * Math.sqrt((part * (1 - part)) / n);

/** Fabriquer un outil : minutes gagnées chaque mois contre heures de fabrication. */
export function automatiser(main: number, outil: number, foisParMois: number, fabrication: number, entretien: number) {
  const gain = ((main - outil) * foisParMois) / 60 - entretien;
  return { gain, mois: gain > 0 ? fabrication / gain : Infinity, an: gain * 12 - fabrication };
}

/** Commission wakala (arrêté du 15 mars 2022) : charges couvertes ÷ cotisations de l'année précédente, plus une marge, 30 % au plus. */
export function tauxWakala(charges: number, cotisations: number, marge: number, prevues: number) {
  const base = charges / cotisations, voulu = base + marge, taux = Math.min(0.3, voulu);
  return { base, voulu, taux, plafonne: voulu > 0.3 + 1e-9, commission: taux * prevues };
}
/** Prêt sans intérêt remboursé par les surplus suivants, avant toute réserve (article 214). */
export function rembourser(pret: number, surplus: readonly number[]) {
  let du = pret;
  return surplus.map((s) => { const rendu = Math.min(du, Math.max(0, s)); du -= rendu; return { surplus: s, rendu, du, libre: Math.max(0, s) - rendu }; });
}
/** Trois façons de partager un surplus (règlement CGA n° 1/2022, article 5). */
export function partager(surplus: number, membres: readonly { cotisation: number; recu: number }[]) {
  const par = (poids: number[]) => { const t = poids.reduce((a, b) => a + b, 0); return poids.map((x) => (t ? (surplus * x) / t : 0)); };
  return {
    tous: par(membres.map((m) => m.cotisation)),
    sansSinistre: par(membres.map((m) => (m.recu === 0 ? m.cotisation : 0))),
    net: par(membres.map((m) => Math.max(0, m.cotisation - m.recu))),
  };
}
/** La même année sous trois contrats entre le fonds et son gestionnaire, en MD. Le partage du surplus n'est pas permis en Tunisie (article 211). */
export function comparerModeles(cotisations: number, sinistres: number, placements: number) {
  const brut = cotisations - sinistres + placements;
  const w = cotisations * 0.28, m = placements * 0.25, part = Math.max(0, brut) * 0.6;
  return { tunisie: { gestion: w + m, fonds: brut - w - m }, mandat: { gestion: w, fonds: brut - w }, partage: { gestion: part, fonds: brut - part } };
}
