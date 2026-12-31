import type { BlocWord } from "@/lib/docx";
import { memoire } from "./memoire";

/** Un passage surligné, une note, ou les deux. `d` et `q` : place et texte exact dans la section ; `v` : le passage tel qu'on le lit. */
export interface Note { id: string; c: string; s: string; t: string; d: number; q: string; v: string; n: string; j: string }
export const LONGUEUR = 2000;

const texte = (x: unknown): x is string => typeof x === "string";
const estNote = (x: unknown): x is Note => {
  const n = x as Note | null;
  return !!n && typeof n === "object" && [n.id, n.c, n.s, n.t, n.q, n.v, n.n, n.j].every(texte) && Number.isInteger(n.d) && /^[a-z0-9-]+$/.test(n.c) && /^[a-z0-9-]*$/.test(n.s);
};
export const MES_NOTES = memoire<readonly Note[]>("oat-cours-notes", [], (lu) => (Array.isArray(lu) ? lu.filter(estNote) : []));

/** Place du passage dans le texte de la section : à l'endroit noté, sinon la copie la plus proche (le livre a pu être corrigé), sinon -1. */
export function placeDe(section: string, n: Pick<Note, "d" | "q">): number {
  if (!n.q) return -1;
  if (section.startsWith(n.q, n.d)) return n.d;
  let mieux = -1;
  for (let i = section.indexOf(n.q); i >= 0; i = section.indexOf(n.q, i + 1)) if (mieux < 0 || Math.abs(i - n.d) < Math.abs(mieux - n.d)) mieux = i;
  return mieux;
}
/** Dans l'ordre du livre, puis de la page. */
export function ranger(notes: readonly Note[], chapitres: readonly string[], sections: readonly string[] = []): Note[] {
  const rang = (xs: readonly string[], x: string) => { const i = xs.indexOf(x); return i < 0 ? xs.length : i; };
  return [...notes].sort((a, b) => rang(chapitres, a.c) - rang(chapitres, b.c) || rang(sections, a.s) - rang(sections, b.s) || a.t.localeCompare(b.t, "fr", { numeric: true }) || a.d - b.d || a.j.localeCompare(b.j));
}
/** Le document Word : un titre par chapitre, puis chaque passage, sa section et la note. */
export function notesWord(notes: readonly Note[], chapitres: readonly { id: string; n: number; titre: string }[], mots: { titre: string; source: string; note: string; adresse: (c: string, s: string) => string }): BlocWord[] {
  const blocs: BlocWord[] = [{ genre: "titre", x: mots.titre }, { genre: "petit", x: mots.source }];
  for (const c of chapitres) {
    const siennes = ranger(notes.filter((n) => n.c === c.id), [c.id]);
    if (siennes.length) blocs.push({ genre: "h1", x: `${c.n}. ${c.titre}` });
    for (const n of siennes) {
      if (n.v) blocs.push({ genre: "citation", x: n.v });
      if (n.n) blocs.push({ genre: "p", x: [{ gras: `${mots.note} ` }, n.n] });
      blocs.push({ genre: "petit", x: [{ texte: n.t || c.titre, url: mots.adresse(n.c, n.s) }] });
    }
  }
  return blocs;
}
