import { describe, expect, it } from "vitest";
import { hasSplit, splitCells } from "@/lib/result-split";
import type { AnalysisExercise } from "@/lib/types";

// DEMO-TEST : montants fictifs
const ex = (postes: Record<string, string>): AnalysisExercise => ({
  annee: 2025, url_document: "https://example.test/ef.pdf", date_publication: null, date_collecte: null, ratios: {},
  postes: Object.fromEntries(Object.entries(postes).map(([k, v]) => [k, { valeur: v, page: 5 }])),
});

describe("splitCells", () => {
  it("multibranche : vie et non-vie publiées", () => {
    const c = splitCells(ex({ RTNV: "70", RTV: "5", RT: "75", RNT: "-5", RN: "60" }));
    expect(c.RTNV).toEqual({ valeur: "70", page: 5 });
    expect(c.RTV).toEqual({ valeur: "5", page: 5 });
    expect(c.RN).toEqual({ valeur: "60", page: 5 });
  });
  it("vie seule : la non-vie est « non exercée »", () => {
    const c = splitCells(ex({ RTV: "15", RT: "15", RN: "10" }));
    expect(c.RTNV).toBe("none");
    expect(c.RNT).toBeNull();
    expect(hasSplit(ex({ RTV: "15" }))).toBe(true);
  });
  it("ventilation non lue : non disponible", () => {
    const c = splitCells(ex({ RT: "8", RN: "7" }));
    expect(c.RTNV).toBeNull();
    expect(c.RTV).toBeNull();
    expect(hasSplit(ex({ RT: "8" }))).toBe(false);
  });
});
