// Version anglaise : chaque libellé venu des données publiées a sa traduction (sinon le français s'afficherait).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { concentrationMethod, CONTROLE_EN, POSTE_EN, RATIO_EN, TAUX_EN } from "@/lib/data-labels";
import type { Analysis, Market } from "@/lib/types";
import { load } from "./load";

describe("libellés anglais des données", () => {
  it("ratios, postes, contrôles et taux publiés", () => {
    const a = load<Analysis>("analyse.json");
    for (const r of a.ratios) expect(RATIO_EN[r.code], r.code).toBeTruthy();
    for (const k of Object.keys(a.postes)) expect(POSTE_EN[k], k).toBeTruthy();
    expect(a.controles?.length).toBeGreaterThan(0);
    for (const c of a.controles ?? []) expect(CONTROLE_EN[c.code], c.code).toBeTruthy();
    for (const k of Object.keys(load<Record<string, unknown>>("rates.json"))) expect(TAUX_EN[k], k).toBeTruthy();
  });
  it("méthode des parts de marché : traduite ; phrase inconnue gardée en français", () => {
    expect(concentrationMethod(load<Market>("market.json").concentration.methode, "en").lang).toBe("en");
    expect(concentrationMethod("autre phrase (DEMO-TEST)", "en")).toEqual({ text: "autre phrase (DEMO-TEST)", lang: "fr" });
  });
  it("noms des sources", () => {
    const src = readFileSync(join(__dirname, "..", "..", "components", "source-note.tsx"), "utf-8");
    const lines = src.split("\n").filter((l) => /^ {2}\w+: \{ fr:/.test(l));
    expect(lines.length).toBeGreaterThan(20);
    for (const l of lines) expect(l).toContain(" en: ");
  });
});
