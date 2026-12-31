import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { prepareBenchmark, valueOf } from "@/lib/benchmark";
import { cessionOf, cessionsOf, thin } from "@/lib/benchmark-cession";

const b = prepareBenchmark(JSON.parse(readFileSync("../data/public/benchmark.json", "utf8")));

describe("avant et après cession", () => {
  it("BH Assurance 2025, incendie : mêmes montants que l'annexe 13", () => {
    const c = cessionOf(b.entites.find((e) => e.id === "c4")!, 2025, "incendie")!;
    expect(c.primes).toEqual({ avant: 14244382, part: -12300791, apres: 1943591 });
    expect(c.resultat).toEqual({ avant: 847699 + 4931675, part: -4931675, apres: 847699 });
    expect(thin(c)).toBe(true);
  });
  it("chaque ligne raccorde et les S/P sont ceux des indicateurs publiés", () => {
    let n = 0;
    for (const e of b.entites) for (const y of b.annees) for (const c of cessionsOf(e, y)) {
      for (const l of [c.primes, c.charges, c.resultat]) if (l.avant !== null && l.part !== null) expect(Math.abs(l.avant + l.part - l.apres!)).toBeLessThan(1);
      // résultat avant cession = solde de souscription − frais + solde financier (annexe 13)
      const v = e.annees[String(y)]!.v, k = (x: string) => v[`${c.branch}.${x}`];
      if (c.branch !== "vie" && c.resultat.avant !== null && k("ss") !== undefined && k("cag") !== undefined && k("sf") !== undefined)
        expect(Math.abs(c.resultat.avant - (k("ss")! - k("cag")! + k("sf")!)) / Math.max(1, Math.abs(k("pa")!))).toBeLessThan(0.002);
      for (const [code, x] of [["sp_brut", c.sp.avant], ["sp_net", c.sp.apres]] as const) {
        const r = valueOf(e, `${code}.${c.branch}`, y);
        if (r !== null) { expect(Math.abs(r - x!)).toBeLessThan(0.0002); n++; }
      }
    }
    expect(n).toBeGreaterThan(400);
  });
  it("vie : résultat avant cession non disponible, jamais estimé", () => {
    const c = cessionOf(b.entites.find((e) => e.id === "c4")!, 2025, "vie")!;
    expect(c.resultat.avant).toBeNull();
    expect(c.primes.apres).toBe(62912194);
  });
});
