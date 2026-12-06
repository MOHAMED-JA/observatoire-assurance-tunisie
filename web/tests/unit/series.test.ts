import { describe, expect, it } from "vitest";
import { toCsv } from "@/components/data-table";
import { companiesAt, companyBases, companyPoints, currentQuarter, lossRatio, marketSeries, marketValue, topN, windowed } from "@/lib/series";
import type { Activity, Company, Market } from "@/lib/types";
import { load } from "./load";

const activity = load<Activity>("activity.json");
const market = load<Market>("market.json");
const companies = load<Company[]>("companies.json");
const star = companies.find((c) => c.cle === "STAR")!;

describe("données CMF réelles", () => {
  it("donne les primes émises cumulées de la STAR au T3 2026 (389 955 kDT publiés)", () => {
    const p = companyPoints(activity, star.id, "primes_emises.total", "cumul").find((x) => x.periode === "2026-T3-cumul");
    expect(p?.valeur).toBeCloseTo(389.955);
    expect(activity.documents[p!.doc]?.url).toMatch(/star_indic_3eme_trim_2026\.pdf$/);
  });
  it("trie les points et filtre par type de période", () => {
    const q = companyPoints(activity, star.id, "primes_emises.total", "trimestre");
    expect(q.length).toBeGreaterThan(10);
    expect(q.every((p) => /^\d{4}-T\d$/.test(p.periode))).toBe(true);
    expect(q.map((p) => p.periode)).toEqual([...q.map((p) => p.periode)].sort());
  });
  it("liste les indicateurs publiés et le trimestre courant", () => {
    expect(companyBases(activity, star.id)[0]).toBe("primes_emises");
    expect(currentQuarter(activity)).toBe("2026-T3");
    const ranking = companiesAt(activity, "primes_emises.total", "2026-T3-cumul");
    expect(ranking[0]?.id).toBe(star.id);
  });
});

describe("données CGA réelles", () => {
  it("lit la série des primes du marché 2021–2025", () => {
    const s = marketSeries(market, "primes_nettes_marche", "total");
    expect(s.map((p) => p.periode)).toEqual(["2021", "2022", "2023", "2024", "2025"]);
    expect(marketValue(market, "primes_nettes_marche", "total", "2025")).toBe(4242.6);
  });
  it("calcule le ratio indemnisations / primes", () => {
    const r = lossRatio(market, "total", "2025")!;
    expect(r).toBeCloseTo((2354.9 / 4242.6) * 100, 5);
    expect(lossRatio(market, "inexistante", "2025")).toBeNull();
  });
});

describe("outils", () => {
  it("regroupe la fin d'un classement en « autres »", () => {
    const rows = [5, 4, 3, 2, 1].map((valeur) => ({ valeur }));
    expect(topN(rows, 2, (sum) => ({ valeur: sum })).map((r) => r.valeur)).toEqual([5, 4, 6]);
    expect(topN(rows, 4, (sum) => ({ valeur: sum }))).toHaveLength(5);
  });
  it("restreint une série datée à une fenêtre", () => {
    const rows = ["2020-01-31", "2025-06-30", "2026-11-30"].map((date) => ({ date }));
    expect(windowed(rows, 1).map((r) => r.date)).toEqual(["2026-11-30"]);
    expect(windowed(rows, null)).toHaveLength(3);
  });
  it("produit un CSV lisible par Excel (BOM, « ; », guillemets échappés)", () => {
    const csv = toCsv([{ label: "Société" }, { label: "Valeur" }], [[{ raw: 'A "B"; C', text: "" }, { raw: 1.5, text: "" }]]);
    expect(csv.startsWith("﻿Société;Valeur\r\n")).toBe(true);
    expect(csv).toContain('"A ""B""; C";1.5');
  });
});
