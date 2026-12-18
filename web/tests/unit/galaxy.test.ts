import { describe, expect, it } from "vitest";
import { buildGalaxy, growthColor, orbitRadius, planetKey, planetRadius, seedAngle } from "@/lib/galaxy";
import type { SectorShareYear } from "@/lib/types";

// DEMO-TEST : années et sociétés construites pour le test, pas des données du secteur.
const soc = (cle: string, company_id: number | null, rang: number, primes: string, part: string) =>
  ({ cle, libelle: `Libellé ${cle}`, company_id, rang, primes_dt: primes, part_pct: part, nom_lu_par_ocr: false });
const year = (annee: number, societes: SectorShareYear["societes"]): SectorShareYear =>
  ({ annee, nb_societes: societes.length, total_dt: "300000000", hhi: "0", cr3_pct: "0", url: "https://exemple.test/r.pdf", page: 4, rapport_annee: annee, societes });

describe("galaxie du marché", () => {
  const parts = [
    year(2021, [soc("b", 2, 2, "100000000", "40"), soc("a", 1, 1, "150000000", "60")]),
    year(2020, [soc("a", 1, 1, "120000000", "55"), soc("b", 2, 2, "110000000", "45")]),
    year(2023, [soc("a", 1, 1, "200000000", "70"), soc("x", null, 2, "", "30")]),
  ];
  const g = buildGalaxy(parts, { 1: "Alpha", 2: "Beta" });

  it("trie les années et les planètes par rang, en MDT", () => {
    expect(g.map((y) => y.annee)).toEqual([2020, 2021, 2023]);
    expect(g[1]!.planetes.map((p) => p.nom)).toEqual(["Alpha", "Beta"]);
    expect(g[1]!.planetes[0]!.primes).toBe(150);
    expect(g[1]!.total).toBe(300);
  });

  it("calcule la croissance seulement si l'année précédente est publiée", () => {
    expect(g[0]!.planetes.every((p) => p.croissance === null)).toBe(true);
    expect(g[1]!.planetes[0]!.croissance).toBe(25);
    expect(g[1]!.planetes[1]!.croissance).toBe(-9.1);
    expect(g[2]!.planetes[0]!.croissance).toBeNull(); // 2022 absente
  });

  it("écarte une société sans primes publiées et garde la clé du rapport sans fiche", () => {
    expect(g[2]!.planetes.map((p) => p.key)).toEqual(["c1"]);
    expect(planetKey({ company_id: null, cle: "x" })).toBe("f:x");
  });

  it("donne des angles, orbites, tailles et couleurs stables", () => {
    expect(seedAngle("c1")).toBe(seedAngle("c1"));
    expect(seedAngle("c1")).toBeGreaterThanOrEqual(0);
    expect(seedAngle("c1")).toBeLessThan(Math.PI * 2);
    expect(orbitRadius(1, 20)).toBeCloseTo(0.3);
    expect(orbitRadius(20, 20)).toBeCloseTo(1);
    expect(planetRadius(12, 40)).toBeCloseTo(40);
    expect(planetRadius(0, 40)).toBe(2.5);
    expect(growthColor(null)).toBe("#8b93a7");
    expect(growthColor(50)).toBe("rgb(61,123,255)");
    expect(growthColor(-50)).toBe("rgb(229,72,77)");
  });
});
