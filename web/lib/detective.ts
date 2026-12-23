// Détective du marché : des règles simples et publiées croisent les chiffres des compagnies et relèvent ceux qui intriguent.
// Un dossier n'est jamais une accusation : il montre des indices sourcés et les explications ordinaires à vérifier d'abord.
// Les signaux trimestriels du CMF restent dans les Tableaux de bord ; ici, on croise des comptes annuels et des sources.
import type { Benchmark } from "./benchmark";
import { toNumber } from "./format";
import type { Analysis, Market } from "./types";

export type RuleId = "sources" | "opposite" | "rescued" | "share" | "branch" | "against" | "restated" | "tax" | "costs";
export const RULES: RuleId[] = ["opposite", "share", "against", "branch", "costs", "rescued", "tax", "restated", "sources"];
/** Seuils, affichés dans la page. */
export const LIMITS = { sources: 0.05, primesUp: 0.08, resultDown: 0.25, combined: 1.05, shareMove: 0.8, branchMove: 0.3, branchMin: 10e6, down: 0.03, market: 0.05, restated: 0.01, taxHigh: 0.55, taxLow: 0.05, costs: 0.05 };
export interface Clue { label: string; branch?: string; year: number; value: number; unit: "DT" | "%" | "pt" | "rank"; url: string | null; page: number | null; calc?: boolean; src: "CMF" | "FTUSA" }
export interface Case { id: string; rule: RuleId; company: number; year: number; branch?: string; /** nombres repris dans le titre */ facts: Record<string, number>; clues: Clue[]; /** ampleur, pour l'ordre */ weight: number }

