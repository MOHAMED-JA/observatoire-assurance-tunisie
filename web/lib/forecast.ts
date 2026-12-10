// Estimations (prévisions) sur séries annuelles : lissage exponentiel double de Holt (tendance linéaire).
// Ce ne sont pas des données publiées : chaque valeur est présentée comme « estimation de l'observatoire »,
// avec un intervalle. Calcul déterministe, dans le navigateur, sans service extérieur.

export interface YearPoint { annee: number; valeur: number }

export interface HoltFit {
  alpha: number;
  beta: number;
  level: number;
  trend: number;
  /** Écart-type des erreurs de prévision à un pas (dans l'échelle de calcul). */
  sigma: number;
  n: number;
  log: boolean;
}

export interface ForecastPoint { annee: number; valeur: number; bas: number; haut: number }

/** Plus longue suite d'années consécutives qui se termine à la dernière année connue. */
export function trailingRun(points: YearPoint[]): YearPoint[] {
  const s = [...points].filter((p) => Number.isFinite(p.valeur)).sort((a, b) => a.annee - b.annee);
  let i = s.length - 1;
  while (i > 0 && s[i - 1]!.annee === s[i]!.annee - 1) i--;
  return s.slice(Math.max(i, 0));
}

function run(y: number[], alpha: number, beta: number): { sse: number; level: number; trend: number; errors: number[] } {
  let level = y[0]!;
  let trend = y[1]! - y[0]!;
  const errors: number[] = [];
  for (let t = 1; t < y.length; t++) {
    const pred = level + trend;
    const e = y[t]! - pred;
    errors.push(e);
    const prev = level;
    level = alpha * y[t]! + (1 - alpha) * (level + trend);
    trend = beta * (level - prev) + (1 - beta) * trend;
  }
  // la première erreur vient de l'initialisation (tendance = première variation) : on l'écarte du critère
  const used = errors.slice(1);
  return { sse: used.reduce((a, e) => a + e * e, 0), level, trend, errors: used };
}

/** Ajuste α et β par grille (pas de 0,05) en minimisant les erreurs de prévision à un pas. Au moins 6 points. */
export function holtFit(values: number[], log = false): HoltFit | null {
  if (values.length < 6 || values.some((v) => !Number.isFinite(v) || (log && v <= 0))) return null;
  const y = log ? values.map(Math.log) : values;
  let best: (ReturnType<typeof run> & { alpha: number; beta: number }) | null = null;
  for (let a = 1; a <= 19; a++) {
    for (let b = 1; b <= 19; b++) {
      const alpha = a / 20, beta = b / 20;
      const r = run(y, alpha, beta);
      if (!best || r.sse < best.sse - 1e-12) best = { ...r, alpha, beta };
    }
  }
  if (!best) return null;
  const dof = Math.max(best.errors.length - 2, 1);
  return { alpha: best.alpha, beta: best.beta, level: best.level, trend: best.trend,
    sigma: Math.sqrt(best.sse / dof), n: values.length, log };
}

/** Prévisions à `h` ans, intervalle à `z` écarts-types (1,28 ≈ 80 %), variance de Holt à h pas. */
export function holtForecast(fit: HoltFit, lastYear: number, h = 3, z = 1.2816): ForecastPoint[] {
  const out: ForecastPoint[] = [];
  for (let k = 1; k <= h; k++) {
    let factor = 1;
    for (let j = 1; j < k; j++) factor += (fit.alpha * (1 + j * fit.beta)) ** 2;
    const m = fit.level + k * fit.trend;
    const half = z * fit.sigma * Math.sqrt(factor);
    const tr = (v: number) => (fit.log ? Math.exp(v) : v);
    out.push({ annee: lastYear + k, valeur: tr(m), bas: tr(m - half), haut: tr(m + half) });
  }
  return out;
}

/** Estimation sur la dernière suite d'années consécutives ; null si elle est trop courte. */
export function forecastYears(points: YearPoint[], h = 3, log = false): { fit: HoltFit; points: ForecastPoint[]; from: number } | null {
  const runPts = trailingRun(points);
  const fit = holtFit(runPts.map((p) => p.valeur), log);
  if (!fit) return null;
  return { fit, points: holtForecast(fit, runPts.at(-1)!.annee, h), from: runPts[0]!.annee };
}

/** Variations annuelles (en %) et années dont la variation s'écarte de plus de `limit` écarts-types de la moyenne. */
export function unusualGrowth(points: YearPoint[], limit = 2): { annee: number; variation: number; z: number; inhabituelle: boolean }[] {
  const s = [...points].sort((a, b) => a.annee - b.annee);
  const g: { annee: number; variation: number }[] = [];
  for (let i = 1; i < s.length; i++) {
    const cur = s[i]!, prev = s[i - 1]!;
    if (cur.annee === prev.annee + 1 && prev.valeur !== 0) {
      g.push({ annee: cur.annee, variation: (cur.valeur / prev.valeur - 1) * 100 });
    }
  }
  if (g.length < 5) return g.map((x) => ({ ...x, z: 0, inhabituelle: false }));
  const mean = g.reduce((a, x) => a + x.variation, 0) / g.length;
  const sd = Math.sqrt(g.reduce((a, x) => a + (x.variation - mean) ** 2, 0) / (g.length - 1));
  return g.map((x) => {
    const z = sd > 0 ? (x.variation - mean) / sd : 0;
    return { ...x, z, inhabituelle: Math.abs(z) > limit };
  });
}
