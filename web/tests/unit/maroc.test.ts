import { describe, expect, it } from "vitest";
import { cagr, compareAlgerie, compareFinance, compareMaroc, indexPair, maStructure, type Maroc } from "@/lib/maroc";
import type { Market } from "@/lib/types";
import { load } from "./load";

describe("comparaison Tunisie-Maroc", () => {
  it("Algérie : indice commun aux trois pays, parts et croissance", () => {
    // DEMO-TEST
    const row = (annee: number, total: number, extra = {}) => ({ annee, dommages: total * 0.8, personnes: total * 0.1,
      marche_direct: total * 0.9, acceptations: total * 0.1, total, note: annee + 1, url: "https://cna.dz/x.pdf", page: 4, revise: true, ...extra });
    const m = { series: { primes_total: { unite: "MDH", valeurs: { "2020": 40, "2021": 50 }, non_controles: [] } }, branches: {},
      branches_non_controlees: [], takaful_kdh: {}, concentration: {},
      algerie: { source: "", unite: "DA", methode: "", verifie_le: "", annees: [row(2019, 100e9), row(2020, 110e9), row(2021, 121e9, { takaful: 1.21e9, revise: false })] } } as unknown as Maroc;
    const sector = { primes_totales_md: [{ annee: 2020, valeur: "2000" }, { annee: 2021, valeur: "2200" }] } as never;
    const c = compareAlgerie(sector, m)!;
    expect(c.index).toEqual({ base: 2020, years: [2020, 2021], tn: [100, 110], ma: [100, 125], dz: [100, 110] });
    expect(c.rows[0]).toMatchObject({ annee: 2019, totalMds: 100, croissance: null, personnes: 11.1, acceptations: 10, takaful: null });
    expect(c.rows[2]).toMatchObject({ croissance: 10, takaful: 1, revise: false });
    expect(c.growth).toEqual({ from: 2019, to: 2021, dz: 10 });
    expect(c.penetration.last).toBeNull();
    // DEMO-TEST : pénétration calculée par le collecteur, alignée sur les taux publiés des deux autres pays
    const withPen = { ...m, series: { ...m.series, penetration: { unite: "%", valeurs: { "2021": 3.9 }, non_controles: [] } },
      algerie: { ...m.algerie!, annees: m.algerie!.annees.map((r) => r.annee === 2021 ? { ...r, pib_md: 20000, penetration: 0.61, pib_source: { edition: "e", url: "https://www.ons.dz/x.pdf", page: 18 } } : r) } } as Maroc;
    const sectorPen = { ...(sector as object), penetration: [{ annee: 2021, valeur: "2.5" }] } as never;
    const cp = compareAlgerie(sectorPen, withPen)!;
    expect(cp.penetration).toMatchObject({ years: [2021], dz: [0.61], tn: [2.5], ma: [3.9], last: { annee: 2021, valeur: 0.61, pib_md: 20000 } });
    expect(cp.rows[2]).toMatchObject({ penetration: 0.61, pibMds: 20 });
    expect(compareAlgerie(sector, { ...m, algerie: null })).toBeNull();
  });

  it("Algérie, données réelles : sommes contrôlées, note la plus récente", () => {
    const m = load<Maroc>("maroc.json");
    if (!m.algerie) return;
    for (const r of m.algerie.annees) {
      expect(Math.abs(r.marche_direct - r.dommages - r.personnes - (r.takaful ?? 0))).toBeLessThanOrEqual(5);
      expect(Math.abs(r.total - r.marche_direct - r.acceptations - (r.re_takaful ?? 0))).toBeLessThanOrEqual(5);
      expect(r.note === r.annee || r.note === r.annee + 1).toBe(true);
      expect(r.url.startsWith("https://cna.dz/")).toBe(true);
      if (r.pib_md !== undefined) expect(r.penetration).toBeCloseTo((r.total / (r.pib_md * 1e6)) * 100, 2);
    }
    const c = compareAlgerie(load<Market>("market.json").secteur, m)!;
    expect(c.rows.at(-1)!.totalMds).toBe(Math.round(m.algerie.annees.at(-1)!.total / 1e8) / 10);
  });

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

  it("finances : rendement marocain recalculé, années manquantes gardées en trou", () => {
    // DEMO-TEST
    const v = (o: Record<string, number>) => ({ valeurs: o });
    const m = { series: {
      placements_affectes: v({ "2024": 200, "2025": 250 }), placements_produits: v({ "2024": 10, "2025": 15 }),
      prestations: v({ "2021": 30, "2024": 40 }), prestations_vie: v({ "2021": 10, "2024": 15 }), prestations_non_vie: v({ "2021": 20, "2024": 25 }),
      distribution_agents: v({ "2025": 1625 }),
    } } as unknown as Maroc;
    const analysis = { marche: [{ annee: 2025, secteur: { roe: { valeur: 0.1759, societes: ["a", "b"] }, rendement_plac: { valeur: 0.0712, societes: ["a"] } } }] };
    const f = compareFinance(undefined, analysis as never, { annee: 2024, total: 1163 } as never, m);
    expect(f.rendement).toEqual({ years: [2024, 2025], tn: [null, 7.1], ma: [5, 6] });
    expect(f.roeN.get(2025)).toBe(2);
    expect(f.prestations.years).toEqual([2021, 2022, 2023, 2024]);
    expect(f.prestations.series[2]).toEqual([30, null, null, 40]);
    expect(f.distribution.agents).toEqual({ annee: 2025, valeur: 1625 });
    expect(f.distribution.banques).toBeNull();
    expect(f.agentsTn).toEqual({ annee: 2024, valeur: 1163 });
  });
});
