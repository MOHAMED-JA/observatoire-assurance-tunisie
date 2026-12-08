import { describe, expect, it } from "vitest";
import { meetsTarget } from "@/lib/analysis";
import { defaultYear, ecarts, favorable, regression, roeAttribution, summarize } from "@/lib/analysis-tools";
import type { AnalysisExercise } from "@/lib/types";

// DEMO-TEST : exercices fictifs, uniquement pour vérifier les calculs
const ex = (annee: number, postes: Record<string, number>, ratios: Record<string, number> = {}): AnalysisExercise => ({
  annee, url_document: "https://demo.test/x.pdf", date_publication: null, date_collecte: null,
  postes: Object.fromEntries(Object.entries(postes).map(([k, v]) => [k, { valeur: String(v), page: 1 }])),
  ratios: Object.fromEntries(Object.entries(ratios).map(([k, v]) => [k, String(v)])),
});

describe("objectifs exprimés en multiple", () => {
  it("< 3 x", () => {
    expect(meetsTarget("< 3 x", "2.4")).toBe(true);
    expect(meetsTarget("< 3 x", "4.38")).toBe(false);
    expect(meetsTarget("> 100 %", 1.2)).toBe(true);
  });
});

describe("statistiques du secteur", () => {
  it("moyenne, médiane (nombre pair et impair), min, max ; valeurs manquantes ignorées", () => {
    expect(summarize([3, 1, null, 2])).toEqual({ n: 3, moyenne: 2, mediane: 2, min: 1, max: 3 });
    expect(summarize([4, 1, 3, 2])?.mediane).toBe(2.5);
    expect(summarize([null, undefined])).toBeNull();
  });
  it("droite de tendance et R²", () => {
    const r = regression([{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 5 }])!;
    expect(r.pente).toBeCloseTo(2);
    expect(r.ordonnee).toBeCloseTo(1);
    expect(r.r2).toBeCloseTo(1);
    expect(regression([{ x: 1, y: 1 }, { x: 2, y: 2 }])).toBeNull();        // moins de 3 points
    expect(regression([{ x: 1, y: 1 }, { x: 1, y: 2 }, { x: 1, y: 3 }])).toBeNull(); // x constant
  });
  it("exercice par défaut : le plus récent suffisamment couvert", () => {
    expect(defaultYear([{ annee: 2024, n: 15 }, { annee: 2025, n: 16 }])).toBe(2025);
    expect(defaultYear([{ annee: 2024, n: 15 }, { annee: 2025, n: 3 }])).toBe(2024);
    expect(defaultYear([])).toBeUndefined();
  });
});

describe("DuPont et écarts", () => {
  it("la variation du ROE est exactement la somme des deux effets", () => {
    const a = roeAttribution(ex(2024, {}, { taux_profit: 0.1, rotation_cp: 2 }), ex(2025, {}, { taux_profit: 0.12, rotation_cp: 1.5 }))!;
    expect(a.ecart).toBeCloseTo(0.12 * 1.5 - 0.1 * 2);
    expect(a.effetProfit).toBeCloseTo(0.02 * 2);
    expect(a.effetRotation).toBeCloseTo(0.12 * -0.5);
    expect(roeAttribution(undefined, ex(2025, {}))).toBeNull();
  });
  it("écart volume / taux des sinistres : somme exacte, lecture selon l'effet taux", () => {
    const lines = ecarts(ex(2024, { PA: 100, CS: 70, CA: 105 }), ex(2025, { PA: 120, CS: 78, CA: 125 }));
    const cs = lines.find((l) => l.code === "CS")!;
    expect(cs.ecart).toBe(8);
    expect(cs.volume).toBeCloseTo(20 * 0.7);                 // 14 : plus de primes, donc plus de sinistres
    expect(cs.taux).toBeCloseTo(120 * (0.65 - 0.7));          // −6 : S/P en baisse
    expect(cs.volume! + cs.taux!).toBeCloseTo(cs.ecart!);
    expect(cs.favorable).toBe(true);                          // sinistralité en baisse, malgré la hausse du coût
    const ca = lines.find((l) => l.code === "CA")!;
    expect(ca.favorable).toBe(true);
    expect(ca.volume).toBeNull();
    const rn = lines.find((l) => l.code === "RN")!;
    expect(rn.ecart).toBeNull();                              // poste non lu : pas d'écart inventé
  });
  it("sens favorable d'un écart de ratio", () => {
    expect(favorable("sp", "< 75 %", -0.02)).toBe(true);
    expect(favorable("roe", "> 9 %", -0.01)).toBe(false);
    expect(favorable("croissance", null, 0.05)).toBe(true);
    expect(favorable("levier_plac", null, 0.3)).toBeNull();
  });
});

describe("mise en forme des écarts", async () => {
  const { fmtDelta, fmtMDTSigned, fmtPctSigned } = await import("@/lib/analysis");
  const sp = (s: string | null) => s?.replace(/[  ]/g, " ");
  it("points, multiples, montants et variations signés", () => {
    expect(sp(fmtDelta("roe", 0.0123, "fr"))).toBe("+1,2 pt");
    expect(sp(fmtDelta("sp", -0.05, "fr"))).toBe("−5,0 pt");
    expect(sp(fmtDelta("pt_cp", 0.25, "fr"))).toBe("+0,25 x");
    expect(sp(fmtMDTSigned(-12_400_000, "fr"))).toBe("−12,4");
    expect(sp(fmtPctSigned(0.045, "fr"))).toBe("+4,5 %");
    expect(fmtDelta("roe", null, "fr")).toBeNull();
    expect(sp(fmtDelta("roe", 0, "fr"))).toBe("0,0 pt");
  });
});

describe("taux de cession (indicateurs d'activité)", async () => {
  const { cessionRates } = await import("@/lib/analysis-tools");
  it("année complète seulement, document et page d'origine, agrégat à partir de trois sociétés", () => {
    const docs = [{ url: "https://demo.test/t4.pdf", date_publication: null, date_collecte: "", source_id: "cmf_indic_trim" }];
    const soc = (em: string, ced: string) => ({ indicateurs: {
      "primes_emises.total": [["2025", em, 0, 2], ["2025-T1", "1", 0, 2]] as [string, string, number, number | null][],
      "primes_cedees.total": [["2025", ced, 0, 3], ["2025-T1", "9", 0, 3]] as [string, string, number, number | null][],
    } });
    const act = { format_point: [], periodes: "", indicateurs: {}, documents: docs, societes: { 1: soc("100", "20"), 2: soc("200", "10"), 3: soc("100", "0") } };
    const r = cessionRates(act);
    expect(r.societes[1]![2025]).toEqual({ taux: 0.2, url: "https://demo.test/t4.pdf", page: 3 });
    expect(r.societes[1]![2025 - 1]).toBeUndefined();
    expect(r.secteur[2025]).toEqual({ taux: 30 / 400, n: 3 });
  });
});
