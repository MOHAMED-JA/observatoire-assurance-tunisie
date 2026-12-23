import { describe, expect, it } from "vitest";
import { focusable, focusSnapshot, sameFocus, setFocus } from "@/lib/chart-focus";
import { arrowFrom, chartPoints, layoutNotes } from "@/lib/chart-notes";
import { guessGap, guessRange, guessSeries } from "@/lib/chart-guess";
import { getToolsDict } from "@/lib/i18n-tools";

describe("graphiques reliés", () => {
  it("reconnaît le même nom malgré la casse, les accents et le préfixe", () => {
    expect(sameFocus("ASSURANCES BIAT", "Biat")).toBe(true);
    expect(sameFocus("Santé", "SANTE")).toBe(true);
    expect(sameFocus("STAR", "GAT")).toBe(false);
    expect(sameFocus(null, "GAT")).toBe(false);
  });
  it("toucher deux fois le même nom l'enlève", () => {
    setFocus("STAR"); expect(focusSnapshot()).toBe("STAR");
    setFocus("star"); expect(focusSnapshot()).toBeNull();
  });
  it("propose les lignes ou les séries, jamais les années", () => {
    expect(focusable("hbar", ["STAR", "GAT"], [{ name: "Primes" }])).toEqual(["STAR", "GAT"]);
    expect(focusable("hbar", ["2024", "2025"], [{ name: "Primes" }])).toEqual([]);
    expect(focusable("line", ["2024"], [{ name: "A" }, { name: "B" }])).toEqual(["A", "B"]);
  });
});

describe("notes", () => {
  it("ancre au point tracé, cumul compris pour les barres empilées, sans les trous", () => {
    const p = chartPoints([{ name: "Vie", data: [10, null], stack: "m" }, { name: "Non vie", data: [30, 40], stack: "m" }], ["2024", "2025"]);
    expect(p).toEqual([{ x: "2024", series: "Vie", value: 10, at: 10 }, { x: "2024", series: "Non vie", value: 30, at: 40 }, { x: "2025", series: "Non vie", value: 40, at: 40 }]);
  });
  it("garde les bulles dans le cadre et ne les superpose pas", () => {
    const b = layoutNotes([{ px: 5, py: 5, text: "première note assez longue pour deux lignes" }, { px: 12, py: 8, text: "seconde note" }], 340, 280, (s) => s.length * 6);
    for (const n of b) { expect(n.x).toBeGreaterThanOrEqual(0); expect(n.y).toBeGreaterThanOrEqual(0); expect(n.x + n.w).toBeLessThanOrEqual(340); expect(n.y + n.h).toBeLessThanOrEqual(280); }
    const [u, v] = b as [typeof b[0], typeof b[0]];
    expect(u!.x + u!.w <= v!.x || v!.x + v!.w <= u!.x || u!.y + u!.h <= v!.y || v!.y + v!.h <= u!.y).toBe(true);
    expect(arrowFrom(u!)).toEqual({ x: Math.max(u!.x, Math.min(u!.x + u!.w, 5)), y: Math.max(u!.y, Math.min(u!.y + u!.h, 5)) });
  });
});

describe("dessinez la suite", () => {
  const cats = ["2019", "2020", "2021", "2022", "2023", "2024", "2025"];
  it("demande cinq valeurs publiées et écarte les estimations", () => {
    const s = guessSeries("line", cats, [{ name: "A", data: [1, 2, 3, 4, 5, 6, 7] }, { name: "B", data: [1, 2, null, null, 5, 6, null] }, { name: "C", data: [1, 2, 3, 4, 5, 6, 7], estimate: true }]);
    expect(s.map((x) => [x.name, x.hidden])).toEqual([["A", 2]]);
    expect(guessSeries("hbar", cats, [{ name: "A", data: [1, 2, 3, 4, 5] }])).toEqual([]);
  });
  it("le cadre dépend des seules valeurs montrées", () => {
    const [lo, hi] = guessRange([100, 120]);
    expect(lo).toBeLessThan(100); expect(hi).toBeGreaterThan(120);
    expect(guessRange([1, 2])[0]).toBe(0);
  });
  it("mesure l'écart en pourcentage, ou en points pour les taux", () => {
    expect(guessGap([110, 90], [100, 100], false)).toEqual({ gap: 10, relative: true });
    expect(guessGap([12, 9], [10, 10], true)).toEqual({ gap: 1.5, relative: false });
    expect(guessGap([1], [0], false).relative).toBe(false);
  });
  it("textes complets dans les trois langues", () => {
    const k = Object.keys(getToolsDict("fr")).sort();
    for (const l of ["ar", "en"] as const) { expect(Object.keys(getToolsDict(l)).sort()).toEqual(k); expect(Object.values(getToolsDict(l)).every(Boolean)).toBe(true); }
  });
});
