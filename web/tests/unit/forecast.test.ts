import { describe, expect, it } from "vitest";
import { forecastYears, holtFit, holtForecast, trailingRun, unusualGrowth } from "@/lib/forecast";

// DEMO-TEST : séries construites pour le test, pas des données du secteur.
const years = (vals: number[], from = 2010) => vals.map((valeur, i) => ({ annee: from + i, valeur }));

describe("estimations (Holt)", () => {
  it("prolonge exactement une tendance linéaire, avec un intervalle nul", () => {
    const fit = holtFit([10, 12, 14, 16, 18, 20, 22])!;
    const f = holtForecast(fit, 2016, 3);
    expect(f.map((p) => p.annee)).toEqual([2017, 2018, 2019]);
    expect(f[0]!.valeur).toBeCloseTo(24, 6);
    expect(f[2]!.valeur).toBeCloseTo(28, 6);
    expect(f[2]!.haut - f[2]!.bas).toBeCloseTo(0, 6);
  });

  it("en logarithme, prolonge une croissance de 10 % par an", () => {
    const vals = [100, 110, 121, 133.1, 146.41, 161.051, 177.1561];
    const f = holtForecast(holtFit(vals, true)!, 2016, 1);
    expect(f[0]!.valeur).toBeCloseTo(194.87, 1);
  });

  it("l'intervalle s'élargit avec l'horizon et entoure l'estimation", () => {
    const vals = [100, 104, 103, 109, 112, 111, 118, 121, 120, 127];
    const f = holtForecast(holtFit(vals)!, 2019, 3);
    for (const p of f) expect(p.bas).toBeLessThan(p.valeur), expect(p.haut).toBeGreaterThan(p.valeur);
    expect(f[2]!.haut - f[2]!.bas).toBeGreaterThan(f[0]!.haut - f[0]!.bas);
  });

  it("refuse les séries trop courtes et ne garde que la dernière suite d'années consécutives", () => {
    expect(holtFit([1, 2, 3, 4, 5])).toBeNull();
    const pts = [...years([1, 2], 2001), ...years([5, 6, 7, 8, 9, 10], 2010)];
    expect(trailingRun(pts).map((p) => p.annee)).toEqual([2010, 2011, 2012, 2013, 2014, 2015]);
    expect(forecastYears(pts, 2)?.from).toBe(2010);
    expect(forecastYears(years([1, 2, 3]), 2)).toBeNull();
  });

  it("signale une variation inhabituelle", () => {
    const vals = [100, 108, 116, 125, 135, 146, 120, 130, 140, 151];
    const g = unusualGrowth(years(vals));
    expect(g.find((x) => x.annee === 2016)?.inhabituelle).toBe(true);
    expect(g.filter((x) => x.inhabituelle)).toHaveLength(1);
  });
});
