/** Réponses de l'examen : partagées entre les cinq séries et le bilan de la page, gardées sur l'appareil. */
const CLE = "oat-cours-examen";
export type Reponses = Readonly<Record<number, number>>;
const VIDE: Reponses = {};
let etat: Reponses | null = null;
const suivent = new Set<() => void>();

const charger = (): Reponses => {
  try {
    const lu: unknown = JSON.parse(localStorage.getItem(CLE) ?? "{}");
    return Object.fromEntries(Object.entries(lu as object).filter(([n, v]) => Number(n) >= 1 && Number(n) <= 50 && [0, 1, 2].includes(v as number)));
  } catch { return VIDE; }
};
const poser = (x: Reponses) => {
  etat = x;
  try { localStorage.setItem(CLE, JSON.stringify(x)); } catch { /* stockage refusé : les réponses durent le temps de la page */ }
  for (const f of suivent) f();
};
export const lireReponses = (): Reponses => (etat ??= charger());
export const reponsesVides = (): Reponses => VIDE;
export const suivre = (f: () => void) => { suivent.add(f); return () => { suivent.delete(f); }; };
export const repondre = (n: number, choix: number) => poser({ ...lireReponses(), [n]: choix });
export const recommencer = () => poser(VIDE);
/** Bonnes réponses demandées pour l'attestation : sept sur dix. */
export const SEUIL_EXAMEN = 35;
