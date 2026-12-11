import { describe, expect, it } from "vitest";
import { cagr, compareMaroc, indexPair, maStructure, type Maroc } from "@/lib/maroc";
import type { Market } from "@/lib/types";
import { load } from "./load";

describe("comparaison Tunisie-Maroc", () => {
  it("indice base 100 la première année commune, croissance moyenne", () => {
    // DEMO-TEST
    const tn = new Map([[2014, 50], [2015, 100], [2016, 110]]);
    const ma = new Map([[2015, 200], [2016, 260]]);
    expect(indexPair(tn, ma)).toEqual({ years: [2015, 2016], tn: [100, 110], ma: [100, 130], base: 2015 });
    expect(cagr(new Map([[2015, 100], [2017, 121]]), 2015, 2017)).toBe(10);
    expect(cagr(tn, 2016, 2015)).toBeNull();
  });

  it("structure marocaine : acceptations exclues, exercice non contrôlé refusé", () => {
    // DEMO-TEST
    const m = { branches: {
      epargne_dirhams: { libelle: "", vie: true, valeurs: { "2024": 40 } },
      automobile: { libelle: "", vie: false, valeurs: { "2024": 30 } },
      incendie: { libelle: "", vie: false, valeurs: { "2024": 30 } },
      acceptations_non_vie: { libelle: "", vie: false, valeurs: { "2024": 500 } },
    }, branches_non_controlees: [2021] } as unknown as Maroc;
    expect(maStructure(m, 2024)).toEqual({ vie: 40, auto: 30, sante: 0, transport: 0, autres: 30 });
    expect(maStructure(m, 2021)).toBeNull();
  });

  it("données réelles : chiffres publiés repris tels quels", () => {
    const m = load<Maroc>("maroc.json");
    if (!m.series.penetration) return; // collecte ACAPS pas encore faite
    const c = compareMaroc(load<Market>("market.json").secteur, m);
    expect(c.last).not.toBeNull();
    expect(c.kpi!.penMa).toBe(m.series.penetration.valeurs[String(c.last)]);
    // 2020-2022 : somme des branches différente du total publié, part de la vie non calculée
    for (const y of m.branches_non_controlees) expect(c.vie.ma[c.vie.years.indexOf(y)] ?? null).toBeNull();
    if (c.structure) {
      const sum = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);
      expect(Math.abs(sum(c.structure.tn) - 100)).toBeLessThan(0.5);
      expect(Math.abs(sum(c.structure.ma) - 100)).toBeLessThan(0.5);
    }
  });
});
