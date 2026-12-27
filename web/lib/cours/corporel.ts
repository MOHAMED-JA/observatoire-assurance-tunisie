/** Partage de l'indemnité pour préjudice économique après un décès (code des assurances, articles 144 et 145). Parts du revenu annuel. */
export function partager(conjoint: boolean, enfants: number, ascendants: boolean) {
  const n = Math.max(0, Math.floor(enfants));
  const c = conjoint ? (n ? 0.4 : 0.5) : 0;
  const e = n === 0 ? 0 : conjoint ? [0.2, 0.3, 0.4][Math.min(n, 3) - 1]! : [0.5, 0.6, 0.7, 0.8][Math.min(n, 4) - 1]!;
  const a = ascendants ? 0.1 : 0;
  const cumul = c + e + a, k = cumul > 0.8 ? 0.8 / cumul : 1;
  return { conjoint: c * k, enfants: e * k, parEnfant: n ? (e * k) / n : 0, ascendants: a * k, cumul, reduction: k, verse: cumul * k };
}
/** Préjudice moral en années de SMIG (article 146). */
export const moral = (conjoint: boolean, enfants: number, parents: number) => ({ conjoint: conjoint ? 2.5 : 0, enfants: Math.min(6, enfants * 2), parents: parents * 2 });
