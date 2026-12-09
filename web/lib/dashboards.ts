// Calculs des tableaux de bord : trimestres seuls, 12 mois glissants, signaux inhabituels, notation pondérée.
// Fonctions pures, testées (tests/unit/dashboards.test.ts). Aucune valeur n'est inventée : un calcul qui manque
// d'une donnée rend null.
import type { ActivityPoint } from "./types";

export interface QuarterValue { periode: string; annee: number; trimestre: number; valeur: number; doc: number; page: number | null }
export interface RollingRow extends QuarterValue { glissant: number | null; variation: number | null }

const Q_RE = /^(\d{4})-T([1-4])$/;
const qIndex = (a: number, t: number) => a * 4 + (t - 1);

/** Trimestres seuls (« AAAA-Tn ») d'une série, du plus ancien au plus récent. */
export function quarterValues(points: ActivityPoint[] | undefined): QuarterValue[] {
  const out: QuarterValue[] = [];
  for (const p of points ?? []) {
    const m = Q_RE.exec(p[0]);
    const v = Number(p[1]);
    if (!m || !Number.isFinite(v)) continue;
    out.push({ periode: p[0], annee: Number(m[1]), trimestre: Number(m[2]), valeur: v, doc: p[2], page: p[3] ?? null });
  }
  return out.sort((a, b) => qIndex(a.annee, a.trimestre) - qIndex(b.annee, b.trimestre));
}

/** Somme des quatre derniers trimestres seuls consécutifs, et sa variation sur un an. */
export function rolling12(quarters: QuarterValue[]): RollingRow[] {
  const at = new Map(quarters.map((q) => [qIndex(q.annee, q.trimestre), q.valeur]));
  const sum = (i: number): number | null => {
    let s = 0;
    for (let k = 0; k < 4; k++) { const v = at.get(i - k); if (v === undefined) return null; s += v; }
    return s;
  };
  return quarters.map((q) => {
    const i = qIndex(q.annee, q.trimestre);
    const g = sum(i), prev = sum(i - 4);
    return { ...q, glissant: g, variation: g !== null && prev !== null && prev !== 0 ? ((g - prev) / Math.abs(prev)) * 100 : null };
  });
}

export interface Signal {
  periode: string; valeur: number; attendu: number; motif: "z" | "yoy" | "negatif"; z: number | null; pct: number | null;
  doc: number; page: number | null;
}

/** Signaux inhabituels sur les trimestres seuls récents d'une série :
 *  - écart d'au moins `zMin` écarts-types à la moyenne des 8 trimestres précédents (au moins 6 connus) ;
 *  - sinon, variation d'au moins `yoyMin` % par rapport au même trimestre de l'année précédente ;
 *  - valeur négative (un cumul publié en baisse). Seuls les montants d'au moins `minAbs` sont retenus. */
export function detectSignals(quarters: QuarterValue[], { recent = 8, zMin = 3, yoyMin = 60, minAbs = 1000 } = {}): Signal[] {
  const out: Signal[] = [];
  const at = new Map(quarters.map((q) => [qIndex(q.annee, q.trimestre), q.valeur]));
  const last = quarters.at(-1);
  if (!last) return out;
  const from = qIndex(last.annee, last.trimestre) - recent + 1;
  for (const q of quarters) {
    const i = qIndex(q.annee, q.trimestre);
    if (i < from) continue;
    if (q.valeur < 0) { out.push({ periode: q.periode, valeur: q.valeur, attendu: 0, motif: "negatif", z: null, pct: null, doc: q.doc, page: q.page }); continue; }
    const hist: number[] = [];
    for (let k = 1; k <= 8; k++) { const v = at.get(i - k); if (v !== undefined) hist.push(v); }
    const mean = hist.reduce((s, v) => s + v, 0) / (hist.length || 1);
    const sd = Math.sqrt(hist.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, hist.length - 1));
    const z = hist.length >= 6 && sd > 0 ? (q.valeur - mean) / sd : null;
    const prev = at.get(i - 4);
    const pct = prev !== undefined && prev > 0 ? ((q.valeur - prev) / prev) * 100 : null;
    if (Math.max(Math.abs(q.valeur), Math.abs(mean)) < minAbs) continue;
    if (z !== null && Math.abs(z) >= zMin) out.push({ periode: q.periode, valeur: q.valeur, attendu: mean, motif: "z", z, pct, doc: q.doc, page: q.page });
    else if (pct !== null && Math.abs(pct) >= yoyMin) out.push({ periode: q.periode, valeur: q.valeur, attendu: prev!, motif: "yoy", z, pct, doc: q.doc, page: q.page });
  }
  return out;
}

export interface Criterion { code: string; higherIsBetter: boolean }
export interface ScoreRow { id: number; score: number; parts: Record<string, number | null>; used: number }

/** Note de 0 à 100 de chaque critère : rang centile parmi les sociétés de l'année (ex æquo au rang moyen).
 *  Note globale : moyenne des notes pondérée par les poids, sur les critères disponibles pour la société
 *  (au moins `minCriteria`). */
export function scoreCompanies(values: Map<number, Record<string, number | null>>, criteria: Criterion[],
  weights: Record<string, number>, minCriteria = 3): ScoreRow[] {
  const parts = new Map<number, Record<string, number | null>>();
  for (const id of values.keys()) parts.set(id, {});
  for (const c of criteria) {
    const list = [...values.entries()].filter(([, r]) => r[c.code] != null && Number.isFinite(r[c.code]!))
      .map(([id, r]) => ({ id, v: r[c.code]! }));
    const n = list.length;
    for (const [id] of values) parts.get(id)![c.code] = null;
    if (n === 0) continue;
    for (const it of list) {
      const below = list.filter((o) => (c.higherIsBetter ? o.v < it.v : o.v > it.v)).length;
      const equal = list.filter((o) => o.v === it.v).length - 1;
      parts.get(it.id)![c.code] = n === 1 ? 50 : ((below + equal / 2) / (n - 1)) * 100;
    }
  }
  const rows: ScoreRow[] = [];
  for (const [id, p] of parts) {
    let w = 0, s = 0, used = 0;
    for (const c of criteria) {
      const v = p[c.code];
      const wt = weights[c.code] ?? 0;
      if (v == null || wt <= 0) continue;
      w += wt; s += v * wt; used++;
    }
    if (used >= Math.min(minCriteria, criteria.filter((c) => (weights[c.code] ?? 0) > 0).length) && w > 0) {
      rows.push({ id, score: s / w, parts: p, used });
    }
  }
  return rows.sort((a, b) => b.score - a.score);
}
