/** « Comprendre une compagnie en 5 phrases » : chiffres de chaque phrase, tirés des données déjà publiées, avec leur source.
 *  Règles : dernier exercice publié pour chaque sujet (l'année est toujours écrite), aucune estimation, aucun avis. Une donnée
 *  absente donne null, et la page écrit « non disponible ». */
import { aggregate, marketMembers, sourcesOf, valueOf, type Benchmark } from "./benchmark";
import { BRANCHES, cagrPct, growthPct, sharePct, valuesFor, type Branch } from "./branches";
import { toNumber } from "./format";
import type { Analysis, Company, Market } from "./types";

export interface Ref { sourceId: string; url: string | null; page: number | null }

/** Montants en millions de dinars ; parts, évolutions et ratios en % (dinars pour 100 dinars). */
export interface Size { annee: number; primes: number; share: number | null; rank: number | null; n: number | null; ref: Ref }
export interface Mix { annee: number; top: { branch: Branch; share: number; market: number | null }[]; ref: Ref }
export interface Growth {
  annee: number;
  /** évolution sur un an ; null si l'exercice précédent n'est pas publié */
  year: { value: number; market: number | null } | null;
  /** évolution annuelle moyenne depuis `from` (environ cinq ans) */
  avg: { from: number; value: number; market: number | null } | null;
  ref: Ref;
}
export type TechKind = "combine" | "rt" | "sp";
export interface Technical { annee: number; kind: TechKind; value: number; market: number | null; ref: Ref }
export interface Result { annee: number; net: number; equity: number | null; roe: number | null; market: number | null; ref: Ref }
export interface Understanding { size: Size | null; mix: Mix | null; growth: Growth | null; technical: Technical | null; result: Result | null }

const M = 1e6;
const pct = (v: number | null) => (v === null ? null : v * 100);

/** Par ordre de préférence : non-vie avant réassurance, puis résultat technique, puis sinistres seuls. */
const TECH: { kind: TechKind; code: string }[] = [
  { kind: "combine", code: "combine.nv" }, { kind: "rt", code: "rt_pa.global" }, { kind: "sp", code: "sp_brut.global" },
];

export function understand(company: Pick<Company, "id" | "type">, src: { market: Market; analysis: Analysis; benchmark: Benchmark }): Understanding {
  const reinsurer = company.type === "reassurance";
  const accounts = src.analysis.societes.find((s) => s.company_id === company.id)?.exercices ?? [];
  const mix = mixOf(company.id, src.market);
  return {
    size: reinsurer ? sizeFromAccounts(accounts) : sizeOf(company.id, src.market),
    mix,
    growth: reinsurer ? growthFromAccounts(accounts) : growthOf(company.id, src.market),
    // une société surtout vie : son ratio combiné non-vie ne décrirait qu'une petite partie de l'activité
    technical: technicalOf(company.id, src.benchmark, mix?.top[0]?.branch === "vie" && mix.top[0].share >= 50),
    result: resultOf(accounts, reinsurer ? null : src.analysis),
  };
}

type Accounts = Analysis["societes"][number]["exercices"];

function ownParts(id: number, market: Market) {
  return (market.secteur?.parts ?? []).flatMap((a) => {
    const p = a.societes.find((s) => s.company_id === id);
    const primes = toNumber(p?.primes_dt);
    return p && primes !== null ? [{ a, p, primes, total: toNumber(a.total_dt) }] : [];
  });
}

function sizeOf(id: number, market: Market): Size | null {
  const r = ownParts(id, market).at(-1);
  return r ? {
    annee: r.a.annee, primes: r.primes / M, share: toNumber(r.p.part_pct), rank: r.p.rang, n: r.a.nb_societes,
    ref: { sourceId: "ftusa_secteur", url: r.a.url, page: r.a.page ?? null },
  } : null;
}

/** Réassureur : absent du classement FTUSA, primes lues dans ses états financiers. */
function sizeFromAccounts(ex: Accounts): Size | null {
  const e = [...ex].reverse().find((x) => x.postes.CA);
  const ca = toNumber(e?.postes.CA?.valeur);
  return e && ca !== null ? { annee: e.annee, primes: ca / M, share: null, rank: null, n: null, ref: accountRef(e, "CA") } : null;
}

