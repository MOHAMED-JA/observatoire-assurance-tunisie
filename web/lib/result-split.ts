// Résultats par catégorie (vie, non-vie) : ce que les états financiers publient (NCT 26), sans rien calculer de plus.
// Les états de résultat technique séparent la vie et la non-vie ; le résultat non technique et l'impôt sur les sociétés
// ne sont publiés que pour l'ensemble de la société : il n'existe pas de résultat net après impôt par catégorie.
import type { AnalysisExercise } from "./types";

export const SPLIT_CODES = ["RTNV", "RTV", "RT", "RNT", "RN"] as const;
export type SplitCode = (typeof SPLIT_CODES)[number];

/** valeur publiée, catégorie non exercée (« none ») ou non disponible (null) */
export type SplitCell = { valeur: string; page: number | null } | "none" | null;

export function splitCells(ex: AnalysisExercise): Record<SplitCode, SplitCell> {
  const p = ex.postes;
  const nv = p.RTNV ?? null, v = p.RTV ?? null;
  // RTNV et RTV ne sont publiés que si leur somme égale le résultat technique : si l'un est publié sans l'autre,
  // l'autre catégorie n'est pas exercée par la société
  return {
    RTNV: nv ?? (v ? "none" : null),
    RTV: v ?? (nv ? "none" : null),
    RT: p.RT ?? null,
    RNT: p.RNT ?? null,
    RN: p.RN ?? null,
  };
}

/** Au moins un des deux résultats techniques (vie ou non-vie) publié pour cet exercice. */
export const hasSplit = (ex: AnalysisExercise) => !!(ex.postes.RTNV || ex.postes.RTV);
