import { memoire } from "./memoire";

/** Cartes de révision : une carte sue revient de plus en plus tard, une carte ratée revient tout de suite. */
export type Carte = readonly [boite: number, jour: number];
export type Cartes = Readonly<Record<string, Carte>>;
/** Jours d'attente selon le nombre de bonnes réponses de suite. */
export const ATTENTE = [0, 1, 3, 7, 16, 35] as const;
/** À partir de quatre bonnes réponses de suite, la carte est comptée comme retenue. */
export const RETENUE = 4;
export const NOUVELLES = 10, SEANCE = 20;

/** Numéro du jour, à l'heure de l'appareil. */
export const jourDe = (d: Date): number => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
/** Identifiant court et stable d'une question : son texte. */
export function cleDe(q: string): string {
  let h = 0x811c9dc5;
  for (const c of q) h = Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0;
  return h.toString(36);
}
export function noter(c: Carte | undefined, su: boolean, jour: number): Carte {
  const b = su ? Math.min(ATTENTE.length - 1, (c?.[0] ?? 0) + 1) : 0;
  return [b, jour + ATTENTE[b]!];
}
export const estDue = (c: Carte | undefined, jour: number): boolean => c !== undefined && c[1] <= jour;
/** Une séance : les cartes attendues, les plus anciennes d'abord, puis quelques nouvelles dans l'ordre du livre. */
export function seance(cles: string[], cartes: Cartes, jour: number): string[] {
  const dues = cles.filter((k) => estDue(cartes[k], jour)).sort((a, b) => cartes[a]![1] - cartes[b]![1]).slice(0, SEANCE);
  return [...dues, ...cles.filter((k) => !cartes[k]).slice(0, Math.min(NOUVELLES, SEANCE - dues.length))];
}
/** Après une réponse : la carte sue quitte la file ; la carte ratée revient trois cartes plus loin. */
export const avancer = (file: string[], su: boolean): string[] => {
  const [k, ...reste] = file;
  return k === undefined || su ? reste : [...reste.slice(0, 3), k, ...reste.slice(3)];
};
export const compter = (cles: string[], cartes: Cartes, jour: number) => ({
  dues: cles.filter((k) => estDue(cartes[k], jour)).length,
  vues: cles.filter((k) => cartes[k]).length,
  retenues: cles.filter((k) => (cartes[k]?.[0] ?? 0) >= RETENUE).length,
});

export const MES_CARTES = memoire<Cartes>("oat-cours-cartes", {}, (lu) =>
  Object.fromEntries(Object.entries((lu ?? {}) as Record<string, unknown>).filter((e): e is [string, [number, number]] =>
    /^[a-z0-9]+$/.test(e[0]) && Array.isArray(e[1]) && e[1].length === 2 && Number.isInteger(e[1][0]) && e[1][0] >= 0 && e[1][0] < ATTENTE.length && Number.isInteger(e[1][1]))));
