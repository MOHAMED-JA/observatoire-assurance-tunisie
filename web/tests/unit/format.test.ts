import { describe, expect, it } from "vitest";
import { fmtDate, fmtMonth, fmtNumber, fmtPeriod, kToM, parsePeriod, pctChange, periodKey, toNumber } from "@/lib/format";

describe("nombres", () => {
  it("formate en français et en arabe avec chiffres latins", () => {
    expect(fmtNumber("4242.6", "fr", 1)).toBe("4 242,6");
    expect(fmtNumber(7, "ar", 2)).toMatch(/^7[,٫]00$/);
    expect(fmtNumber("7", "ar", 2)).not.toMatch(/[٠-٩]/);
  });
  it("renvoie null pour une valeur absente : l'appelant affiche « non disponible »", () => {
    expect(fmtNumber(null, "fr")).toBeNull();
    expect(fmtNumber("", "fr")).toBeNull();
    expect(toNumber("abc")).toBeNull();
  });
  it("convertit les milliers de dinars en millions", () => {
    expect(kToM("389955")).toBeCloseTo(389.955);
    expect(kToM(null)).toBeNull();
  });
  it("calcule une évolution et refuse une base nulle", () => {
    expect(pctChange(110, 100)).toBeCloseTo(10);
    expect(pctChange(1, 0)).toBeNull();
    expect(pctChange(null, 1)).toBeNull();
  });
});

describe("dates et périodes", () => {
  it("formate une date courte et un mois", () => {
    expect(fmtDate("2026-12-04", "fr")).toBe("04/12/2026");
    expect(fmtMonth("2026-11-01", "fr")).toBe("novembre 2026");
    expect(fmtDate("pas une date", "fr")).toBeNull();
  });
  it("lit les trois formes de période", () => {
    expect(parsePeriod("2026-T3")).toEqual({ annee: 2026, trimestre: 3, kind: "trimestre" });
    expect(parsePeriod("2026-T3-cumul")?.kind).toBe("cumul");
    expect(parsePeriod("2025")?.kind).toBe("annee");
    expect(parsePeriod("T3")).toBeNull();
    expect(fmtPeriod("2026-T3-cumul", "fr")).toBe("Cumul T3 2026");
    expect(fmtPeriod("2026-T3", "ar")).toBe("الثلاثي 3 2026");
  });
  it("trie chronologiquement, l'exercice après son 4e trimestre", () => {
    const sorted = ["2025", "2026-T1", "2025-T4", "2025-T1"].sort((a, b) => periodKey(a) - periodKey(b));
    expect(sorted).toEqual(["2025-T1", "2025-T4", "2025", "2026-T1"]);
  });
});
