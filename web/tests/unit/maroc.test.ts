import { describe, expect, it } from "vitest";
import { cagr, compareAlgerie, compareFinance, compareMaroc, compareSinistres, dzKpi, dzMotif, dzSocietes, dzStructure, indexPair, maStructure, pibFx, pibKpi, type Maroc } from "@/lib/maroc";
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

  it("Algérie : structure, branches et sinistres réglés", () => {
    // DEMO-TEST : 100 Mds de dommages (auto 50, IRD 30, agricole 5, transport 10, crédit 5) et 25 de personnes
    const base = { annee: 2023, dommages: 100e9, personnes: 25e9, marche_direct: 125e9, acceptations: 5e9, total: 130e9, note: 2024,
      url: "https://cna.dz/n.pdf", page: 4, revise: true };
    const withB = { ...base, branches: { automobile: 50e9, ird: 30e9, agricole: 5e9, transport: 10e9, credit: 5e9 }, branches_page: 8, branches_estime: true,
      sinistres_regles: { dommages: 60e9, personnes: 7.5e9, takaful: 0.05e9, total: 67.55e9 }, sinistres_source: { note: 2024, url: "https://cna.dz/n.pdf", page: 5, estime: false } };
    expect(dzStructure(withB)).toEqual({ auto: 40, transport: 8, personnes: 20, autres: 32 });
    expect(dzStructure(base)).toBeNull();
    const m = { series: {}, branches: { automobile: { valeurs: { "2023": 30 } }, epargne_dirhams: { valeurs: { "2023": 70 } } },
      branches_non_controlees: [], takaful_kdh: {}, concentration: {},
      algerie: { source: "", unite: "DA", methode: "", verifie_le: "", annees: [{ ...base, annee: 2022 }, withB] } } as unknown as Maroc;
    const sector = { branches: { annees: [{ annee: 2023, total: { total_directes: "100", vie: "20", sante: "10", auto: "40", transport: "5", incendie: "25" } }] } } as never;
    const c = compareAlgerie(sector, m)!;
    expect(c.structure).toMatchObject({ annee: 2023, estime: true, page: 8, dz: { auto: 40, transport: 8, personnes: 20, autres: 32 },
      tn: { auto: 40, transport: 5, personnes: 30, autres: 25 }, ma: { auto: 30, transport: 0, personnes: 70, autres: 0 } });
    expect(c.branches!.years).toEqual([2023]);
    expect(c.branches!.series.find((s) => s.key === "automobile")!.data).toEqual([40]);
    expect(c.branches!.series.find((s) => s.key === "personnes")!.data).toEqual([20]);
    expect(c.branches!.estimes).toEqual([2023]);
    expect(c.sinistres).toEqual([{ annee: 2023, dommagesMds: 60, personnesMds: 7.5, takafulMds: 0.05, totalMds: 67.6, surPrimes: 54,
      source: { note: 2024, url: "https://cna.dz/n.pdf", page: 5, estime: false } }]);
    const none = compareAlgerie(sector, { ...m, algerie: { ...m.algerie!, annees: [base] } })!;
    expect([none.structure, none.branches, none.sinistres]).toEqual([null, null, null]);
  });

  it("sinistres non-vie des trois pays : rapport aux primes, exercice marocain non contrôlé écarté", () => {
    // DEMO-TEST
    const pt = (periode: string, valeur: string) => ({ periode, valeur, source_id: "cga_stats", url_document: "https://www.cga.gov.tn/x", date_collecte: "" });
    const market = { series: {
      "indemnisations_marche.non_vie": { serie: [pt("2021", "60"), pt("2022", "66")] },
      "primes_nettes_marche.non_vie": { serie: [pt("2021", "100"), pt("2022", "110")] },
    } } as unknown as Market;
    const s = (valeurs: Record<string, number>, non_controles: number[] = []) => ({ unite: "MDH", valeurs, non_controles });
    const m = { series: { prestations_non_vie: s({ "2021": 30, "2022": 40 }), primes_total: s({ "2021": 100, "2022": 120 }),
      primes_vie: s({ "2021": 40, "2022": 50 }, [2022]) }, branches: {}, branches_non_controlees: [], takaful_kdh: {}, concentration: {},
      sources: { prestations_non_vie: { url: "https://www.acaps.ma/a.pdf", page: 25, unite: "MDH" } },
      algerie: { source: "", unite: "DA", methode: "", verifie_le: "", annees: [{ annee: 2022, dommages: 100e9, personnes: 10e9, marche_direct: 110e9,
        acceptations: 0, total: 110e9, note: 2023, url: "https://cna.dz/n.pdf", page: 4, revise: true,
        sinistres_regles: { dommages: 45e9, personnes: 5e9, total: 50e9 }, sinistres_source: { note: 2023, url: "https://cna.dz/n.pdf", page: 7, estime: true } }] } } as unknown as Maroc;
    const c = compareSinistres(market, m)!;
    expect(c.years).toEqual([2021, 2022]);
    expect(c.tn).toEqual([60, 60]);
    expect(c.ma).toEqual([50, null]);
    expect(c.dz).toEqual([null, 45]);
    expect(c.maEcartes).toEqual([2022]);
    expect(c.rows[1]).toMatchObject({ annee: 2022, dzEstime: true, dz: { regles: 45e9, primes: 100e9, ratio: 45 } });
    expect(c.sources.tn).toBe("https://www.cga.gov.tn/x");
    expect(compareSinistres(undefined, { ...m, series: {}, algerie: null })).toBeNull();
  });

  it("sinistres non-vie, données réelles : rapports plausibles, vie + non-vie = total au Maroc", () => {
    const m = load<Maroc>("maroc.json");
    const market = load<Market>("market.json");
    const c = compareSinistres(market, m);
    if (!c) return;
    for (const v of [...c.tn, ...c.ma, ...c.dz]) if (v !== null) expect(v).toBeGreaterThan(20), expect(v).toBeLessThan(100);
    const p = m.series.prestations?.valeurs ?? {};
    for (const [y, tot] of Object.entries(p)) {
      expect(Math.abs(tot - m.series.prestations_non_vie!.valeurs[y]! - m.series.prestations_vie!.valeurs[y]!)).toBeLessThanOrEqual(2);
    }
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
      if (r.branches) {
        const sum = Object.values(r.branches).reduce((a, v) => a + v, 0);
        expect(Math.abs(sum - r.dommages)).toBeLessThanOrEqual(Math.max(5, r.dommages / 1e9));
      }
      if (r.sinistres_regles) {
        const s = r.sinistres_regles;
        expect(Math.abs(s.dommages + s.personnes + (s.takaful ?? 0) - s.total)).toBeLessThanOrEqual(Math.max(5, s.total / 1e9));
        expect(s.total).toBeGreaterThan(1e9);
      }
    }
    const c = compareAlgerie(load<Market>("market.json").secteur, m)!;
    expect(c.rows.at(-1)!.totalMds).toBe(Math.round(m.algerie.annees.at(-1)!.total / 1e8) / 10);
    if (c.structure) {
      const total = Object.values(c.structure.dz).reduce((a, v) => a + v, 0);
      expect(Math.abs(total - 100)).toBeLessThan(0.3);
    }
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
  it("Algérie, sociétés : sections lues, motifs de rejet traduisibles", () => {
    // DEMO-TEST
    const sec = { page: 20, page_parts: 21, total_mda: 100, nb: 2, hhi: 5000, cr3: 100, societes: [{ nom: "A", production_mda: 50, part: 50, part_publiee: 50 }] };
    const m = { algerie_societes: { source: "", unite: "", methode: "", verifie_le: "2026-01-01",
      annees: [{ annee: 2021, url: "u", dommages: sec }, { annee: 2023, url: "u", personnes: sec }],
      ecartes: [{ annee: 2020, url: "u", section: "dommages", motif: "x" }, { annee: 2024, url: "u", section: null, motif: "document inaccessible" }] } } as unknown as Maroc;
    const s = dzSocietes(m)!;
    expect(s.sections.map((x) => [x.section, x.rows.map((r) => r.annee)])).toEqual([["dommages", [2021]], ["personnes", [2023]]]);
    expect(s.ecartes.map((e) => e.annee)).toEqual([2024, 2020]);
    expect(dzSocietes({} as Maroc)).toBeNull();
    expect(dzMotif("personnes : 1 production(s) sans nom")).toEqual({ kind: "sansNom" });
    expect(dzMotif("part publiée introuvable pour GIG Algeria")).toEqual({ kind: "sansPart", k: "GIG Algeria" });
    expect(dzMotif("document illisible (pas un PDF)")).toEqual({ kind: "document" });
    expect(dzMotif("autre chose")).toEqual({ kind: "autre", m: "autre chose" });
    expect(dzMotif("parts publiées incompatibles avec les productions (SAA : 10 M DA, soit 1.0 %, part publiée 1.2 % ; GAM (avec GAM Takaful) : 5 M DA, soit 0.5 %, part publiée 0.7 %)"))
      .toEqual({ kind: "incompatible", ecarts: [{ k: "SAA", v: 10, c: 1, p: 1.2 }, { k: "GAM (avec GAM Takaful)", v: 5, c: 0.5, p: 0.7 }] });
  });

  it("Algérie, sociétés, données réelles : parts recalculées = parts publiées du CNA", () => {
    const m = load<Maroc>("maroc.json");
    const s = dzSocietes(m)!;
    expect(s.sections.length).toBeGreaterThan(0);
    for (const { rows } of s.sections) for (const r of rows) {
      expect(r.societes.length).toBe(r.nb);
      expect(r.societes.reduce((a, x) => a + x.production_mda, 0)).toBe(r.total_mda);
      for (const x of r.societes) expect(Math.abs(x.part - x.part_publiee)).toBeLessThanOrEqual(0.1);
      expect(r.url.startsWith("https://cna.dz/")).toBe(true);
    }
    // incohérence publiée par le CNA en 2024 (CIAR) : la section est écartée, jamais corrigée
    const ciar = s.ecartes.find((e) => e.annee === 2024 && e.section === "dommages");
    const motif = ciar && dzMotif(ciar.motif);
    expect(motif?.kind).toBe("incompatible");
  });
  it("Algérie, indicateurs de tête : exercice aligné, sinon le plus récent avant", () => {
    // DEMO-TEST
    const row = (annee: number, total: number, extra = {}) => ({ annee, dommages: total * 0.8, personnes: total * 0.1, marche_direct: total * 0.9,
      acceptations: total * 0.1, total, note: annee + 1, url: "u", page: 4, revise: true, ...extra });
    const m = { algerie: { source: "", unite: "DA", methode: "", verifie_le: "",
      annees: [row(2020, 100, { penetration: 0.6 }), row(2021, 110, { penetration: 0.62, takaful: 1.1 }), row(2022, 121)] } } as unknown as Maroc;
    const k = dzKpi(m, 2022, 2020, 2022)!;
    expect(k.pen).toEqual({ valeur: 0.62, annee: 2021 });
    expect(k.personnes).toEqual({ valeur: 11.1, annee: 2022 });
    expect(k.takaful).toEqual({ valeur: 1, annee: 2021 });
    expect(k.growth).toBe(10);
    expect(dzKpi(m, 2019)!.pen).toBeNull();
    expect(dzKpi({} as Maroc, 2022)).toBeNull();
  });

});

