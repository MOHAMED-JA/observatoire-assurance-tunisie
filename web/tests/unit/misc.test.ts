import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { fmtDateTime, fmtMonth, newsYear } from "@/lib/format";
import { getDict, isLocale, t } from "@/lib/i18n";
import { companyBranches, latestPeriod, marketYears } from "@/lib/series";
import { cn } from "@/lib/utils";
import { squarify } from "@/lib/treemap";
import { NO_FILTER, byRecency, filterNews, filtersFromQuery, filtersToQuery, latestNews, newsYears, orgOf } from "@/lib/news";
import { fold, searchItems } from "@/lib/nav";
import { monogram } from "@/components/company-logo";
import { load } from "./load";
import type { Activity, Market } from "@/lib/types";

describe("i18n", () => {
  it("les dictionnaires FR et AR ont exactement les mêmes clés", () => {
    const keys = (o: unknown, p = ""): string[] =>
      typeof o === "object" && o !== null ? Object.entries(o).flatMap(([k, v]) => keys(v, `${p}${k}.`)) : [p];
    expect(keys(getDict("ar")).sort()).toEqual(keys(getDict("fr")).sort());
  });
  it("t remplace les variables et laisse visibles celles qui manquent", () => {
    expect(t("{n} sociétés, {x}", { n: 3 })).toBe("3 sociétés, {x}");
  });
  it("isLocale", () => {
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("de")).toBe(false);
  });
});

describe("toCsv", () => {
  it("BOM, séparateur ; et échappement", () => {
    const csv = toCsv([{ label: "Nom" }, { label: "Valeur", numeric: true }], [
      [{ raw: 'A "B"; C', text: "" }, { raw: 1.5, text: "" }],
      [{ raw: "D", text: "" }, { raw: null, text: "" }],
    ]);
    expect(csv).toBe('﻿Nom;Valeur\r\n"A ""B""; C";1.5\r\nD;');
  });
});

describe("format et séries (cas limites)", () => {
  it("dates absentes ou invalides → null", () => {
    expect(fmtDateTime(null, "fr")).toBeNull();
    expect(fmtDateTime("pas une date", "fr")).toBeNull();
    expect(fmtMonth("pas une date", "ar")).toBeNull();
    expect(fmtDateTime("2026-12-06T05:00:00Z", "fr")).toContain("06/12/2026");
  });
  it("branches, années, dernière période", () => {
    const activity = load<Activity>("activity.json");
    const market = load<Market>("market.json");
    const id = Object.keys(activity.societes)[0]!;
    expect(companyBranches(activity, id, "primes_emises")).not.toContain("total");
    expect(companyBranches(activity, -1, "primes_emises")).toEqual([]);
    expect(latestPeriod([])).toBeNull();
    const years = marketYears(market);
    expect(years).toEqual([...years].sort());
  });
  it("cn fusionne les classes Tailwind", () => {
    expect(cn("px-2", false && "x", "px-4")).toBe("px-4");
  });
});

describe("newsYear", () => {
  it("retient l'exercice le plus récent cité dans le titre", () => {
    expect(newsYear("Rapport annuel 2025 – STAR")).toBe(2025);
    expect(newsYear("CGA – Rapport annuel 2019-2020")).toBe(2020);
  });
  it("vaut 0 sans année, pour trier en dernier", () => {
    expect(newsYear("Rapport annuel (exercice non indiqué) – STAR")).toBe(0);
    expect(newsYear("Tarif 12345")).toBe(0);
  });
});

describe("squarify", () => {
  it("pave tout le cadre, chaque aire proportionnelle à sa valeur", () => {
    const values = [6, 6, 4, 3, 2, 2, 1];
    const rects = squarify(values, 100, 50);
    const total = values.reduce((a, b) => a + b, 0);
    rects.forEach((r, i) => expect(r.w * r.h).toBeCloseTo((values[i]! / total) * 5000, 6));
    for (const r of rects) {
      expect(r.x).toBeGreaterThanOrEqual(-1e-9);
      expect(r.y).toBeGreaterThanOrEqual(-1e-9);
      expect(r.x + r.w).toBeLessThanOrEqual(100 + 1e-9);
      expect(r.y + r.h).toBeLessThanOrEqual(50 + 1e-9);
    }
  });
  it("ignore les valeurs nulles ou négatives, et un total nul", () => {
    expect(squarify([0, 0])).toEqual([{ x: 0, y: 0, w: 0, h: 0 }, { x: 0, y: 0, w: 0, h: 0 }]);
    const r = squarify([5, 0, -1], 10, 10);
    expect(r[0]!.w * r[0]!.h).toBeCloseTo(100, 6);
    expect(r[1]!.w).toBe(0);
  });
  it("garde l'ordre d'origine des résultats", () => {
    const r = squarify([1, 9], 10, 10);
    expect(r[1]!.w * r[1]!.h).toBeCloseTo(90, 6);
  });
});

