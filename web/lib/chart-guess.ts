/** « Dessinez la suite » : quelles périodes cacher, et écart entre le tracé du visiteur et les valeurs publiées. */
export interface GuessSeries { name: string; x: string[]; values: number[]; hidden: number }

/** Séries annuelles ou trimestrielles d'au moins cinq valeurs publiées ; environ 40 % sont cachées, de deux à cinq périodes. */
export function guessSeries(kind: string, categories: string[] | undefined, series: { name: string; data: unknown[]; estimate?: boolean }[]): GuessSeries[] {
  if (kind === "hbar" || !categories) return [];
  return series.filter((s) => !s.estimate).flatMap((s) => {
    const pts = categories.flatMap((x, i) => (typeof s.data[i] === "number" ? [{ x, v: s.data[i] as number }] : []));
    if (pts.length < 5) return [];
    return [{ name: s.name, x: pts.map((p) => p.x), values: pts.map((p) => p.v), hidden: Math.max(2, Math.min(5, Math.floor(pts.length * 0.4))) }];
  });
}

/** Cadre vertical qui ne trahit pas la suite : calculé sur les seules valeurs montrées, large des deux côtés. */
export function guessRange(shown: number[]): [number, number] {
  const lo = Math.min(...shown), hi = Math.max(...shown);
  const span = Math.max(hi - lo, Math.abs(hi) * 0.25, 1e-9);
  const a = lo - span, b = hi + span * 1.5;
  return [lo >= 0 ? Math.max(0, a) : a, b];
}

/** Écart absolu moyen ; en pourcentage des valeurs publiées, sauf pour les taux (points) ou si une valeur est nulle. */
export function guessGap(guess: number[], real: number[], percentUnit: boolean): { gap: number; relative: boolean } {
  const relative = !percentUnit && real.every((v) => v !== 0);
  const sum = real.reduce((n, v, i) => n + Math.abs(guess[i]! - v) / (relative ? Math.abs(v) : 1), 0);
  return { gap: (sum / real.length) * (relative ? 100 : 1), relative };
}
