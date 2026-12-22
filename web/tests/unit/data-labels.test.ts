// Version anglaise : chaque libellé venu des données publiées a sa traduction (sinon le français s'afficherait).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { concentrationMethod, CONTROLE_EN, DEFINITION_EN, POSTE_EN, RATIO_EN, TAUX_EN } from "@/lib/data-labels";
import { getAutoDict } from "@/lib/i18n-auto";
import { getSanteDict } from "@/lib/i18n-sante";
import { getVieDict } from "@/lib/i18n-vie";
import type { Activity, Analysis, Market } from "@/lib/types";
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
  it("définitions des indicateurs (méthodologie)", () => {
    const codes = [...Object.keys(load<Market>("market.json").series), ...Object.keys(load<Activity>("activity.json").indicateurs),
      ...Object.keys(load<Record<string, unknown>>("rates.json"))].map((k) => k.split(".")[0]!);
    for (const k of new Set(codes)) expect(DEFINITION_EN[k], k).toBeTruthy();
  });
  it("branches : l'anglais reprend les mêmes champs, les mêmes variables et les mêmes nombres que le français", () => {
    const flat = (o: unknown, p = ""): [string, string][] => typeof o === "string" ? [[p, o]]
      : Object.entries(o as object).flatMap(([k, v]) => flat(v, `${p}.${k}`));
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    // nombres sans séparateurs : « 10 000 » = « 10,000 », « 163,7 » = « 163.7 »
    const nums = (s: string) => (s.replace(/(\d)[\s,.](?=\d)/g, "$1").match(/\d+/g) ?? []).sort().join();
    for (const get of [getSanteDict, getAutoDict, getVieDict]) {
      const en = new Map(flat(get("en")));
      const fr = flat(get("fr"));
      expect([...en.keys()].sort()).toEqual(fr.map(([k]) => k).sort());
      for (const [k, v] of fr) {
        expect(vars(en.get(k)!), k).toBe(vars(v));
        expect(nums(en.get(k)!), k).toBe(nums(v));
      }
    }
  });
  it("noms des sources", () => {
    const src = readFileSync(join(__dirname, "..", "..", "components", "source-note.tsx"), "utf-8");
    const lines = src.split("\n").filter((l) => /^ {2}\w+: \{ fr:/.test(l));
    expect(lines.length).toBeGreaterThan(20);
    for (const l of lines) expect(l).toContain(" en: ");
  });
});
