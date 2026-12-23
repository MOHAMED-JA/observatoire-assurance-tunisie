// Dossier de réunion d'une compagnie : concurrents proches, points à surveiller et points forts, par des règles écrites et testées.
import { toNumber } from "./format";
import { meetsTarget } from "./analysis";
import { favorable } from "./analysis-tools";
import type { Analysis, AnalysisRatio, Company, Market } from "./types";

/** Ratios comparés entre compagnies ; les mêmes que la fiche d'une page. */
export const DOSSIER_RATIOS = ["roe", "combine", "sp", "frais", "rendement_plac", "tms", "couverture", "liquidite", "croissance"];
export const PEERS = 4;

type Part = NonNullable<Market["secteur"]>["parts"][number];
export interface Peer { id: number; rang: number | null; primes: number | null; part: number | null; growth: number | null; annee: number | null; ratios: Record<string, string | null> }

function lastExercise(a: Analysis, id: number) { return a.societes.find((s) => s.company_id === id)?.exercices.at(-1); }

/** La compagnie et celles qui l'entourent au classement FTUSA (deux au-dessus, deux au-dessous, décalées aux extrémités). */
export function peersOf(id: number, market: Market, analysis: Analysis, companies: Pick<Company, "id">[]): { annee: number; url: string; page: number | null; rows: Peer[] } | null {
  const parts: Part[] = market.secteur?.parts ?? [];
  const last = parts.at(-1);
  const known = new Set(companies.map((c) => c.id));
  const ranked = (last?.societes ?? []).filter((s) => s.company_id !== null && known.has(s.company_id) && toNumber(s.primes_dt) !== null)
    .sort((a, b) => toNumber(b.primes_dt)! - toNumber(a.primes_dt)!);
  const i = ranked.findIndex((s) => s.company_id === id);
  if (!last || i < 0) return null;
  const from = Math.max(0, Math.min(i - PEERS / 2, ranked.length - PEERS - 1));
  const before = parts.find((p) => p.annee === last.annee - 1);
  return {
    annee: last.annee, url: last.url, page: last.page ?? null,
    rows: ranked.slice(from, from + PEERS + 1).map((s) => {
      const cid = s.company_id!, v = toNumber(s.primes_dt)!, p = toNumber(before?.societes.find((x) => x.company_id === cid)?.primes_dt);
      const ex = lastExercise(analysis, cid);
      return { id: cid, rang: s.rang ?? null, primes: v / 1e6, part: toNumber(s.part_pct), growth: p ? (v / p - 1) * 100 : null, annee: ex?.annee ?? null,
        ratios: Object.fromEntries(DOSSIER_RATIOS.map((k) => [k, ex?.ratios[k] ?? null])) };
    }),
  };
}

/** Signes relevés sur un ratio : repère du cours, évolution sur un an, écart au secteur (faux : défavorable). */
export interface Signal { ratio: AnalysisRatio; value: number; target: boolean | null; year: { delta: number; good: boolean } | null; sector: { value: number; good: boolean } | null; bad: number; good: number }

export function signalsOf(id: number, analysis: Analysis): { annee: number; url: string; watch: Signal[]; strong: Signal[] } | null {
  const list = analysis.societes.find((s) => s.company_id === id)?.exercices ?? [];
  const ex = list.at(-1);
  if (!ex) return null;
  const prev = list.find((e) => e.annee === ex.annee - 1), sect = analysis.marche.find((m) => m.annee === ex.annee)?.secteur;
  const all = DOSSIER_RATIOS.flatMap((code): Signal[] => {
    const ratio = analysis.ratios.find((r) => r.code === code), value = toNumber(ex.ratios[code]);
    if (!ratio || value === null) return [];
    const target = meetsTarget(ratio.cible, value);
    const judge = (ref: number | null) => { const d = ref === null ? null : value - ref; const g = favorable(code, ratio.cible, d); return d === null || g === null ? null : { d, g }; };
    const y = judge(toNumber(prev?.ratios[code])), sv = toNumber(sect?.[code]?.valeur), s = judge(sv);
    const marks = [target, y?.g ?? null, s?.g ?? null];
    return [{ ratio, value, target, year: y && { delta: y.d, good: y.g }, sector: s && { value: sv!, good: s.g },
      bad: marks.filter((m) => m === false).length, good: marks.filter((m) => m === true).length }];
  });
  // au moins deux signes sur trois dans le même sens ; un ratio n'est jamais dans les deux listes
  const pick = (k: "bad" | "good", o: "bad" | "good", n: number) => all.filter((s) => s[k] >= 2 && s[k] > s[o]).sort((a, b) => b[k] - a[k] || a[o] - b[o]).slice(0, n);
  return { annee: ex.annee, url: ex.url_document, watch: pick("bad", "good", 5), strong: pick("good", "bad", 4) };
}
