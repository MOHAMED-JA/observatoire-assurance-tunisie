// Simulateur : base fabriquée (DEMO-TEST).
import { describe, expect, it } from "vitest";
import { meanGrowth, simulate, type SimBase } from "@/lib/simulator";

const base: SimBase = { annee: 2025, societes: 3, pa: 1000, cs: 700, fg: 200, rplac: 60, rendement: 0.06 };
const zero = { croissance: 0, inflation: 0, choc: 0, tmm: 0, repercussion: 100, frais: 0 };

describe("simulateur (DEMO-TEST)", () => {
  it("hypothèses nulles : on retrouve la base", () => {
    const r = simulate(base, zero);
    expect(r.pa).toBe(1000);
    expect(r.cs).toBeCloseTo(700);
    expect(r.rplac).toBeCloseTo(60);
    expect(r.combine).toBeCloseTo(0.9);
    expect(r.res).toBeCloseTo(160);
  });
  it("applique les règles publiées", () => {
    const r = simulate(base, { croissance: 10, inflation: 5, choc: 2, tmm: 1, repercussion: 50, frais: 4 });
    expect(r.pa).toBeCloseTo(1100);
    expect(r.cs).toBeCloseTo(700 * 1.1 * 1.05 * 1.02);
    expect(r.fg).toBeCloseTo(208);
    expect(r.rendement).toBeCloseTo(0.065);
    expect(r.rplac).toBeCloseTo(1000 * 1.1 * 0.065);
  });
  it("croissance moyenne des derniers exercices consécutifs", () => {
    expect(meanGrowth([{ annee: 2022, v: 100 }, { annee: 2023, v: 110 }, { annee: 2024, v: 121 }])).toBeCloseTo(10);
    expect(meanGrowth([{ annee: 2024, v: 100 }])).toBeNull();
  });
});
