// Données DEMO-TEST : valeurs fictives servant uniquement aux tests, jamais publiées.
import { describe, expect, it } from "vitest";
import { autoRows, type AutoBranch } from "@/lib/auto-branch";
import { fieldSource } from "@/lib/ftusa-branch";
import type { Market } from "@/lib/types";
import { load } from "./load";

const vide = { accidents: null, tues: null, blesses: null, parc: null, primes_emises: null, primes_acquises: null, sinistres_payes: null,
  variation_provision: null, charges_sinistres: null, frais_gestion: null, resultat_technique: null };
const demo: AutoBranch = {
  source_id: "ftusa_secteur", methode: "DEMO-TEST", problemes: [], rapports: { "2032": "https://demo.test/r.pdf" },
  annees: [
    { annee: 2030, sources: {}, revisions: [], valeurs: { ...vide, primes_acquises: 100 } },
    { annee: 2032, sources: { parc: { rapport: 2032, page: 7 } }, revisions: [],
      valeurs: { ...vide, parc: 1_000_000, primes_emises: 500, primes_acquises: 400, charges_sinistres: 300, frais_gestion: 120, accidents: 2000, tues: 100 } },
  ],
};

describe("branche automobile (DEMO-TEST)", () => {
  it("axe continu et indicateurs calculés, null si une donnée manque", () => {
    const r = autoRows(demo);
    expect(r.map((x) => x.annee)).toEqual([2030, 2031, 2032]);
    expect(r[1]!.v.primes_acquises).toBeNull();
    expect(r[0]).toMatchObject({ sp: null, combine: null, primeMoyenne: null });
    expect(r[2]).toMatchObject({ primeMoyenne: 500, sp: 75, frais: 30, combine: 105, accidents10k: 20, tues10k: 1 });
    expect(autoRows({ ...demo, annees: [] })).toEqual([]);
  });
  it("lien vers la page du rapport", () => {
    expect(fieldSource(demo, 2032, "parc")).toEqual({ url: "https://demo.test/r.pdf#page=7", page: 7, rapport: 2032 });
    expect(fieldSource(demo, 2030, "parc")).toEqual({ url: null, page: null, rapport: null });
  });
});

describe("branche automobile : données publiées", () => {
  it("les calculs retrouvent les valeurs imprimées par la FTUSA (rapport 2025)", () => {
    const rows = autoRows(load<Market>("market.json").auto!);
    expect(rows[0]!.annee).toBe(2003);
    const at = (y: number) => rows.find((r) => r.annee === y)!;
    const imprime = { 2023: [554.486, 75.87, 104.59], 2024: [584.094, 71.75, 100.85], 2025: [617.693, 67.84, 97.45] };
    for (const [y, [prime, sp, apres]] of Object.entries(imprime)) {
      expect(at(Number(y)).primeMoyenne).toBeCloseTo(prime!, 2);
      expect(at(Number(y)).sp).toBeCloseTo(sp!, 1);
      expect(at(Number(y)).combine).toBeCloseTo(apres!, 1);
    }
  });
});
