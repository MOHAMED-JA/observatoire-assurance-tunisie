/** Branche santé (groupe maladie) : séries tirées des données déjà publiées par l'observatoire.
 *  - FTUSA (annexe « chiffre d'affaires par branche et par entreprise ») : primes émises par société, depuis 2006 ;
 *  - CGA (statistiques du marché) : primes nettes, indemnisations réglées et charges techniques de la branche ;
 *  - CMF (comptes techniques par branche des états financiers, via le benchmark) : S/P, ratio combiné par société.
 *  Aucune valeur n'est estimée : une donnée absente reste null (« non disponible »). */
import { aggregate, marketMembers, valueOf, type Benchmark, type Entite } from "./benchmark";
import { growthPct, sharePct } from "./branches";
import { toNumber } from "./format";
import type { Market, SectorBranches } from "./types";

const M = 1e6;

export interface HealthLong {
  years: number[];
  /** primes santé du marché, en millions de dinars */
  primes: (number | null)[];
  /** part de la santé dans les affaires directes (toutes branches), en % */
  part: (number | null)[];
  missing: { annee: number; motif: string }[];
}

/** Série longue continue (une année sans annexe lisible reste vide, jamais interpolée). */
export function healthLong(br: SectorBranches): HealthLong {
  const by = new Map(br.annees.map((a) => [a.annee, a]));
  const ys = br.annees.map((a) => a.annee);
  if (!ys.length) return { years: [], primes: [], part: [], missing: [] };
  const years: number[] = [];
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) years.push(y);
  const primes = years.map((y) => { const v = toNumber(by.get(y)?.total.sante ?? null); return v === null ? null : v / M; });
  const part = years.map((y) => {
    const a = by.get(y);
    return a ? sharePct(toNumber(a.total.sante ?? null), toNumber(a.total.total_directes ?? null)) : null;
  });
  const missing = years.filter((y) => !by.has(y)).map((y) => ({
    annee: y, motif: br.non_lus.find((n) => n.annee === y)?.motif ?? "",
  }));
  return { years, primes, part, missing };
}

export interface HealthCga {
  years: string[];
  primes: (number | null)[];
  indemnisations: (number | null)[];
  charges: (number | null)[];
  /** indemnisations réglées / primes nettes de l'exercice, en % (base payée, pas S/P comptable) */
  ratio: (number | null)[];
  urls: { primes?: string; indemnisations?: string; charges?: string };
}

/** Séries CGA de la branche (millions de dinars), alignées sur les exercices communs disponibles. */
export function healthCga(market: Market): HealthCga {
  const get = (code: string) => market.series[code]?.serie ?? [];
  const p = get("primes_nettes_marche.sante");
  const i = get("indemnisations_marche.sante");
  const c = get("charges_techniques_marche.sante");
  const years = [...new Set([...p, ...i, ...c].map((x) => x.periode))].sort();
  const at = (s: typeof p, y: string) => toNumber(s.find((x) => x.periode === y)?.valeur ?? null);
  const primes = years.map((y) => at(p, y));
  const indemnisations = years.map((y) => at(i, y));
  const ratio = years.map((_, k) => sharePct(indemnisations[k] ?? null, primes[k] ?? null));
  return {
    years, primes, indemnisations, charges: years.map((y) => at(c, y)), ratio,
    urls: { primes: p.at(-1)?.url_document, indemnisations: i.at(-1)?.url_document, charges: c.at(-1)?.url_document },
  };
}

export interface ShareRow {
  cle: string;
  libelle: string;
  company_id: number | null;
  /** primes santé, en millions de dinars */
  value: number;
  share: number | null;
  prevShare: number | null;
  growth: number | null;
  deduite: boolean;
}

/** Parts de marché de la branche santé pour un exercice, de la plus grande à la plus petite (sociétés sans primes
 *  santé exclues), avec l'évolution depuis l'exercice publié précédent. */
export function healthShares(br: SectorBranches, annee: number): { rows: ShareRow[]; total: number | null; prevYear: number | null; url: string | null; page: number | null } {
  const i = br.annees.findIndex((a) => a.annee === annee);
  const cur = br.annees[i];
  if (!cur) return { rows: [], total: null, prevYear: null, url: null, page: null };
  const prev = i > 0 ? br.annees[i - 1]! : null;
  const total = toNumber(cur.total.sante ?? null);
  const prevTotal = prev ? toNumber(prev.total.sante ?? null) : null;
  const rows = cur.societes.flatMap((s) => {
    const v = toNumber(s.valeurs.sante ?? null);
    if (v === null || v <= 0) return [];
    const pv = prev ? toNumber(prev.societes.find((x) => x.cle === s.cle)?.valeurs.sante ?? null) : null;
    return [{
      cle: s.cle, libelle: s.libelle, company_id: s.company_id, value: v / M, share: sharePct(v, total),
      prevShare: sharePct(pv, prevTotal), growth: growthPct(v, pv), deduite: s.deduite,
    }];
  }).sort((a, b) => b.value - a.value);
  return { rows, total: total === null ? null : total / M, prevYear: prev?.annee ?? null, url: cur.url, page: cur.page };
}

/** Concentration de la branche : part cumulée des 3 premières sociétés et indice HHI (somme des parts² en %). */
export function concentration(rows: ShareRow[]): { top3: number | null; hhi: number | null } {
  const s = rows.map((r) => r.share).filter((x): x is number => x !== null);
  if (!s.length) return { top3: null, hhi: null };
  return { top3: s.slice(0, 3).reduce((a, b) => a + b, 0), hhi: s.reduce((a, b) => a + b * b, 0) };
}

export const HEALTH_RATIOS = ["sp_brut.sante", "sp_net.sante", "combine.sante"] as const;
export type HealthRatio = (typeof HEALTH_RATIOS)[number];

export interface RatioRow { entite: Entite; values: Record<HealthRatio, number | null> }

/** Ratios techniques de la branche (comptes CMF) pour l'exercice le plus récent où au moins `min` sociétés les
 *  publient ; agrégat du marché pondéré (sociétés publiant tous les postes). */
export function healthRatios(b: Benchmark, min = 3): { year: number | null; rows: RatioRow[]; market: Record<HealthRatio, number | null>; n: number } {
  const members = marketMembers(b);
  for (const year of [...b.annees].sort((x, y) => y - x)) {
    const rows = members.map((e) => ({
      entite: e,
      values: Object.fromEntries(HEALTH_RATIOS.map((c) => [c, valueOf(e, c, year)])) as Record<HealthRatio, number | null>,
    })).filter((r) => r.values["sp_brut.sante"] !== null);
    if (rows.length < min) continue;
    const market = Object.fromEntries(HEALTH_RATIOS.map((c) => {
      const ind = b.indicateurs.find((i) => i.code === c);
      return [c, ind ? aggregate(b, ind, members, year).value : null];
    })) as Record<HealthRatio, number | null>;
    const n = rows.length;
    rows.sort((x, y) => (x.values["sp_brut.sante"] ?? 0) - (y.values["sp_brut.sante"] ?? 0));
    return { year, rows, market, n };
  }
  return { year: null, rows: [], market: { "sp_brut.sante": null, "sp_net.sante": null, "combine.sante": null }, n: 0 };
}
