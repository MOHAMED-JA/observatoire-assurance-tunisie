// Chiffres du dernier exercice publié, calculés une fois pour le mode présentation et le récit « Le secteur en N ».
// Tout vient des fichiers publics (rapports annuels de la FTUSA, états financiers du CMF) ; une valeur absente
// reste null et s'affiche « non disponible ». Aucune estimation n'est faite ici.
import { BRANCHES } from "./branches";
import { toNumber } from "./format";
import type { HealthYear } from "./health";
import type { Company, Sector } from "./types";

export interface StoryPoint { annee: number; valeur: number | null }
export interface StoryBranch { key: string; mdt: number; part: number; croissance: number | null }
export interface StoryCompany { nom: string; part: number; mdt: number }

export interface StoryFacts {
  annee: number;
  /** primes émises du secteur (MDT) et évolution sur un an */
  primes: number | null;
  anneePrec: number | null;
  croissance: number | null;
  /** taux de croissance annuel moyen sur la période couverte par `depuis` */
  depuis: number | null;
  tcam: number | null;
  serie: StoryPoint[];
  penetration: number | null;
  penetrationSerie: StoryPoint[];
  primeParHabitant: number | null;
  nbSocietes: number | null;
  hhi: number | null;
  cr3: number | null;
  top: StoryCompany[];
  /** répartition par branche du dernier exercice où elle est publiée */
  anneeBranches: number | null;
  branches: StoryBranch[];
  sante: { annee: number; indice: number } | null;
  sources: { primes: string | null; branches: string | null };
}

const valueAt = (list: { annee: number; valeur: string }[], y: number) => toNumber(list.find((v) => v.annee === y)?.valeur ?? null);

/** Exercices consécutifs de `from` à `to`, un trou restant un trou (valeur null). */
function continuous(points: Map<number, number>, from: number, to: number): StoryPoint[] {
  return Array.from({ length: to - from + 1 }, (_, i) => ({ annee: from + i, valeur: points.get(from + i) ?? null }));
}

export function companyLabel(s: { company_id: number | null; libelle: string }, companies: Company[]): string {
  return (s.company_id !== null ? companies.find((c) => c.id === s.company_id)?.nom : null) ?? s.libelle;
}

export function storyFacts(sec: Sector | undefined, companies: Company[], health: HealthYear[], span = 10): StoryFacts | null {
  const parts = sec?.parts ?? [];
  const last = parts.at(-1);
  if (!sec || !last) return null;
  const y = last.annee;
  const mdt = new Map(parts.map((p) => [p.annee, (toNumber(p.total_dt) ?? NaN) / 1e6]).filter(([, v]) => Number.isFinite(v)) as [number, number][]);
  const primes = mdt.get(y) ?? null;
  const prev = mdt.get(y - 1) ?? null;
  const croissance = primes !== null && prev ? (primes / prev - 1) * 100 : null;
  // TCAM : premier exercice disponible dans la fenêtre [y - span, y - 1]
  const depuis = [...mdt.keys()].filter((a) => a >= y - span && a < y).sort((a, b) => a - b)[0] ?? null;
  const base = depuis === null ? null : mdt.get(depuis) ?? null;
  const tcam = primes !== null && base && depuis !== null ? ((primes / base) ** (1 / (y - depuis)) - 1) * 100 : null;
  const first = Math.min(...mdt.keys());
  const pen = new Map(sec.penetration.map((v) => [v.annee, toNumber(v.valeur)]).filter(([, v]) => v !== null) as [number, number][]);
  const penFirst = pen.size ? Math.min(...pen.keys()) : y;

  const top = [...last.societes]
    .map((s) => ({ nom: companyLabel(s, companies), part: toNumber(s.part_pct), mdt: (toNumber(s.primes_dt) ?? NaN) / 1e6 }))
    .filter((s): s is StoryCompany => s.part !== null && Number.isFinite(s.mdt))
    .sort((a, b) => b.part - a.part).slice(0, 5);

  const by = sec.branches?.annees ?? [];
  const bLast = by.at(-1);
  const bPrev = bLast ? by.find((b) => b.annee === bLast.annee - 1) : undefined;
  const bTotal = bLast ? toNumber(bLast.total.total_directes ?? null) : null;
  const branches: StoryBranch[] = !bLast || !bTotal ? [] : BRANCHES
    .map((k): StoryBranch | null => {
      const v = toNumber(bLast.total[k] ?? null);
      const p = bPrev ? toNumber(bPrev.total[k] ?? null) : null;
      return v === null ? null : { key: k, mdt: v / 1e6, part: (v / bTotal) * 100, croissance: p ? (v / p - 1) * 100 : null };
    })
    .filter((b): b is StoryBranch => b !== null && b.mdt > 0)
    .sort((a, b) => b.mdt - a.mdt);

  const h = health.filter((x) => x.indice !== null).at(-1);
  return {
    annee: y, primes, anneePrec: prev === null ? null : y - 1, croissance, depuis, tcam,
    serie: continuous(mdt, Math.max(first, y - 2 * span), y),
    penetration: pen.get(y) ?? null,
    penetrationSerie: continuous(pen, Math.max(penFirst, y - 2 * span), y),
    primeParHabitant: valueAt(sec.primes_par_habitant, y),
    nbSocietes: last.nb_societes ?? null,
    hhi: toNumber(last.hhi), cr3: toNumber(last.cr3_pct),
    top, anneeBranches: bLast?.annee ?? null, branches,
    sante: h && h.indice !== null ? { annee: h.annee, indice: h.indice } : null,
    sources: { primes: last.url ?? null, branches: bLast?.url ?? null },
  };
}
