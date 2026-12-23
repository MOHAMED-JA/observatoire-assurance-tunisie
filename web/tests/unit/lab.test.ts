import { describe, expect, it } from "vitest";
import { load } from "./load";
import { evaluate, prepareBenchmark } from "@/lib/benchmark";
import { OUT, buildDinars, coins, totalIn, totalOut } from "@/lib/dinar";
import { GOALS, goalYear, levers, pathToRank, pathToShare, rateOf, runners } from "@/lib/goal";
import { PRESETS, SHOCKS, breaking, stress, stressBases } from "@/lib/stress";
import { getLabDict } from "@/lib/i18n-lab";
import type { Analysis, SectorShareYear } from "@/lib/types";

const bm = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));

describe("test de résistance", () => {
  const { bases } = stressBases(bm);
  it("sans choc, rien ne bouge ; la marge de départ est celle du Benchmark", () => {
    expect(bases.length).toBeGreaterThan(12);
    for (const b of bases) {
      const r = stress(b, PRESETS.calm!)!;
      expect([r.perte, r.entame, r.cp, r.statut]).toEqual([0, 0, b.cp, "absorbed"]);
      const pub = bm.entites.find((e) => e.id === b.id)!.annees[String(b.annee)]!.ratios.solvabilite;
      if (r.avant !== null && pub !== undefined) expect(r.avant).toBeCloseTo(pub, 3);
    }
  });
  it("un choc plus fort ne peut pas aller mieux, et le bénéfice amortit en premier", () => {
    for (const b of bases) {
      const a = stress(b, { ...PRESETS.calm!, assets: 5 }), c = stress(b, { ...PRESETS.calm!, assets: 10 });
      if (!a || !c) continue;
      expect(c.entame).toBeGreaterThanOrEqual(a.entame);
      expect(a.cp).toBeCloseTo(b.cp - Math.max(0, a.perte - Math.max(0, b.rn)), 2);
    }
  });
  it("le point de rupture annule exactement le bénéfice, puis ramène la marge à 100 %", () => {
    let n = 0;
    for (const b of bases) for (const k of SHOCKS) {
      const x = breaking(b, k);
      if (x.profit) expect(stress(b, { ...PRESETS.calm!, [k]: x.profit })!.resultat / b.rn).toBeCloseTo(0, 6);
      if (x.margin) { n++; expect(stress(b, { ...PRESETS.calm!, [k]: x.margin })!.apres).toBeCloseTo(1, 6); }
    }
    expect(n).toBeGreaterThan(20);
  });
  it("la vie n'est pas frappée par la hausse des sinistres ; un poste absent donne « non calculable »", () => {
    for (const b of bases.filter((x) => x.categorie === "vie")) expect(stress(b, { ...PRESETS.calm!, claims: 100 })!.perte).toBe(0);
    expect(stress({ ...bases[0]!, on: { ...bases[0]!.on, assets: null } }, PRESETS.crash!)).toBeNull();
  });
});

describe("calcul à rebours", () => {
  const names = Object.fromEntries(load<{ id: number; nom: string }[]>("companies.json").map((c) => [c.id, c.nom]));
  const f = runners(load<{ secteur: { parts: SectorShareYear[] } }>("market.json").secteur.parts, names);
  const gat = f.list.find((r) => r.nom === "GAT")!;
  it("au bout du chemin, le rang visé est atteint, et pas avec un peu moins", () => {
    for (const pace of ["past", "market", "flat"] as const) for (const rank of [1, 3]) {
      const p = pathToRank(f.list, gat, rank, 5, pace, f.annee)!;
      const end = f.list.filter((r) => r !== gat).map((r) => r.primes * (1 + rateOf(r, pace, f.list)) ** 5);
      expect(end.filter((x) => x > gat.primes * (1 + p.taux) ** 5 + 1e-6).length).toBe(rank - 1);
      expect(end.filter((x) => x > gat.primes * (1 + p.taux) ** 5 * 0.999).length).toBeGreaterThanOrEqual(rank);
    }
  });
  it("la part de marché visée est exacte à l'arrivée", () => {
    const p = pathToShare(f.list, gat, 0.12, 4, "past", f.annee)!;
    const rest = f.list.filter((r) => r !== gat).reduce((s, r) => s + r.primes * (1 + rateOf(r, "past", f.list)) ** 4, 0);
    expect(p.cible / (p.cible + rest)).toBeCloseTo(0.12, 9);
  });
  it("chaque levier, seul, donne bien l'objectif", () => {
    let n = 0;
    for (const e of bm.entites.filter((x) => x.type === "societe")) for (const [code, keys] of Object.entries(GOALS)) {
      const y = goalYear(bm, e, code), ind = bm.indicateurs.find((i) => i.code === code)!;
      if (y === null) continue;
      const v = e.annees[String(y)]!.v, goal = evaluate(ind, v)! * 0.9;
      for (const l of levers(ind, v, goal) ?? []) if (keys.includes(l.key)) { n++; expect(evaluate(ind, { ...v, [l.key]: l.vers })! / goal).toBeCloseTo(1, 5); }
    }
    expect(n).toBeGreaterThan(80);
  });
});

describe("voyage d'un dinar", () => {
  const d = buildDinars(load<Analysis>("analyse.json"));
  it("entrées = sorties pour chaque compagnie, chaque année et le marché", () => {
    const all = [...d.marche, ...d.societes.flatMap((s) => s.years)];
    expect(all.length).toBeGreaterThan(60);
    for (const x of all) {
      expect(totalOut(x)).toBeCloseTo(totalIn(x), 6);
      for (const k of OUT) expect(x.out[k]).toBeGreaterThanOrEqual(0);
      const cs = coins(OUT.map((k) => x.out[k]));
      expect(Math.abs(cs.reduce((a, b) => a + b, 0) - totalIn(x) / 10)).toBeLessThanOrEqual(0.5);
    }
    expect(d.marche[0]!.taxHidden).toBe(false);
  });
});

it("les trois langues ont les mêmes textes", () => {
  const shape = (o: unknown): unknown => (o && typeof o === "object" ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, shape(v)])) : typeof o === "string" ? (o.match(/\{\w+\}/g) ?? []).sort().join() : typeof o);
  expect(shape(getLabDict("ar"))).toEqual(shape(getLabDict("fr")));
  expect(shape(getLabDict("en"))).toEqual(shape(getLabDict("fr")));
});
