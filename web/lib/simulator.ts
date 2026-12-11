// Simulateur de scénarios : projection pédagogique d'un exercice à partir des comptes agrégés publiés.
// Règles simples et publiées ; aucune valeur de prévision (voir la page « Simulateur de scénarios »).
export interface SimBase {
  annee: number; societes: number;
  /** montants en dinars : primes acquises, charge de sinistres, frais de gestion, produits des placements */
  pa: number; cs: number; fg: number; rplac: number;
  /** rendement agrégé des placements (fraction) */
  rendement: number;
}
export interface SimHyp {
  /** toutes les valeurs en points de pourcentage (5 = +5 %) */
  croissance: number; inflation: number; choc: number; tmm: number; repercussion: number; frais: number;
}
export interface SimResult { pa: number; cs: number; fg: number; rplac: number; rendement: number; sp: number; combine: number; res: number }

export function measures(b: Pick<SimBase, "pa" | "cs" | "fg" | "rplac" | "rendement">): SimResult {
  return { pa: b.pa, cs: b.cs, fg: b.fg, rplac: b.rplac, rendement: b.rendement, sp: b.cs / b.pa, combine: (b.cs + b.fg) / b.pa, res: b.pa - b.cs - b.fg + b.rplac };
}

export function simulate(b: SimBase, h: SimHyp): SimResult {
  const g = h.croissance / 100;
  const pa = b.pa * (1 + g);
  const cs = b.cs * (1 + g) * (1 + h.inflation / 100) * (1 + h.choc / 100);
  const fg = b.fg * (1 + h.frais / 100);
  const rendement = Math.max(0, b.rendement + (h.tmm / 100) * (h.repercussion / 100));
  const placements = b.rendement > 0 ? b.rplac / b.rendement : 0;
  const rplac = placements * (1 + g) * rendement;
  return measures({ pa, cs, fg, rplac, rendement });
}

/** Moyenne des dernières croissances annuelles (en %) d'une série annuelle triée ; null si moins de 2 points. */
export function meanGrowth(series: { annee: number; v: number }[], n = 3): number | null {
  const s = [...series].sort((a, b) => a.annee - b.annee);
  const g: number[] = [];
  for (let i = 1; i < s.length; i++) if (s[i]!.annee === s[i - 1]!.annee + 1 && s[i - 1]!.v > 0) g.push((s[i]!.v / s[i - 1]!.v - 1) * 100);
  const last = g.slice(-n);
  return last.length ? last.reduce((x, y) => x + y, 0) / last.length : null;
}
