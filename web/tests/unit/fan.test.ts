import { describe, expect, it } from "vitest";
import { backtest, cagr, fanFor, growths, quantile, rng, simulate } from "@/lib/fan";

// DEMO-TEST : séries inventées pour les tests, jamais affichées sur le site
const steady = Array.from({ length: 15 }, (_, i) => ({ annee: 2010 + i, valeur: 100 * 1.05 ** i * (1 + (i % 3 === 0 ? 0.01 : -0.005)) }));

describe("projections en éventail", () => {
  it("ne prend que les croissances entre deux années publiées consécutives", () => {
    const g = growths([{ annee: 2001, valeur: 100 }, { annee: 2002, valeur: 110 }, { annee: 2004, valeur: 130 }, { annee: 2005, valeur: 0 }, { annee: 2006, valeur: 140 }]);
    expect(g.map((x) => x.annee)).toEqual([2002]);                       // le trou 2003 et la valeur nulle de 2005 ne créent rien
    expect(g[0]!.g).toBeCloseTo(Math.log(1.1), 10);
  });
  it("refuse une série trop courte", () => {
    expect(fanFor("x", steady.slice(0, 8))).toBeNull();                  // 7 croissances < 8
    expect(simulate([0.1, 0.1], { annee: 2020, valeur: 1 }, 3, 1)).toBeNull();
  });
  it("donne des quantiles ordonnés, qui s'élargissent avec l'horizon, et toujours les mêmes", () => {
    const a = fanFor("demo", steady, 5)!, b = fanFor("demo", steady, 5)!;
    expect(a.steps).toEqual(b.steps);
    expect(a.steps.map((s) => s.annee)).toEqual([2025, 2026, 2027, 2028, 2029]);
    for (const s of a.steps) for (let i = 1; i < s.q.length; i++) expect(s.q[i]!).toBeGreaterThanOrEqual(s.q[i - 1]!);
    const width = a.steps.map((s) => s.q[5]! / s.q[1]!);
    for (let i = 1; i < width.length; i++) expect(width[i]!).toBeGreaterThan(width[i - 1]!);
    // la médiane suit à peu près la croissance de 5 % par an
    expect(cagr(steady.at(-1)!.valeur, a.steps.at(-1)!.q[3]!, 5)).toBeGreaterThan(3.5);
    expect(cagr(steady.at(-1)!.valeur, a.steps.at(-1)!.q[3]!, 5)).toBeLessThan(6.5);
    expect(a.samples).toHaveLength(24);
  });
  it("vérifie sur le passé et calcule les outils de base", () => {
    const bt = backtest(steady, 3, 7)!;
    expect(bt.checks).toBeGreaterThan(10);
    expect(bt.inside80).toBeLessThanOrEqual(bt.checks);
    expect(bt.mape).toBeLessThan(5);
    expect(quantile([1, 2, 3, 4], 0.5)).toBe(2.5);
    const r1 = rng(42), r2 = rng(42);
    expect([r1(), r1()]).toEqual([r2(), r2()]);
    expect(cagr(100, 121, 2)).toBeCloseTo(10, 10);
  });
});