export function investigate(a: Analysis, m: Market, b: Benchmark, keep = 3): Case[] {
  const out: Case[] = [];
  const last = Math.max(...a.societes.flatMap((s) => s.exercices.map((e) => e.annee)));
  const years = Array.from({ length: keep }, (_, i) => last - i);
  const parts = new Map((m.secteur?.parts ?? []).map((p) => [p.annee, p]));
  const direct = new Set((parts.get(last)?.societes ?? []).map((s) => s.company_id));
  for (const s of a.societes) {
    const id = s.company_id;
    if (!direct.has(id)) continue;                                   // assurance directe seulement (réassureur exclu)
    const at = new Map(s.exercices.map((e) => [e.annee, e]));
    for (const y of years) {
      const e = at.get(y), p = at.get(y - 1);
      const f = parts.get(y), g = parts.get(y - 1);
      const fs = f?.societes.find((x) => x.company_id === id), gs = g?.societes.find((x) => x.company_id === id);
      const add = (rule: RuleId, weight: number, facts: Record<string, number>, clues: Clue[], branch?: string) =>
        out.push({ id: `${rule}-${id}-${y}${branch ? `-${branch}` : ""}`, rule, company: id, year: y, ...(branch ? { branch } : {}), facts, clues, weight });
      const v = (x: typeof e, k: string) => toNumber(x?.postes[k]?.valeur);
      const clue = (x: NonNullable<typeof e>, k: string): Clue => ({ label: k, year: x.annee, value: v(x, k)!, unit: "DT", url: x.url_document, page: x.postes[k]?.page ?? null, src: "CMF" });
      const ratio = (x: NonNullable<typeof e>, k: string): Clue => ({ label: `r:${k}`, year: x.annee, value: toNumber(x.ratios[k])! * 100, unit: "%", url: x.url_document, page: null, calc: true, src: "CMF" });
      const ft = (x: NonNullable<typeof f>, val: string | null | undefined, label: string, unit: Clue["unit"] = "DT"): Clue => ({ label, year: x.annee, value: toNumber(val ?? null)!, unit, url: x.url, page: x.page, src: "FTUSA" });
      const mg = f && g ? toNumber(f.total_dt)! / toNumber(g.total_dt)! - 1 : null;
      const pe = toNumber(fs?.primes_dt ?? null), pe0 = toNumber(gs?.primes_dt ?? null);
      if (f && g && pe && pe0 && fs && gs && mg !== null) {
        const gr = pe / pe0 - 1, ds = toNumber(fs.part_pct)! - toNumber(gs.part_pct)!;
        if (Math.abs(ds) >= LIMITS.shareMove) add("share", Math.abs(ds) / LIMITS.shareMove, { d: ds, r0: gs.rang ?? 0, r1: fs.rang ?? 0 }, [ft(g, gs.part_pct, "share", "%"), ft(f, fs.part_pct, "share", "%"), ft(g, gs.primes_dt, "primes"), ft(f, fs.primes_dt, "primes")]);
        else if (gr <= -LIMITS.down && mg >= LIMITS.market) add("against", (mg - gr) / 0.08, { g: gr * 100, m: mg * 100 }, [ft(g, gs.primes_dt, "primes"), ft(f, fs.primes_dt, "primes"), ft(g, g.total_dt, "total"), ft(f, f.total_dt, "total")]);
      }
      if (!e) continue;
      const ca = v(e, "CA"), rn = v(e, "RN"), ca0 = v(p, "CA"), rn0 = v(p, "RN");
      if (f && fs && pe && ca && Math.abs(ca / pe - 1) >= LIMITS.sources) add("sources", Math.abs(ca / pe - 1) / LIMITS.sources, { d: (ca / pe - 1) * 100 }, [clue(e, "CA"), ft(f, fs.primes_dt, "primes")]);
      if (p && ca && ca0 && rn !== null && rn0 && rn0 > 0 && ca / ca0 - 1 >= LIMITS.primesUp && rn / rn0 - 1 <= -LIMITS.resultDown)
        add("opposite", (ca / ca0 - 1) * 4 + Math.min(2, 1 - rn / rn0) * 2, { g: (ca / ca0 - 1) * 100, r: (rn / rn0 - 1) * 100 }, [clue(p, "CA"), clue(e, "CA"), clue(p, "RN"), clue(e, "RN"), ...(v(p, "CS") !== null && v(e, "CS") !== null ? [clue(p, "CS"), clue(e, "CS")] : [])]);
      const cb = toNumber(e.ratios.combine);
      if (cb !== null && cb >= LIMITS.combined && rn !== null && rn > 0 && v(e, "RPLAC") !== null && b.entites.find((x) => x.id === `c${id}`)?.categorie !== "vie")
        add("rescued", (cb - 1) * 8, { c: cb * 100 }, [ratio(e, "combine"), clue(e, "RPLAC"), clue(e, "RN")]);
      const fr = toNumber(e.ratios.frais), fr0 = toNumber(p?.ratios.frais);
      if (p && fr !== null && fr0 !== null && Math.abs(fr - fr0) >= LIMITS.costs) add("costs", Math.abs(fr - fr0) / LIMITS.costs, { d: (fr - fr0) * 100 }, [ratio(p, "frais"), ratio(e, "frais"), clue(p, "FG"), clue(e, "FG")]);
      const is = v(e, "IS");
      if (is !== null && rn !== null && rn > 1e6 && rn + is > 0) {
        const t = is / (rn + is);
        if (t >= LIMITS.taxHigh || t <= LIMITS.taxLow) add("tax", t >= LIMITS.taxHigh ? t * 2 : 1.2, { t: t * 100 }, [clue(e, "IS"), clue(e, "RN")]);
      }
      const back = v(e, "CA_1");
      if (p && back && ca0 && Math.abs(back / ca0 - 1) >= LIMITS.restated) add("restated", 1 + Math.abs(back / ca0 - 1) * 10, { d: (back / ca0 - 1) * 100 }, [clue(p, "CA"), { ...clue(e, "CA_1"), label: "CA_1" }]);
      // sinistralité d'une branche (comptes techniques publiés)
      const ent = b.entites.find((x) => x.id === `c${id}`), n = ent?.annees[String(y)], q = ent?.annees[String(y - 1)];
      if (n && q) for (const br of ["auto", "sante", "incendie", "transport", "risques_divers"]) {
        const pa = n.v[`${br}.pa`], ch = n.v[`${br}.charges`], pa0 = q.v[`${br}.pa`], ch0 = q.v[`${br}.charges`];
        if (pa === undefined || ch === undefined || pa0 === undefined || ch0 === undefined || Math.min(pa, pa0) < LIMITS.branchMin || ch < 0 || ch0 < 0) continue;
        const d = ch / pa - ch0 / pa0;
        if (Math.abs(d) < LIMITS.branchMove) continue;
        const bc = (x: typeof n, k: string, yy: number): Clue => { const r = (x.src[`${br}.${k}`] ?? [])[0]; return { label: k === "pa" ? "PA" : "CS", branch: br, year: yy, value: x.v[`${br}.${k}`]!, unit: "DT", url: r ? b.documents[r[0]] ?? null : null, page: r?.[1] ?? null, src: "CMF" }; };
        add("branch", Math.abs(d) / LIMITS.branchMove, { d: d * 100, s0: (ch0 / pa0) * 100, s1: (ch / pa) * 100 }, [bc(q, "pa", y - 1), bc(q, "charges", y - 1), bc(n, "pa", y), bc(n, "charges", y)], br);
      }
    }
  }
  return out.sort((x, y) => y.year - x.year || y.weight - x.weight);
}
