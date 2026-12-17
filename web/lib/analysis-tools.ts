// Outils d'analyse du cours (ANAF, contrôle de gestion) : statistiques du secteur, droite de tendance,
// décomposition DuPont du ROE, écarts volume / taux d'un exercice à l'autre. Fonctions pures, sans donnée inventée :
// une valeur manquante reste null.
import { direction } from "./ratio-guide";
import { toNumber } from "./format";
import type { Activity, AnalysisExercise } from "./types";

export interface Summary { n: number; moyenne: number; mediane: number; min: number; max: number }

/** Moyenne simple, médiane, minimum et maximum (null sans valeur). */
export function summarize(values: (number | null | undefined)[]): Summary | null {
  const v = values.filter((x): x is number => typeof x === "number" && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const mid = Math.floor(v.length / 2);
  return {
    n: v.length,
    moyenne: v.reduce((s, x) => s + x, 0) / v.length,
    mediane: v.length % 2 ? v[mid]! : (v[mid - 1]! + v[mid]!) / 2,
    min: v[0]!, max: v.at(-1)!,
  };
}

export interface Regression { pente: number; ordonnee: number; r2: number; n: number }

/** Droite des moindres carrés y = pente·x + ordonnée et coefficient de détermination R² (au moins 3 points). */
export function regression(points: { x: number; y: number }[]): Regression | null {
  const n = points.length;
  if (n < 3) return null;
  const mx = points.reduce((s, p) => s + p.x, 0) / n;
  const my = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (const p of points) {
    sxx += (p.x - mx) ** 2;
    sxy += (p.x - mx) * (p.y - my);
    syy += (p.y - my) ** 2;
  }
  if (sxx === 0) return null;
  const pente = sxy / sxx;
  return { pente, ordonnee: my - pente * mx, r2: syy === 0 ? 1 : (sxy * sxy) / (sxx * syy), n };
}

/** Sens favorable d'un ratio : déduit de l'objectif du cours, sinon du sens économique indiqué par le cours. */
const SENS: Record<string, "up" | "down"> = {
  trt: "up", trp: "up", croissance: "up", taux_marge: "up", taux_primes: "up", marge: "up", productivite: "up",
  creances_pe: "down", immo_fp: "down",
};
export function sens(code: string, cible: string | null | undefined): "up" | "down" | null {
  return direction(cible ?? null) ?? SENS[code] ?? null;
}

/** Écart favorable ? (true / false, null si le sens n'est pas défini ou l'écart nul) */
export function favorable(code: string, cible: string | null | undefined, ecart: number | null): boolean | null {
  const s = sens(code, cible);
  if (s === null || ecart === null || ecart === 0) return null;
  return s === "up" ? ecart > 0 : ecart < 0;
}

const r = (ex: AnalysisExercise | undefined, code: string) => toNumber(ex?.ratios[code]);
const p = (ex: AnalysisExercise | undefined, code: string) => toNumber(ex?.postes[code]?.valeur);

/** Variation du ROE entre deux exercices, répartie exactement entre taux de profit et rotation des capitaux propres
 * (ROE = RN/PA × PA/CP) : effet profit = ΔTP × rotation N-1, effet rotation = TP N × Δrotation. */
export function roeAttribution(prev: AnalysisExercise | undefined, cur: AnalysisExercise | undefined) {
  const tp0 = r(prev, "taux_profit"), tp1 = r(cur, "taux_profit");
  const rc0 = r(prev, "rotation_cp"), rc1 = r(cur, "rotation_cp");
  if ([tp0, tp1, rc0, rc1].some((x) => x === null)) return null;
  const effetProfit = (tp1! - tp0!) * rc0!;
  const effetRotation = tp1! * (rc1! - rc0!);
  return { ecart: effetProfit + effetRotation, effetProfit, effetRotation };
}

export type EcartKind = "produit" | "cout";
export interface EcartLine {
  code: string; kind: EcartKind;
  n1: number | null; n: number | null; ecart: number | null;
  /** effet de l'activité (assiette) et effet du taux ; leur somme égale l'écart */
  volume: number | null; taux: number | null;
  /** lecture : sens de l'effet taux quand il existe, sinon de l'écart total */
  favorable: boolean | null;
}

// poste → [assiette, ratio taux] : CS = PA × S/P, FG = PA × F/P, RPLAC = PLAC × rendement
const DECOMP: Record<string, [string, string]> = { CS: ["PA", "sp"], FG: ["PA", "frais"], RPLAC: ["PLAC", "rendement_plac"] };
export const ECART_LINES: { code: string; kind: EcartKind }[] = [
  { code: "CA", kind: "produit" }, { code: "PA", kind: "produit" }, { code: "CS", kind: "cout" },
  { code: "FG", kind: "cout" }, { code: "RT", kind: "produit" }, { code: "RPLAC", kind: "produit" },
  { code: "RN", kind: "produit" },
];

/** Écarts N / N-1 (E = N − N-1) avec, pour les sinistres, les frais et les placements, la part due au volume
 * (variation de l'assiette au taux de N-1) et la part due au taux (variation du taux sur l'assiette de N). */
export function ecarts(prev: AnalysisExercise | undefined, cur: AnalysisExercise | undefined): EcartLine[] {
  return ECART_LINES.map(({ code, kind }) => {
    const n1 = p(prev, code), n = p(cur, code);
    const ecart = n1 !== null && n !== null ? n - n1 : null;
    let volume: number | null = null, taux: number | null = null;
    const dec = DECOMP[code];
    if (dec && ecart !== null) {
      const b0 = p(prev, dec[0]), b1 = p(cur, dec[0]);
      if (b0 && b1) {
        const t0 = n1! / b0, t1 = n! / b1;
        volume = (b1 - b0) * t0;
        taux = b1 * (t1 - t0);
      }
    }
    const ref = taux ?? ecart;
    const fav = ref === null || ref === 0 ? null : kind === "produit" ? ref > 0 : ref < 0;
    return { code, kind, n1, n, ecart, volume, taux, favorable: fav };
  });
}

/** Exercice par défaut des vues du marché : le plus récent qui réunit au moins 60 % du maximum de sociétés lues
 * (évite d'ouvrir sur une année où seules deux ou trois sociétés ont déjà publié). */
export function defaultYear(counts: { annee: number; n: number }[]): number | undefined {
  const max = Math.max(0, ...counts.map((c) => c.n));
  return [...counts].sort((a, b) => b.annee - a.annee).find((c) => c.n > 0 && c.n >= 0.6 * max)?.annee;
}

/** Taux de cession annuel (primes cédées / primes émises) des sociétés qui publient leurs indicateurs d'activité
 * trimestriels au CMF (sociétés cotées), avec le document et la page d'origine ; agrégat des sociétés disponibles. */
export function cessionRates(activity: Activity) {
  const societes: Record<number, Record<number, { taux: number; url: string; page: number | null }>> = {};
  const sums: Record<number, { ced: number; em: number; n: number }> = {};
  for (const [id, s] of Object.entries(activity.societes)) {
    const em = new Map((s.indicateurs["primes_emises.total"] ?? []).filter((p) => /^\d{4}$/.test(p[0])).map((p) => [p[0], p]));
    for (const ced of s.indicateurs["primes_cedees.total"] ?? []) {
      if (!/^\d{4}$/.test(ced[0])) continue;
      const e = em.get(ced[0]);
      const ve = toNumber(e?.[1]), vc = toNumber(ced[1]);
      if (ve === null || vc === null || ve <= 0 || vc < 0) continue;
      const year = Number(ced[0]);
      const doc = activity.documents[ced[2]];
      (societes[Number(id)] ??= {})[year] = { taux: vc / ve, url: doc?.url ?? "", page: ced[3] ?? null };
      const t = (sums[year] ??= { ced: 0, em: 0, n: 0 });
      t.ced += vc; t.em += ve; t.n += 1;
    }
  }
  const secteur: Record<number, { taux: number; n: number }> = {};
  for (const [y, t] of Object.entries(sums)) if (t.n >= 3) secteur[Number(y)] = { taux: t.ced / t.em, n: t.n };
  return { societes, secteur };
}
