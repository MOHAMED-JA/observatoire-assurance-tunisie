// Format long : construit à partir des vraies données publiées (aucune valeur ajoutée).
import { describe, expect, it } from "vitest";
import { buildLongData, SECTOR_ID } from "@/lib/long-data";
import type { Activity, Analysis, Company, Market } from "@/lib/types";
import { load } from "./load";

const getMarket = () => load<Market>("market.json");
const getAnalysis = () => load<Analysis>("analyse.json");
const getActivity = () => load<Activity>("activity.json");
const getCompanies = () => load<Company[]>("companies.json");

describe("valeurs au format long", () => {
  const d = buildLongData(getMarket(), getAnalysis(), getActivity(), getCompanies(), "2026-12-11T00:00:00Z");
  it("chaque ligne renvoie à une mesure et une entité déclarées", () => {
    const m = new Set(d.mesures.map((x) => x.code)), e = new Set(d.entites.map((x) => x.id));
    expect(d.lignes.length).toBeGreaterThan(1000);
    for (const [mm, ee, a, v] of d.lignes) {
      expect(m.has(mm) && e.has(ee)).toBe(true);
      expect(Number.isInteger(a) && Number.isFinite(v)).toBe(true);
    }
  });
  it("reprend les montants publiés (primes FTUSA du secteur en MDT)", () => {
    const y = getMarket().secteur!.parts.at(-1)!;
    const row = d.lignes.find(([mm, ee, a]) => mm === "ftusa.primes" && ee === SECTOR_ID && a === y.annee)!;
    expect(row[3]).toBeCloseTo(Number(y.total_dt) / 1e6, 3);
  });
  it("les ratios en pourcentage sont exprimés en %", () => {
    const roe = d.mesures.find((x) => x.code === "ratio.roe")!;
    expect(roe.unite).toBe("%");
    expect(roe.calcule).toBe(true);
  });
});
