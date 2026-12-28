/** Points cochés des fiches de contrôle, gardés sur l'appareil : « fiche:rang ». */
const CLE = "oat-cours-fiches";
export type Coches = readonly string[];
const VIDE: Coches = [];
let etat: Coches | null = null;
const suivent = new Set<() => void>();

const charger = (): Coches => {
  try { const lu: unknown = JSON.parse(localStorage.getItem(CLE) ?? "[]"); return Array.isArray(lu) ? lu.filter((x): x is string => typeof x === "string" && /^[a-z-]+:\d+$/.test(x)) : VIDE; } catch { return VIDE; }
};
const poser = (x: Coches) => {
  etat = x;
  try { localStorage.setItem(CLE, JSON.stringify(x)); } catch { /* stockage refusé : les coches durent le temps de la page */ }
  for (const f of suivent) f();
};
export const lireCoches = (): Coches => (etat ??= charger());
export const cochesVides = (): Coches => VIDE;
export const suivreCoches = (f: () => void) => { suivent.add(f); return () => { suivent.delete(f); }; };
export const cocher = (cle: string) => { const x = lireCoches(); poser(x.includes(cle) ? x.filter((y) => y !== cle) : [...x, cle]); };
export const decocher = (fiche: string) => poser(lireCoches().filter((x) => !x.startsWith(`${fiche}:`)));
