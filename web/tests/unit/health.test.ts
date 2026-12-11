// Indice de santé du secteur : ratios fabriqués (DEMO-TEST).
import { describe, expect, it } from "vitest";
import { componentScore, HEALTH_COMPONENTS, sectorHealth } from "@/lib/health";

const c = (code: string) => HEALTH_COMPONENTS.find((x) => x.code === code)!;
const agg = (v: string | null, n = 5) => ({ valeur: v, societes: Array.from({ length: n }, (_, i) => i + 1) });

describe("indice de santé (DEMO-TEST)", () => {
  it("note chaque composante par rapport à sa cible, plafonnée à 100", () => {
    expect(componentScore(c("roe"), 0.045)).toBeCloseTo(50);
    expect(componentScore(c("roe"), 0.2)).toBe(100);
    expect(componentScore(c("roe"), -0.1)).toBe(0);
    expect(componentScore(c("combine"), 1.25)).toBeCloseTo(80);
    expect(componentScore(c("combine"), 0.9)).toBe(100);
    expect(componentScore(c("tms"), null)).toBeNull();
  });

  it("moyenne des composantes disponibles, non disponible sous le minimum", () => {
    const rows = sectorHealth([
      { annee: 2024, secteur: { roe: agg("0.045"), combine: agg("1.25"), rendement_plac: agg("0.05"), tms: agg("2"), couverture: agg("0.9") } },
      { annee: 2023, secteur: { roe: agg("0.1"), combine: agg("0.95"), rendement_plac: agg(null, 2), tms: undefined, couverture: agg("1.1") } },
    ]);
    expect(rows.map((r) => r.annee)).toEqual([2023, 2024]);
    expect(rows[0]!.indice).toBeNull();
    expect(rows[0]!.disponibles).toBe(3);
    expect(rows[1]!.indice).toBeCloseTo((50 + 80 + 100 + 100 + 90) / 5);
    expect(rows[1]!.parts[0]!.societes).toBe(5);
  });
});
