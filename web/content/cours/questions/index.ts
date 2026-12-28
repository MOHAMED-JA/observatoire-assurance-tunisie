/** Questions-réponses du Grand Livre : une réponse courte, puis la section qui l'explique. */
import { CONTRAT, NOTIONS, VOITURE } from "./a";
import { FAMILLE, PERSONNES, SINISTRE } from "./b";
import { COMPTES, ENTREPRISE, TECHNIQUE, VENDRE } from "./c";
import { DIRIGER, MONDE, TAKAFUL } from "./d";

export interface Question { q: string; r: string; /** chapitre et section */ c: string; s: string }
export interface Theme { id: string; titre: string; questions: Question[] }

const lire = (x: string): Question[] => x.trim().split("\n").map((l) => {
  const [q, r, ou, ...reste] = l.split(" | "), [c, s] = (ou ?? "").split("#");
  if (!q || !r || !c || !s || reste.length) throw new Error(`Question mal écrite : ${l}`);
  return { q, r, c, s };
});

export const THEMES: Theme[] = ([
  ["notions", "Les premières notions", NOTIONS], ["contrat", "Mon contrat et mon prix", CONTRAT], ["voiture", "Ma voiture", VOITURE],
  ["famille", "Ma maison, mes voyages, ma famille", FAMILLE], ["personnes", "Santé, travail, vie et retraite", PERSONNES], ["sinistre", "J'ai un sinistre", SINISTRE],
  ["entreprise", "Mon entreprise", ENTREPRISE], ["vendre", "Vendre et conseiller", VENDRE], ["technique", "Prix, provisions et réassurance", TECHNIQUE],
  ["comptes", "Comptes, placements et impôt", COMPTES], ["diriger", "Diriger, contrôler, protéger", DIRIGER], ["takaful", "Le takaful", TAKAFUL], ["monde", "Le marché, le monde et demain", MONDE],
] as const).map(([id, titre, x]) => ({ id, titre, questions: lire(x) }));
export const NB_QUESTIONS = THEMES.reduce((n, t) => n + t.questions.length, 0);
