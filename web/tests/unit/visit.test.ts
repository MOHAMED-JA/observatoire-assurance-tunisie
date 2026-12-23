import { describe, expect, it } from "vitest";
import { buildVisitData, nextVisit, sinceVisit } from "@/lib/visit";
import { acknowledge, buildThresholdData, fmtThreshold, newlyCrossed, parseLimit, RATES, sanitizeThresholds, SECTOR, thresholdState, type Threshold, type ThresholdData } from "@/lib/thresholds";
import { getVisitDict } from "@/lib/i18n-visit";
import { readFileSync } from "node:fs";
import type { Analysis, Changes, Company, Market, Rate } from "@/lib/types";
import type { PressItem } from "@/lib/press";

const file = <T,>(f: string) => JSON.parse(readFileSync(new URL(`../../../data/public/${f}.json`, import.meta.url), "utf8")) as T;
const getAnalysis = () => file<Analysis>("analyse"), getChanges = () => file<Changes>("changes"), getCompanies = () => file<Company[]>("companies");
const getMarket = () => file<Market>("market"), getPress = () => file<PressItem[]>("actualites"), getRates = () => file<Record<string, Rate>>("rates");

const T0 = new Date("2026-12-01T10:00:00Z"), later = (min: number) => new Date(T0.getTime() + min * 60_000);

describe("depuis votre visite", () => {
  it("une visite regroupe les pages ouvertes à moins de 30 minutes d'écart", () => {
    const a = nextVisit(null, T0, { TMM: "7" });
    expect(a.prev).toBeNull();
    const b = nextVisit(a, later(20), null);
    expect(b).toEqual({ cur: { at: later(20).toISOString(), taux: { TMM: "7" } }, prev: null });
    const c = nextVisit(b, later(45), null);
    expect(c.prev).toBeNull();
    const d = nextVisit(c, later(600), { TMM: "6.99" });
    expect(d.prev?.at).toBe(later(45).toISOString());
    // une actualisation de la page ne fait pas perdre la visite précédente
    expect(nextVisit(d, later(601), { TMM: "6.99" }).prev?.at).toBe(later(45).toISOString());
  });
  it("compte seulement ce qui a été détecté après la visite", () => {
    const data = { publications: ["2026-12-02T00:00:00Z", "2026-11-01T00:00:00Z"], corrections: ["2026-11-30T23:59:59Z"],
      actualites: [["2026-12-03T00:00:00Z", "2026-12-02"], ["2026-12-03T00:00:00Z", "2025-01-01"], ["2026-11-03T00:00:00Z", "2026-11-02"]] as [string, string][] };
    const n = sinceVisit({ at: T0.toISOString(), taux: { TMM: "7.00000", TAUX_DIRECTEUR: "7.0" } }, data, { TMM: "6.99", TAUX_DIRECTEUR: "7.00000", AUTRE: "1" });
    expect(n).toEqual({ publications: 1, corrections: 0, actualites: 1, taux: [{ code: "TMM", avant: "7.00000", valeur: "6.99" }] });
  });
  it("données publiées : chaque actualité a son instant de lecture, le fichier reste léger", () => {
    const v = buildVisitData(getChanges(), getPress());
    expect(v.actualites.length).toBe(getPress().filter((n) => n.date).length);
    expect(v.publications.length).toBeLessThanOrEqual(400);
    expect(JSON.stringify(v).length).toBeLessThan(40_000);
  });
});

const D: ThresholdData = { // DEMO-TEST
  indicateurs: [{ code: "combine", fr: "Ratio combiné", ar: "x", en: "Combined ratio", unite: "%" }],
  sujets: [{ id: SECTOR, nom: "", v: { combine: ["2025", 98, null] } }, { id: 5, nom: "DEMO-TEST", v: { combine: ["2025", 104.2, "u"] } }],
  taux: [{ code: "TMM", fr: "TMM", ar: "x", en: "TMM", unite: "%", point: ["2026-11-30", 6.99, null] }],
};
const th = (o: Partial<Threshold>): Threshold => ({ id: "a", sujet: 5, code: "combine", dessus: true, limite: 100, vu: false, ...o });

describe("mes seuils", () => {
  it("compare à la dernière valeur, dans les deux sens, sans inventer de valeur absente", () => {
    expect(thresholdState(th({}), D, "fr", "Secteur")).toMatchObject({ who: "DEMO-TEST", crossed: true });
    expect(thresholdState(th({ dessus: false }), D, "fr", "Secteur")?.crossed).toBe(false);
    expect(thresholdState(th({ sujet: SECTOR }), D, "fr", "Secteur")).toMatchObject({ who: "Secteur", crossed: false });
    expect(thresholdState(th({ sujet: RATES, code: "TMM", dessus: false, limite: 7 }), D, "fr", "")?.crossed).toBe(true);
    expect(thresholdState(th({ sujet: 99 }), D, "fr", "")).toBeNull();
    expect(thresholdState(th({ code: "roe" }), D, "fr", "")).toBeNull();
    // pile sur la limite : pas encore franchie
    expect(thresholdState(th({ limite: 104.2 }), D, "fr", "")?.crossed).toBe(false);
  });
  it("prévient une seule fois, puis de nouveau si la valeur repasse la limite", () => {
    expect(newlyCrossed([th({})], D)).toHaveLength(1);
    const seen = acknowledge([th({})], D);
    expect(newlyCrossed(seen, D)).toHaveLength(0);
    const down = { ...D, sujets: [{ id: 5, nom: "DEMO-TEST", v: { combine: ["2026", 97, null] as [string, number, null] } }] };
    expect(newlyCrossed(acknowledge(seen, down), D)).toHaveLength(1);
  });
  it("lit un nombre tapé en français, en anglais ou en chiffres arabes", () => {
    expect([parseLimit("100"), parseLimit("7,5 %"), parseLimit("1 200.5"), parseLimit("٧٫٥"), parseLimit("−3")]).toEqual([100, 7.5, 1200.5, 7.5, -3]);
    expect([parseLimit(""), parseLimit("abc"), parseLimit("1,2,3")]).toEqual([null, null, null]);
    expect(fmtThreshold(7.5, "%", "fr", true)).toMatch(/^7,5\s%$/);
  });
  it("écarte un stockage abîmé", () => {
    expect(sanitizeThresholds([th({}), { id: 1 }, null, th({ limite: Number.NaN })])).toHaveLength(1);
    expect(sanitizeThresholds("x")).toEqual([]);
  });
  it("données publiées : chaque valeur correspond à celle des états financiers", () => {
    const d = buildThresholdData(getCompanies(), getAnalysis(), getMarket(), getRates());
    const star = getCompanies().find((c) => c.cle === "STAR")!;
    const ex = getAnalysis().societes.find((s) => s.company_id === star.id)!.exercices.at(-1)!;
    expect(d.sujets.find((s) => s.id === star.id)!.v.combine).toEqual([String(ex.annee), Number(ex.ratios.combine) * 100, ex.url_document]);
    expect(d.taux.map((t) => t.code)).toContain("TMM");
    expect(d.sujets[0]!.id).toBe(SECTOR);
  });
  it("textes complets dans les trois langues", () => {
    for (const l of ["ar", "en"] as const) expect(Object.keys(getVisitDict(l)).sort()).toEqual(Object.keys(getVisitDict("fr")).sort());
  });
});
