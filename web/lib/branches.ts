// Chiffre d'affaires par branche (annexe FTUSA) : montants publiés, parts et évolutions calculées par l'observatoire.
import { toNumber } from "./format";
import type { BranchYear } from "./types";

export const BRANCHES = ["auto", "sante", "vie", "risques_divers", "incendie", "transport", "credit", "agricole",
  "accidents_travail"] as const;
export type Branch = (typeof BRANCHES)[number];

/** Graphique : sept groupes au plus (palette catégorielle fixe) ; les trois petites branches sont réunies. */
export const CHART_GROUPS: { key: Branch | "autres"; members: Branch[]; slot: number }[] = [
  { key: "auto", members: ["auto"], slot: 0 },
  { key: "sante", members: ["sante"], slot: 1 },
  { key: "vie", members: ["vie"], slot: 2 },
  { key: "risques_divers", members: ["risques_divers"], slot: 3 },
  { key: "incendie", members: ["incendie"], slot: 4 },
  { key: "transport", members: ["transport"], slot: 5 },
  { key: "autres", members: ["credit", "agricole", "accidents_travail"], slot: 6 },
];

export const SECTOR = "_secteur";

export interface BranchValues { values: Record<Branch, number | null>; total: number | null; deduite: boolean }

/** Montants d'une société (ou du secteur) pour un exercice ; null si la société n'est pas dans le tableau. */
export function valuesFor(year: BranchYear, cle: string): BranchValues | null {
  const src = cle === SECTOR ? { valeurs: year.total, deduite: false } : year.societes.find((s) => s.cle === cle);
  if (!src) return null;
  const values = Object.fromEntries(BRANCHES.map((b) => [b, toNumber(src.valeurs[b] ?? null)])) as Record<Branch, number | null>;
  return { values, total: toNumber(src.valeurs.total_directes ?? null), deduite: src.deduite };
}

export function sharePct(v: number | null, total: number | null): number | null {
  if (v === null || total === null || total === 0) return null;
  return (v / total) * 100;
}

/** Variation en % ; null si l'une des valeurs manque ou si la base est nulle ou négative. */
export function growthPct(cur: number | null, prev: number | null): number | null {
  if (cur === null || prev === null || prev <= 0) return null;
  return ((cur - prev) / prev) * 100;
}

/** Taux de croissance annuel moyen entre deux exercices (éventuellement non consécutifs). */
export function cagrPct(first: number | null, last: number | null, years: number): number | null {
  if (first === null || last === null || first <= 0 || last <= 0 || years <= 0) return null;
  return (Math.pow(last / first, 1 / years) - 1) * 100;
}

export function groupValue(v: BranchValues, members: Branch[]): number | null {
  const xs = members.map((m) => v.values[m]).filter((x): x is number => x !== null);
  return xs.length ? xs.reduce((a, b) => a + b, 0) : null;
}

export interface BranchRow {
  branch: Branch;
  value: number | null;
  share: number | null;
  growth: number | null;
  market: number | null;
}

/** Lignes du tableau d'un exercice : montant, part dans le total, évolution depuis l'exercice publié précédent et,
 * pour une société, sa part de marché dans la branche. */
export function branchRows(years: BranchYear[], cle: string, annee: number): { rows: BranchRow[]; prevYear: number | null; total: number | null; totalGrowth: number | null } {
  const i = years.findIndex((y) => y.annee === annee);
  const year = years[i];
  const cur = year ? valuesFor(year, cle) : null;
  if (!year || !cur) return { rows: [], prevYear: null, total: null, totalGrowth: null };
  let prev: BranchValues | null = null;
  let prevYear: number | null = null;
  for (let j = i - 1; j >= 0 && !prev; j--) {
    const y = years[j]!;
    prev = valuesFor(y, cle);
    if (prev) prevYear = y.annee;
  }
  const sector = valuesFor(year, SECTOR);
  const rows = BRANCHES.filter((b) => cur.values[b] !== null || (sector?.values[b] ?? null) !== null).map((b) => ({
    branch: b,
    value: cur.values[b],
    share: sharePct(cur.values[b], cur.total),
    growth: growthPct(cur.values[b], prev?.values[b] ?? null),
    market: cle === SECTOR ? null : sharePct(cur.values[b], sector?.values[b] ?? null),
  }));
  return { rows, prevYear, total: cur.total, totalGrowth: growthPct(cur.total, prev?.total ?? null) };
}

/** Sociétés présentes dans au moins un exercice, par chiffre d'affaires du dernier exercice où elles figurent. */
export function branchCompanies(years: BranchYear[]): { cle: string; libelle: string; company_id: number | null }[] {
  const seen = new Map<string, { cle: string; libelle: string; company_id: number | null; last: number }>();
  for (const y of years) for (const s of y.societes) {
    seen.set(s.cle, { cle: s.cle, libelle: s.libelle, company_id: s.company_id ?? seen.get(s.cle)?.company_id ?? null,
      last: toNumber(s.valeurs.total_directes ?? null) ?? 0 });
  }
  return [...seen.values()];
}