const accountRef = (e: Accounts[number], code: string): Ref => ({ sourceId: "cmf_etats", url: e.url_document, page: e.postes[code]?.page ?? null });

function mixOf(id: number, market: Market): Mix | null {
  for (const y of [...(market.secteur?.branches?.annees ?? [])].reverse()) {
    const s = y.societes.find((x) => x.company_id === id);
    const v = s ? valuesFor(y, s.cle) : null;
    if (!v?.total) continue;
    const top = BRANCHES.flatMap((branch) => {
      const share = sharePct(v.values[branch], v.total);
      return share !== null && share > 0
        ? [{ branch, share, market: sharePct(toNumber(y.total[branch] ?? null), toNumber(y.total.total_directes ?? null)) }] : [];
    }).sort((a, b) => b.share - a.share);
    if (!top.length) continue;
    // une activité quasi unique (95 % ou plus) se dit seule
    return { annee: y.annee, top: top.slice(0, top[0]!.share >= 95 ? 1 : 2), ref: { sourceId: "ftusa_secteur", url: y.url, page: y.page ?? null } };
  }
  return null;
}

function growthBetween(rows: { annee: number; v: number; total: number | null }[], ref: Ref): Growth | null {
  const last = rows.at(-1);
  if (!last) return null;
  const prev = rows.find((r) => r.annee === last.annee - 1);
  const one = prev ? growthPct(last.v, prev.v) : null;
  // cinq ans plus tôt ; à défaut, l'exercice publié le plus proche entre trois et cinq ans
  const base = rows.find((r) => r.annee >= last.annee - 5 && r.annee <= last.annee - 3);
  const n = base ? last.annee - base.annee : 0;
  const avg = base ? cagrPct(base.v, last.v, n) : null;
  if (one === null && avg === null) return null;
  return {
    annee: last.annee, ref,
    year: one === null ? null : { value: one, market: growthPct(last.total, prev!.total) },
    avg: avg === null ? null : { from: base!.annee, value: avg, market: cagrPct(base!.total, last.total, n) },
  };
}

function growthOf(id: number, market: Market): Growth | null {
  const own = ownParts(id, market);
  const a = own.at(-1)?.a;
  return a ? growthBetween(own.map((r) => ({ annee: r.a.annee, v: r.primes, total: r.total })),
    { sourceId: "ftusa_secteur", url: a.url, page: a.page ?? null }) : null;
}

function growthFromAccounts(ex: Accounts): Growth | null {
  const rows = ex.flatMap((e) => { const v = toNumber(e.postes.CA?.valeur); return v === null ? [] : [{ annee: e.annee, v, total: null, e }]; });
  const last = rows.at(-1);
  return last ? growthBetween(rows, accountRef(last.e, "CA")) : null;
}

function technicalOf(id: number, b: Benchmark, life: boolean): Technical | null {
  const e = b.entites.find((x) => x.type === "societe" && x.membres.includes(id));
  if (!e) return null;
  const order = life ? TECH.filter((t) => t.kind !== "combine") : TECH;
  for (const year of [...b.annees].sort((x, y) => y - x)) for (const { kind, code } of order) {
    const value = valueOf(e, code, year);
    const ind = b.indicateurs.find((i) => i.code === code);
    if (value === null || !ind) continue;
    const s = sourcesOf(b, e, ind, year)[0];
    return { annee: year, kind, value: value * 100, market: pct(aggregate(b, ind, marketMembers(b), year).value),
      ref: { sourceId: "cmf_etats", url: s?.url ?? null, page: s?.page ?? null } };
  }
  return null;
}

function resultOf(ex: Accounts, analysis: Analysis | null): Result | null {
  const e = [...ex].reverse().find((x) => x.postes.RN);
  const rn = toNumber(e?.postes.RN?.valeur);
  if (!e || rn === null) return null;
  const cp = toNumber(e.postes.CP?.valeur);
  return {
    annee: e.annee, net: rn / M, equity: cp === null ? null : cp / M, roe: pct(toNumber(e.ratios.roe)),
    market: pct(toNumber(analysis?.marche.find((m) => m.annee === e.annee)?.secteur.roe?.valeur)), ref: accountRef(e, "RN"),
  };
}
