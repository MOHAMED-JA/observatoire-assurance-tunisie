/** Compte d'un fonds des adhérents (code des assurances, articles 205 et 211 à 214). */
export const WAKALA_MAX = 0.3, MOUDHARABA_MAX = 0.25, EQUILIBRAGE_MIN = 0.3, EQUILIBRAGE_PLAFOND = 0.5;
export interface Fonds { cotisations: number; wakala: number; sinistres: number; provisions: number; retakaful: number; placements: number; moudharaba: number }
export function fonds(f: Fonds, pret = 0, dejaMis = 0) {
  const commission = f.cotisations * f.wakala, partGestion = Math.max(0, f.placements) * f.moudharaba;
  const excedent = f.cotisations - commission - f.sinistres - f.provisions - f.retakaful + f.placements - partGestion;
  const rembourse = Math.min(Math.max(0, excedent), pret), reste = Math.max(0, excedent) - rembourse;
  const equilibrage = Math.min(reste * EQUILIBRAGE_MIN, Math.max(0, f.cotisations * EQUILIBRAGE_PLAFOND - dejaMis));
  return { commission, partGestion, excedent, rembourse, equilibrage, distribuable: reste - equilibrage };
}
/** Déficit : la provision d'équilibrage d'abord, le prêt sans intérêt ensuite. */
export const combler = (deficit: number, equilibrage: number) => ({ puise: Math.min(deficit, equilibrage), pret: Math.max(0, deficit - equilibrage) });
/** Bilan combiné d'une année (chapitre 18) : le fonds et l'entreprise tiennent chacun leurs comptes, puis on additionne les deux colonnes. */
export interface Entreprise { capital: number; charges: number; resteDu: number }
export function combine(f: Fonds, e: Entreprise) {
  const r = fonds(f), commissions = r.commission + r.partGestion, verse = commissions - e.resteDu, resultat = commissions - e.charges;
  const banqueFonds = f.cotisations - f.sinistres - f.retakaful + f.placements - verse, banqueEntreprise = e.capital + verse - e.charges;
  return { commissions, resultat, surplus: r.excedent, banqueFonds, banqueEntreprise, totalFonds: banqueFonds, totalEntreprise: banqueEntreprise + e.resteDu, passifFonds: r.excedent + f.provisions + e.resteDu, passifEntreprise: e.capital + resultat };
}
