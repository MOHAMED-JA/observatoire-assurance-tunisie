// Données DEMO-TEST : valeurs fictives servant uniquement aux tests, jamais publiées.
import { describe, expect, it } from "vitest";
import { branchRatios } from "@/lib/branch-page";
import { prepareBenchmark } from "@/lib/benchmark";
import { lifeRows, type LifeBranch } from "@/lib/life-branch";
import type { Market } from "@/lib/types";
import { load } from "./load";

const v = (primes_emises: number | null, frais_gestion: number | null) => ({ primes_emises, prestations_payees: 50, variation_provision: null,
  provision_mathematique: null, frais_gestion, solde_financier: null, resultat_technique: 20 });
const demo: LifeBranch = {
  source_id: "ftusa_secteur", methode: "DEMO-TEST", rapports: {}, problemes: [],
  annees: [{ annee: 2030, valeurs: v(200, 30), sources: {}, revisions: [] }, { annee: 2032, valeurs: v(null, 30), sources: {}, revisions: [] }],
};

describe("assurance vie", () => {
  it("rapports aux primes, exercice manquant vide (DEMO-TEST)", () => {
    const r = lifeRows(demo);
    expect(r[0]).toMatchObject({ annee: 2030, prestations: 25, frais: 15, resultat: 10 });
    expect(r[1]!.v.prestations_payees).toBeNull();
    expect(r[2]).toMatchObject({ annee: 2032, frais: null, resultat: null });
  });

  it("données publiées : on retrouve les pourcentages imprimés par la FTUSA", () => {
    const rows = lifeRows(load<Market>("market.json").vie!);
    const at = (y: number) => rows.find((r) => r.annee === y)!;
    expect(rows[0]!.annee).toBe(2003);
    // frais / primes : rapport 2025, p. 78 ; résultat / primes : rapport 2025, p. 79 et rapport 2005, p. 81
    for (const [y, f] of [[2023, 16.58], [2024, 14.72], [2025, 14.68], [2005, 17.54]] as const) expect(at(y).frais).toBeCloseTo(f, 1);
    expect(at(2025).resultat).toBeCloseTo(12.72, 1);
    expect(at(2005).resultat).toBeCloseTo(15.6, 1);
  });

  it("ratios par société : S/P publié, pas de ratio combiné pour la vie", () => {
    const r = branchRatios(prepareBenchmark(load<Parameters<typeof prepareBenchmark>[0]>("benchmark.json")), "vie");
    expect(r.n).toBeGreaterThanOrEqual(3);
    expect(r.rows.every((x) => x.values.combine === null)).toBe(true);
  });
});
