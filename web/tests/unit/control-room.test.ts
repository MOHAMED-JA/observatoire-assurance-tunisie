import { describe, expect, it } from "vitest";
import { ageHours, rateChange, recentRevisions, tickerItems } from "@/lib/control-room";
import type { Changes, NewsItem, Rate } from "@/lib/types";

// DEMO-TEST : taux, publications et révisions construits pour le test.
const rate = (serie: [string, string][], last: [string, string]): Rate => ({
  code: "TMM", libelle_fr: "TMM", libelle_ar: "TMM", unite: "%", frequence: "mensuelle", definition: "",
  derniere: { date: last[0], valeur: last[1], source_id: "bct", url_document: "https://exemple.test/bct", date_publication: null, date_collecte: "2026-12-01T00:00:00Z" },
  serie: serie.map(([date, valeur]) => ({ date, valeur, source_id: "bct" })),
});

describe("salle de contrôle", () => {
  it("repère un taux qui vient de changer, et seulement s'il est récent", () => {
    const r = rate([["2026-10-31", "7.50"], ["2026-11-30", "7.25"], ["2026-12-15", "7.25"]], ["2026-12-15", "7.25"]);
    expect(rateChange(r)).toMatchObject({ from: 7.5, to: 7.25, date: "2026-11-30" });
    expect(rateChange(r, 10)).toBeNull();
    expect(rateChange(rate([["2026-11-30", "7"]], ["2026-12-15", "7"]))).toBeNull();
  });
  it("mêle publications des sociétés et rapports du secteur, du plus récent au plus ancien, sans doublon", () => {
    const changes = { evenements: [
      { type: "indicateurs", company_id: 1, annee: 2026, trimestre: 3, url: "u1", date: "2026-10-21", date_collecte: null, source_id: "cmf" },
      { type: "etats", company_id: 2, annee: 2025, url: "u2", date: "2026-05-02", date_collecte: null, source_id: "cmf" },
    ], revisions: [] } as Changes;
    const news = [{ titre: "Rapport 2025", source_id: "ftusa", url: "u3", date: "2026-12-10", categorie: "", langue: "fr", date_collecte: "", company_id: null },
      { titre: "doublon", source_id: "cmf", url: "u1", date: "2026-10-21", categorie: "", langue: "fr", date_collecte: "", company_id: null }] as NewsItem[];
    const ticks = tickerItems(changes, news, { 1: "Alpha" }, { fr: { indicateurs: "Indicateurs" }, ar: {}, en: { indicateurs: "Indicators" } });
    expect(ticks.map((x) => x.url)).toEqual(["u3", "u1", "u2"]);
    expect(ticks[1]!.text.fr).toBe("Alpha · Indicateurs T3 2026");
    expect(ticks[1]!.text.en).toBe("Alpha · Indicators Q3 2026");
  });
  it("compte les révisions récentes et l'âge de la collecte", () => {
    const rev = (company_id: number, date: string) => ({ indicateur: "x", libelle_fr: "", libelle_ar: "", unite: "", company_id, periode: "", ancienne_valeur: "1", nouvelle_valeur: "2", document_initial: null, document: null, date, source_id: "cmf" });
    expect(recentRevisions({ evenements: [], revisions: [rev(1, "2026-10-21"), rev(2, "2026-10-01"), rev(1, "2025-01-01")] })).toEqual({ n: 2, companies: 2, date: "2026-10-21" });
    expect(recentRevisions({ evenements: [], revisions: [] })).toBeNull();
    expect(ageHours("2026-12-18T00:00:00Z", Date.parse("2026-12-19T12:00:00Z"))).toBe(36);
  });
});
