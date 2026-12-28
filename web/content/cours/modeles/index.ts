/** Modèles du Grand Livre : lettres à remplir et fiches de contrôle à cocher. */
import { FICHES_TEXTE } from "./fiches";
import { ARTICLE_11, LETTRES_TEXTE } from "./lettres";

export interface Lieu { c: string; s: string }
interface Modele { id: string; titre: string; groupe: string; quand: string; ou: Lieu[] }
export interface Lettre extends Modele { loi: string; envoi: string; a: string; objet: string; corps: string[]; pieces: string[]; ouverture: string; fin: string }
export interface Fiche extends Modele { points: string[] }
export interface Groupe<T> { id: string; titre: string; modeles: T[] }

const GROUPES_LETTRES = [["contrat", "Mon contrat"], ["sinistre", "J'ai un sinistre"], ["vie", "Assurance vie, prêt et succession"], ["entreprise", "Mon entreprise"], ["agence", "Écrire à un client"], ["metier", "Entre professionnels"]] as const;
const GROUPES_FICHES = [["assure", "Pour l'assuré"], ["entreprise", "Pour l'entreprise"], ["agence", "Pour l'agence et le courtier"], ["compagnie", "Pour la compagnie"]] as const;
/** Lettres qui ne se terminent pas par la formule habituelle. */
const FORMULES: Record<string, [string, string]> = {
  "prevenir-voisin": ["Bonjour,", "Cordialement,"], relance: ["Madame, Monsieur,", "Cordialement,"], "accuse-reception": ["Madame, Monsieur,", "Cordialement,"], "expliquer-indemnite": ["Madame, Monsieur,", "Cordialement,"],
  "avis-reassureur": ["Madame, Monsieur,", "Cordialement,"], "mission-expert": ["Madame, Monsieur,", "Cordialement,"], "recu-notice": ["", "Signature de l'adhérent :"],
};

function lire<T>(texte: string, faire: (tete: string[], lignes: Map<string, string[]>) => T): T[] {
  return texte.trim().split(/\n(?=# )/).map((bloc) => {
    const [tete, ...reste] = bloc.trim().split("\n"), lignes = new Map<string, string[]>();
    for (const l of reste) {
      const m = l.match(/^([?!>=+-]) (.+)$/), k = m?.[1] ?? "";
      lignes.set(k, [...(lignes.get(k) ?? []), m?.[2] ?? l]);
    }
    return faire(tete!.slice(2).split(" | "), lignes);
  });
}
const lieux = (x: string): Lieu[] => x.split(", ").map((l) => { const [c, s] = l.split("#"); return { c: c!, s: s! }; });
const seul = (m: Map<string, string[]>, k: string, id: string) => { const x = m.get(k); if (x?.length !== 1) throw new Error(`Modèle mal écrit : ${id}, ligne « ${k} »`); return x[0]!; };

export const LETTRES: Lettre[] = lire(LETTRES_TEXTE, ([id, titre, groupe, ou, loi], m) => {
  const [ouverture, fin] = FORMULES[id!] ?? ["Madame, Monsieur,", ["contrat", "sinistre", "vie"].includes(groupe!) ? "Je vous prie d'agréer, Madame, Monsieur, mes salutations distinguées." : "Nous vous prions d'agréer, Madame, Monsieur, nos salutations distinguées."];
  return {
    id: id!, titre: titre!, groupe: groupe!, ou: lieux(ou!), loi: loi === "-" ? "" : loi!, quand: seul(m, "?", id!), envoi: seul(m, "!", id!), a: seul(m, ">", id!), objet: seul(m, "=", id!),
    corps: (m.get("") ?? []).flatMap((x) => (x === "[[ARTICLE-11]]" ? ARTICLE_11.split("\n") : [x])), pieces: m.get("+") ?? [], ouverture, fin,
  };
});
export const FICHES: Fiche[] = lire(FICHES_TEXTE, ([id, titre, groupe, ou], m) => ({ id: id!, titre: titre!, groupe: groupe!, ou: lieux(ou!), quand: seul(m, "?", id!), points: m.get("-") ?? [] }));

const grouper = <T extends Modele>(groupes: readonly (readonly [string, string])[], xs: T[]): Groupe<T>[] => groupes.map(([id, titre]) => ({ id, titre, modeles: xs.filter((x) => x.groupe === id) }));
export const THEMES_LETTRES = grouper(GROUPES_LETTRES, LETTRES);
export const THEMES_FICHES = grouper(GROUPES_FICHES, FICHES);
