import { memoire } from "./memoire";

/** Une question courte ; `c`, `s`, `n` : chapitre, section et numéro du chapitre qui l'expliquent. */
export interface QuestionJour { q: string; choix: string[]; bonne: number; pourquoi: string; c: string; s: string; n: number }
/** Jours répondus (les quinze derniers) : numéro du jour → [choix, juste]. `serie` : jours de suite, `dernier` : dernier jour répondu. */
export interface SuiviJour { dernier: number; serie: number; record: number; jours: Readonly<Record<number, readonly [number, boolean]>> }
export const RIEN: SuiviJour = { dernier: -1, serie: 0, record: 0, jours: {} };

/** La même question pour tout le monde le même jour ; aucune ne revient avant que toutes soient passées. */
export const questionDe = (qs: QuestionJour[], jour: number): QuestionJour => qs[((jour % qs.length) + qs.length) % qs.length]!;
export function repondreJour(s: SuiviJour, jour: number, choix: number, juste: boolean): SuiviJour {
  if (s.jours[jour]) return s;
  const serie = s.dernier === jour - 1 ? s.serie + 1 : 1;
  const jours = Object.fromEntries([...Object.entries(s.jours).filter(([j]) => Number(j) > jour - 15), [jour, [choix, juste]]]);
  return { dernier: jour, serie, record: Math.max(s.record, serie), jours };
}
/** La série tient jusqu'à la fin du lendemain. */
export const serieActuelle = (s: SuiviJour, jour: number): number => (s.dernier >= jour - 1 && s.dernier <= jour ? s.serie : 0);

const entier = (x: unknown): x is number => Number.isInteger(x);
export const MON_JOUR = memoire<SuiviJour>("oat-cours-jour", RIEN, (lu) => {
  const x = (lu ?? {}) as Partial<SuiviJour>;
  if (!entier(x.dernier) || !entier(x.serie) || !entier(x.record) || x.serie < 0) return RIEN;
  const jours = Object.fromEntries(Object.entries(x.jours ?? {}).filter(([j, v]) => /^\d+$/.test(j) && Array.isArray(v) && entier(v[0]) && typeof v[1] === "boolean"));
  return { dernier: x.dernier, serie: x.serie, record: Math.max(x.record, x.serie), jours };
});
