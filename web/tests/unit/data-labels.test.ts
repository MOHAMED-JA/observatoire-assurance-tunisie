// Version anglaise : chaque libellé venu des données publiées a sa traduction (sinon le français s'afficherait).
import { getMarocDict } from "@/lib/i18n-maroc";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { concentrationMethod, CONTROLE_EN, DEFINITION_EN, POSTE_EN, RATIO_EN, BOURSE_EN, SOURCES_EN, TAUX_EN } from "@/lib/data-labels";
import { getAutoDict } from "@/lib/i18n-auto";
import type { Benchmark } from "@/lib/benchmark";
import { getBenchDict, NOTES_AR } from "@/lib/i18n-benchmark";
import { benchLabelEn, NOTES_EN, SOLV_EN } from "@/lib/i18n-benchmark-en";
import { getIntermediairesDict } from "@/lib/i18n-intermediaires";
import { getSanteDict } from "@/lib/i18n-sante";
import { getVieDict } from "@/lib/i18n-vie";
import type { Activity, Analysis, Market } from "@/lib/types";
import { load } from "./load";

// nombres sans séparateurs : « 10 000 » = « 10,000 », « 163,7 » = « 163.7 »
const nums = (s: string) => (s.replace(/(\d)[\s,.](?=\d)/g, "$1").match(/\d+/g) ?? []).sort().join();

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
  it("benchmark : indicateurs, notes (arabe et anglais) et méthode de solvabilité ; noms des sources", () => {
    const b = load<Benchmark>("benchmark.json");
    for (const i of b.indicateurs) {
      expect(benchLabelEn(i), i.code).toBeTruthy();
      if (i.note) { expect(NOTES_AR[i.note], i.note).toBeTruthy(); expect(NOTES_EN[i.note], i.note).toBeTruthy(); }
    }
    expect(SOLV_EN.length).toBe(b.solvabilite_methode.fr.length);
    b.solvabilite_methode.fr.forEach((x, k) => expect(nums(SOLV_EN[k]!)).toBe(nums(x)));
    for (const s of load<{ id: string }[]>("sources.json")) expect(SOURCES_EN[s.id], s.id).toBeTruthy();
  });
  it("Bourse et taux : chaque libellé publié est traduit", () => {
    for (const k of Object.keys(load<{ bourse_items: Record<string, unknown> }>("analyse.json").bourse_items)) expect(BOURSE_EN[k], k).toBeTruthy();
    for (const k of ["TAUX_DIRECTEUR", "TMM", "TM_JOUR", "IPC_GLISSEMENT", "IPC_MENSUEL", "FX_EUR", "FX_USD"]) expect(TAUX_EN[k], k).toBeTruthy();
  });
  it("textes : l'anglais reprend les mêmes champs, les mêmes variables et les mêmes nombres que le français", () => {
    const flat = (o: unknown, p = ""): [string, string][] => typeof o === "string" ? [[p, o]]
      : Object.entries(o as object).flatMap(([k, v]) => flat(v, `${p}.${k}`));
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    for (const get of [getSanteDict, getAutoDict, getVieDict, getBenchDict, getIntermediairesDict]) {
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

describe("page Tunisie, Maroc et Algérie en anglais", () => {
  it("mêmes nombres et mêmes variables que le français", () => {
    const flat = (o: unknown, k = ""): [string, string][] => (typeof o === "string" ? [[k, o]] : Object.entries(o as object).flatMap(([x, v]) => flat(v, `${k}.${x}`)));
    const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
    const nums = (s: string) => (s.replace(/(\d)[ \u00a0\u202f,](?=\d{3})/g, "$1").replace(/(\d),(\d)/g, "$1.$2").match(/\d+(?:\.\d+)?/g) ?? []).sort().join();
    const en = new Map(flat(getMarocDict("en")));
    const bad = flat(getMarocDict("fr")).filter(([k, s]) => vars(en.get(k) ?? "") !== vars(s) || nums(en.get(k) ?? "") !== nums(s)).map(([k]) => k);
    expect(bad).toEqual([]);
  });
});
