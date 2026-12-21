// Données DEMO-TEST : valeurs fictives servant uniquement aux tests, jamais publiées.
import { describe, expect, it } from "vitest";
import { branchCga, branchLong, branchRatios, branchShares, concentration } from "@/lib/branch-page";
import type { Market, SectorBranches } from "@/lib/types";
import { prepareBenchmark } from "@/lib/benchmark";
import { load } from "./load";

const soc = (cle: string, sante: string | null, company_id: number | null = null, deduite = false) =>
  ({ cle, libelle: `DEMO-TEST ${cle}`, company_id, deduite, valeurs: sante === null ? {} : { sante } });

const br = {
  source_id: "ftusa_secteur", methode: "DEMO-TEST",
  non_lus: [{ annee: 2021, motif: "DEMO-TEST annexe absente" }],
  annees: [
    { annee: 2020, url: "u20", page: 10, rapport_annee: 2020, notes: [], total: { sante: "100000000", total_directes: "400000000" },
      societes: [soc("a", "60000000", 1), soc("b", "40000000", 2)] },
    { annee: 2022, url: "u22", page: 12, rapport_annee: 2022, notes: [], total: { sante: "200000000", total_directes: "500000000" },
      societes: [soc("a", "100000000", 1), soc("b", "60000000", 2), soc("c", "40000000", null, true), soc("d", "0"), soc("e", null)] },
  ],
} as unknown as SectorBranches;

describe("branche santé (DEMO-TEST)", () => {
  it("série longue continue, années manquantes vides et motivées", () => {
    const l = branchLong(br, "sante");
    expect(l.years).toEqual([2020, 2021, 2022]);
    expect(l.primes).toEqual([100, null, 200]);
    expect(l.part[0]).toBeCloseTo(25);
    expect(l.part[1]).toBeNull();
    expect(l.part[2]).toBeCloseTo(40);
    expect(l.missing).toEqual([{ annee: 2021, motif: "DEMO-TEST annexe absente" }]);
  });

  it("parts de marché triées, sociétés sans primes exclues, évolution vs exercice publié précédent", () => {
    const s = branchShares(br, "sante", 2022);
    expect(s.rows.map((r) => r.cle)).toEqual(["a", "b", "c"]);
    expect(s.total).toBe(200);
    expect(s.prevYear).toBe(2020);
    expect(s.rows[0]).toMatchObject({ value: 100, share: 50, prevShare: 60 });
    expect(s.rows[0]!.growth).toBeCloseTo(66.667, 2);
    expect(s.rows[2]).toMatchObject({ prevShare: null, growth: null, deduite: true });
    expect(s.url).toBe("u22");
    expect(branchShares(br, "sante", 1999).rows).toEqual([]);
  });

  it("concentration : top 3 et HHI", () => {
    const c = concentration(branchShares(br, "sante", 2022).rows);
    expect(c.top3).toBeCloseTo(100);
    expect(c.hhi).toBeCloseTo(50 * 50 + 30 * 30 + 20 * 20);
    expect(concentration([])).toEqual({ top3: null, hhi: null });
  });

  it("CGA : séries alignées et ratio indemnisations / primes", () => {
    const pt = (periode: string, valeur: string) => ({ periode, valeur, url_document: `doc-${periode}` });
    const m = { series: {
      "primes_nettes_marche.sante": { serie: [pt("2023", "100"), pt("2024", "200")] },
      "indemnisations_marche.sante": { serie: [pt("2024", "150")] },
    } } as unknown as Market;
    const c = branchCga(m, "sante");
    expect(c.years).toEqual(["2023", "2024"]);
    expect(c.indemnisations).toEqual([null, 150]);
    expect(c.ratio).toEqual([null, 75]);
    expect(c.charges).toEqual([null, null]);
    expect(c.urls.primes).toBe("doc-2024");
  });
});

describe("branche santé : données publiées", () => {
  it("les séries réelles se lisent sans valeur inventée", () => {
    const m = load<Market>("market.json");
    const l = branchLong(m.secteur!.branches!, "sante");
    expect(l.years.length).toBeGreaterThan(10);
    expect(l.primes.filter((v) => v !== null).every((v) => v! > 0)).toBe(true);
    const c = branchCga(m, "sante");
    expect(c.years).toContain("2025");
    const r = branchRatios(prepareBenchmark(load<Parameters<typeof prepareBenchmark>[0]>("benchmark.json")), "sante");
    expect(r.year).not.toBeNull();
    expect(r.n).toBeGreaterThanOrEqual(3);
  });
});
