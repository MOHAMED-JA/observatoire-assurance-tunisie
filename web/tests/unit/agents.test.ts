import { describe, expect, it } from "vitest";
import { GRAND_TUNIS, classBreaks, classFill, classLabels, classOf, valuesFor } from "@/lib/agents";
import type { Agents } from "@/lib/types";
import geo from "@/lib/tunisia-map.json";
import { load } from "./load";

const data = load<Agents>("agents.json");

describe("agents d'assurance par gouvernorat", () => {
  it("le tableau exporté est cohérent avec ses totaux publiés", () => {
    if (data.annee === null) return;
    const all = valuesFor(data.societes!, null);
    expect(Object.values(all).reduce((a, b) => a + b, 0)).toBe(data.total);
    for (const g of data.gouvernorats!) expect(all[g.code] ?? 0).toBe(g.total);
    for (const s of data.societes!) expect(Object.values(s.valeurs).reduce((a, b) => a + b, 0)).toBe(s.total);
    const one = data.societes![0]!;
    expect(valuesFor(data.societes!, one.nom_publie)).toEqual(one.valeurs);
  });

  it("chaque gouvernorat du tableau a un tracé sur la carte", () => {
    const codes = geo.pays.shapes.map((s) => s.code).sort();
    expect(codes).toHaveLength(24);
    if (data.gouvernorats) expect(data.gouvernorats.map((g) => g.code).sort()).toEqual(codes);
    expect(geo.grand_tunis.shapes.map((s) => s.code).sort()).toEqual(GRAND_TUNIS);
  });

  it("classes de la carte", () => {
    const b = classBreaks([0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 314]);
    expect(b.at(-1)).toBe(314);
    expect(b).toEqual([...new Set(b)].sort((x, y) => x - y));
    expect(classOf(0, b)).toBe(0);
    expect(classOf(1, b)).toBe(1);
    expect(classOf(314, b)).toBe(b.length);
    expect(classBreaks([0, 0])).toEqual([]);
    expect(classBreaks([4, 4, 4])).toEqual([4]);
    expect(classLabels([4, 10])).toEqual(["1–4", "5–10"]);
    expect(classLabels([1, 3])).toEqual(["1", "2–3"]);
    expect(classFill(0, 5)).toBe("var(--surface-2)");
    expect(classFill(5, 5)).toContain("100%");
    expect(classFill(1, 1)).toContain("100%");
  });
});

describe("densité d'agents", () => {
  it("agents pour 100 000 habitants, arrondi au dixième", async () => {
    const { density, classLabels } = await import("@/lib/agents");
    expect(density(321, 1_075_306)).toBe(29.9);
    expect(density(0, 1000)).toBe(0);
    expect(density(5, undefined)).toBeNull();
    expect(classLabels([2.4, 5.1, 9], 0.1)).toEqual(["0.1–2.4", "2.5–5.1", "5.2–9"]);
  });
});
