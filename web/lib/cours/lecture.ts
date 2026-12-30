import { memoire } from "./memoire";

/** Où l'on s'est arrêté dans le Grand Livre, et les chapitres marqués comme lus. */
export interface Lecture { dernier: { c: string; s: string; t: string } | null; lus: readonly string[] }
const texte = (x: unknown): x is string => typeof x === "string";
export const LECTURE = memoire<Lecture>("oat-cours-lecture", { dernier: null, lus: [] }, (lu) => {
  const x = (lu ?? {}) as Partial<Lecture>, d = x.dernier;
  return {
    dernier: d && [d.c, d.s].every((y) => texte(y) && /^[a-z0-9-]*$/.test(y)) && d.c && texte(d.t) ? { c: d.c, s: d.s, t: d.t.slice(0, 200) } : null,
    lus: Array.isArray(x.lus) ? [...new Set(x.lus.filter((y): y is string => texte(y) && /^[a-z0-9-]+$/.test(y)))] : [],
  };
});
/** Rouvrir un chapitre en haut de page ne fait pas perdre la section où l'on était. */
export function arret(avant: Lecture["dernier"], c: string, s: string, t: string): Lecture["dernier"] {
  return !s && avant?.c === c ? avant : { c, s, t };
}
export const noterArret = (c: string, s: string, t: string) => {
  const x = LECTURE.lire(), d = arret(x.dernier, c, s, t);
  if (d !== x.dernier && (d?.c !== x.dernier?.c || d?.s !== x.dernier?.s)) LECTURE.poser({ ...x, dernier: d });
};
export const marquerLu = (c: string, lu: boolean) => {
  const x = LECTURE.lire();
  if (x.lus.includes(c) !== lu) LECTURE.poser({ ...x, lus: lu ? [...x.lus, c] : x.lus.filter((y) => y !== c) });
};
