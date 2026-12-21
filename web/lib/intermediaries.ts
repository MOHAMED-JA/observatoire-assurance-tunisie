// Intermédiaires en assurance et experts (rapport annuel du CGA, agents.json → intermediaires).
export interface IntermediariesYear {
  annee: number; url: string; total: number | null; agents: number | null; courtiers: number | null;
  producteurs_vie: number | null; experts: number | null; commissaires_avaries: number | null;
  pages: Partial<Record<"total" | "agents" | "courtiers" | "producteurs_vie" | "experts" | "commissaires_avaries", number>>;
  problemes: string[];
}
export interface Intermediaries { source_id: string; methode: string; annees: IntermediariesYear[] }

/** Lien vers la page du PDF (#page=) ; un lien Google Drive est laissé tel quel. */
export function pageUrl(url: string, page: number | undefined): string {
  return page && /\.pdf($|\?)/i.test(url) ? `${url}#page=${page}` : url;
}

/** Exercices manquants entre le premier et le dernier lus (rapport absent ou illisible). */
export function missingYears(rows: { annee: number }[]): number[] {
  if (!rows.length) return [];
  const have = new Set(rows.map((r) => r.annee));
  const out: number[] = [];
  for (let y = rows[0]!.annee; y <= rows.at(-1)!.annee; y++) if (!have.has(y)) out.push(y);
  return out;
}

/** Part des agents dans le total des intermédiaires (calculée), null si l'un manque. */
export function agentsShare(r: IntermediariesYear): number | null {
  return r.agents !== null && r.total ? (r.agents / r.total) * 100 : null;
}