describe("PIB et primes derrière le taux de pénétration", () => {
  const m = {
    series: { primes_total: { unite: "MDH", valeurs: { "2025": 64_127 }, non_controles: [] } },
    pib: { source: "", unite: "", methode: "", verifie_le: "", annees: [{ annee: 2025, valeur_mdh: 1_720_201, statut: "provisoire", url: "https://www.hcp.ma/a", page: 7 }] },
    algerie: { annees: [
      { annee: 2024, total: 184_272_159_871, pib_md: 36_103_525, pib_source: { edition: "", url: "https://www.ons.dz/a", page: 18 } },
      { annee: 2025, total: 200_455_464_182 }] },
  } as unknown as Maroc;
  const sector = { penetration_ins: [{ annee: 2025, valeur: "2.47", primes_md: "4242.598", primes_url: "", primes_page: 34, pib_md: "171642.1", pib_statut: "provisoire", pib_url: "https://www.ins.tn/a", pib_page: 24 }] } as unknown as Parameters<typeof pibKpi>[0];
  it("milliards en monnaie locale ; l'Algérie prend le dernier PIB publié, avec les primes de la même année", () => {
    const k = pibKpi(sector, m, 2025);
    expect(k.tn).toMatchObject({ annee: 2025, provisoire: true, page: 24 });
    expect((k.tn!.primesMds! / k.tn!.pibMds) * 100).toBeCloseTo(2.47, 2);
    expect((k.ma!.primesMds! / k.ma!.pibMds) * 100).toBeCloseTo(3.7, 1);
    expect(k.dz!.annee).toBe(2024);
    expect((k.dz!.primesMds! / k.dz!.pibMds) * 100).toBeCloseTo(0.51, 2);
  });
  it("conversion en dollars et en euros par le dinar tunisien, aux derniers cours BCT d'une même journée", () => {
    const l = (valeur: string, date = "2026-12-24") => ({ derniere: { date, valeur, source_id: "bct_cours", url_document: "https://www.bct.gov.tn/x", date_publication: date, date_collecte: date } });
    const r = { FX_USD: l("3.1400"), FX_EUR: l("3.3263"), FX_MAD: l("0.29986"), FX_DZD: l("0.02205") };
    const fx = pibFx(r)!;
    expect(fx.vers("tn", 171.6421, "usd")).toBeCloseTo(54.66, 2);
    expect(fx.vers("tn", 171.6421, "eur")).toBeCloseTo(51.6, 2);
    expect(fx.vers("ma", 1720.201, "usd")).toBeCloseTo(164.27, 2);
    expect(fx.vers("dz", 36103.525, "usd")).toBeCloseTo(253.53, 2);
    expect(pibFx({ ...r, FX_DZD: undefined })).toBeNull();
    expect(pibFx({ ...r, FX_MAD: l("0.3", "2026-12-23") })).toBeNull();
  });
  it("rien d'inventé quand le PIB de l'exercice manque", () => {
    expect(pibKpi(undefined, { series: {} } as unknown as Maroc, 2025)).toEqual({ tn: null, ma: null, dz: null });
    expect(pibKpi(sector, m, 2026).tn).toBeNull();
  });
});