describe("recherche", () => {
  it("ignore accents et casse, met les débuts de libellé en premier", () => {
    const items = [{ label: "Lloyd Vie" }, { label: "ASTRÉE" }, { label: "GAT Vie" }, { label: "Vie et capitalisation" }];
    expect(searchItems(items, "astree").map((i) => i.label)).toEqual(["ASTRÉE"]);
    expect(searchItems(items, "vie")[0]!.label).toBe("Vie et capitalisation");
    expect(searchItems(items, "  ")).toHaveLength(4);
    expect(fold("Éé")).toBe("ee");
  });
  it("monogramme : initiales des deux premiers mots, ou trois lettres", () => {
    expect(monogram("MAGHREBIA VIE")).toBe("MV");
    expect(monogram("STAR")).toBe("STA");
  });
});

describe("veille : filtres", () => {
  const item = (titre: string, source_id: string, company_id: number | null = null) =>
    ({ titre, source_id, company_id, url: titre, date: null, categorie: "publication", langue: "fr", date_collecte: "2026-12-07" });
  const items = [
    item("Rapport annuel 2025 – STAR", "cmf_rapports", 5),
    item("Rapport annuel 2024 – STAR", "cmf_rapports", 5),
    item("CGA – Rapport annuel du secteur des assurances 2024", "cga_rapports"),
    item("Rapport FTUSA 2025", "ftusa_rapport"),
    item("Rapport annuel (exercice non indiqué) – GAT", "cmf_rapports", 10),
  ];
  it("combine source, exercice, société et recherche", () => {
    expect(filterNews(items, NO_FILTER)).toHaveLength(5);
    expect(filterNews(items, { ...NO_FILTER, org: "CMF" })).toHaveLength(3);
    expect(filterNews(items, { ...NO_FILTER, year: "2024" }).map((n) => n.source_id)).toEqual(["cga_rapports", "cmf_rapports"]);
    expect(filterNews(items, { ...NO_FILTER, company: "5", year: "2025" })).toHaveLength(1);
    expect(filterNews(items, { ...NO_FILTER, q: "secteur ASSURANCES" })).toHaveLength(1);
    expect(filterNews(items, NO_FILTER).at(-1)!.titre).toContain("non indiqué");
  });
  it("lit et écrit les filtres dans l'adresse", () => {
    const f = { q: "star", org: "CMF", year: "2025", company: "5" };
    expect(filtersFromQuery(filtersToQuery(f))).toEqual(f);
    expect(filtersToQuery(NO_FILTER)).toBe("");
    expect(filtersFromQuery("")).toEqual(NO_FILTER);
  });
  it("liste les exercices du plus récent au plus ancien", () => {
    expect(newsYears(items)).toEqual([2025, 2024]);
    expect(orgOf("ftusa_rapport")).toBe("FTUSA");
  });
});


describe("dernières publications de l'accueil", () => {
  const item = (titre: string, source_id: string, date: string | null, company_id: number | null = null) =>
    ({ titre, source_id, date, company_id, url: titre, categorie: "publication", langue: "fr", date_collecte: "2026-12-07T10:00:00Z" });
  // DEMO-TEST : la CGA 2023 est collectée après la CGA 2024 mais ne doit pas passer devant
  const items = [
    item("CGA – Rapport annuel du secteur des assurances 2024", "cga_rapports", "2026-02-10"),
    item("CGA – Rapport annuel du secteur des assurances 2023", "cga_rapports", null),
    item("Rapport annuel de la FTUSA – exercice 2024", "ftusa_rapport", null),
    item("Rapport annuel de la FTUSA – exercice 2025", "ftusa_rapport", null),
    item("Rapport annuel 2023 – LLOYD TUNISIEN", "cmf_rapports", null, 12),
    item("Rapport annuel 2025 – STAR", "cmf_rapports", null, 5),
    item("États financiers 2025 – COMAR", "sites_rapports", null, 11),
  ];
  it("garde le dernier rapport de chaque organisme du secteur", () => {
    expect(latestNews(items as never).sector.map((n) => n.titre)).toEqual([
      "CGA – Rapport annuel du secteur des assurances 2024", "Rapport annuel de la FTUSA – exercice 2025"]);
  });
  it("classe les rapports des sociétés par exercice, pas par date de collecte", () => {
    expect(latestNews(items as never, 2).companies.map((n) => n.titre)).toEqual([
      "États financiers 2025 – COMAR", "Rapport annuel 2025 – STAR"]);
    expect(byRecency(items[0] as never, items[1] as never)).toBeLessThan(0);
  });
});
