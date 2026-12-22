// Simulateur de fusion : ce que donneraient deux compagnies réunies, en ADDITIONNANT leurs chiffres publiés d'un même
// exercice. C'est un calcul, pas une prévision : aucune synergie, aucune perte de clients, aucune opération entre les
// deux sociétés (réassurance, participations) n'est retraitée. Un poste absent chez l'une donne « non disponible ».
//  - parts, rang et concentration : primes émises par société du rapport annuel de la FTUSA (même base que le HHI publié) ;
//  - ratios : postes des états financiers (CMF), sommés poste par poste puis passés dans la même formule que le Benchmark.
import { evaluate, type AnneeEntite, type Benchmark, type Entite, type Indicateur } from "./benchmark";
import { toNumber } from "./format";
import type { SectorShareYear } from "./types";

export interface ShareLine { id: number | null; nom: string; primes: number; part: number; rang: number }
export interface FusionMarket {
  annee: number; url: string; page: number | null;
  a: ShareLine; b: ShareLine; ensemble: ShareLine;
  n: number;
  hhi: { avant: number; apres: number; delta: number };
  top3: { avant: number; apres: number };
  /** classement après l'opération (l'ensemble réuni compte pour une seule compagnie) */
  classement: ShareLine[];
}

const rankLines = (xs: Omit<ShareLine, "rang" | "part">[], total: number): ShareLine[] =>
  [...xs].sort((x, y) => y.primes - x.primes).map((x, i) => ({ ...x, part: (x.primes / total) * 100, rang: i + 1 }));
const hhi = (xs: ShareLine[]) => xs.reduce((s, x) => s + x.part * x.part, 0);
const top3 = (xs: ShareLine[]) => xs.slice(0, 3).reduce((s, x) => s + x.part, 0);

/** Part, rang et concentration avant et après ; null si l'une des deux ne figure pas dans le tableau FTUSA de l'année. */
export function fusionMarket(y: SectorShareYear | undefined, a: number, b: number, names: Record<number, string>): FusionMarket | null {
  if (!y || a === b) return null;
  const lines = y.societes.flatMap((s) => {
    const primes = toNumber(s.primes_dt);
    return primes === null ? [] : [{ id: s.company_id, nom: (s.company_id !== null ? names[s.company_id] : undefined) ?? s.libelle, primes: primes / 1e6 }];
  });
  const total = (toNumber(y.total_dt) ?? 0) / 1e6;
  if (!(total > 0)) return null;
  const before = rankLines(lines, total);
  const la = before.find((x) => x.id === a), lb = before.find((x) => x.id === b);
  if (!la || !lb) return null;
  const nom = `${la.nom} + ${lb.nom}`;
  const after = rankLines([...lines.filter((x) => x.id !== a && x.id !== b), { id: null, nom, primes: la.primes + lb.primes }], total);
  const avant = hhi(before), apres = hhi(after);
  return {
    annee: y.annee, url: y.url, page: y.page, a: la, b: lb, ensemble: after.find((x) => x.nom === nom)!, n: after.length,
    hhi: { avant, apres, delta: apres - avant }, top3: { avant: top3(before), apres: top3(after) }, classement: after,
  };
}

/** Postes additionnés : seulement ceux que les deux publient. */
export function sumPosts(a: AnneeEntite | undefined, b: AnneeEntite | undefined): Record<string, number> {
  const out: Record<string, number> = {};
  if (!a || !b) return out;
  for (const [k, v] of Object.entries(a.v)) if (b.v[k] !== undefined) out[k] = v + b.v[k]!;
  return out;
}

export const FUSION_RATIOS = ["croissance", "sp_brut.global", "sp_net.global", "combine.nv", "rt_pa.global", "ror", "roe", "rendement_plac", "plac_pt", "solvabilite", "primes_par_salarie"] as const;
export const FUSION_BRANCHES = ["auto", "sante", "incendie", "transport", "rds", "vie"] as const;

export interface FusionRow { ind: Indicateur; a: number | null; b: number | null; ensemble: number | null }

/** Un indicateur pour A, pour B et pour l'ensemble (formule du Benchmark appliquée aux postes additionnés). */
export function fusionRows(bm: Benchmark, a: Entite, b: Entite, year: number, codes: readonly string[]): FusionRow[] {
  const y = String(year);
  const v = { ...sumPosts(a.annees[y], b.annees[y]), ...Object.fromEntries(Object.entries(bm.marche[y] ?? {})) };
  return codes.flatMap((c) => {
    const ind = bm.indicateurs.find((i) => i.code === c);
    if (!ind) return [];
    const r = (e: Entite) => e.annees[y]?.ratios[c] ?? null;
    return [{ ind, a: r(a), b: r(b), ensemble: evaluate(ind, v) }];
  });
}

/** Grands postes additionnés, en millions de dinars (null si l'une ne le publie pas). */
export function fusionAmounts(a: Entite, b: Entite, year: number, codes: readonly string[]): { code: string; a: number | null; b: number | null; ensemble: number | null }[] {
  const va = a.annees[String(year)]?.v ?? {}, vb = b.annees[String(year)]?.v ?? {};
  const k = (c: string) => (c === "EFF" ? 1 : 1e6);
  return codes.map((code) => {
    const x = va[code] ?? null, z = vb[code] ?? null;
    return { code, a: x === null ? null : x / k(code), b: z === null ? null : z / k(code), ensemble: x === null || z === null ? null : (x + z) / k(code) };
  });
}

/** Niveau de concentration : mêmes seuils que le reste du site (1 500 et 2 500). */
export const hhiLevel = (h: number): "low" | "mid" | "high" => (h < 1500 ? "low" : h < 2500 ? "mid" : "high");
