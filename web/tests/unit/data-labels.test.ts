// Version anglaise : chaque libellé venu des données publiées a sa traduction (sinon le français s'afficherait).
import { getMarocDict } from "@/lib/i18n-maroc";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isTranslated, measureLabel, concentrationMethod, CONTROLE_EN, DEFINITION_EN, POSTE_EN, RATIO_EN, BOURSE_EN, SOURCES_EN, TAUX_EN } from "@/lib/data-labels";
import { getAutoDict } from "@/lib/i18n-auto";
import type { Benchmark } from "@/lib/benchmark";
import { getBenchDict, NOTES_AR } from "@/lib/i18n-benchmark";
import { benchLabelEn, NOTES_EN, SOLV_EN } from "@/lib/i18n-benchmark-en";
import { getIntermediairesDict } from "@/lib/i18n-intermediaires";
import { getSanteDict } from "@/lib/i18n-sante";
import { getVieDict } from "@/lib/i18n-vie";
import type { Activity, Analysis, Company, Market } from "@/lib/types";
import { load } from "./load";
import { GLOSSAIRE } from "@/lib/apprendre";
import { PROVISIONS } from "@/lib/code-provisions";
import { PROVISIONS_EN } from "@/lib/code-provisions-en";
import { buildLongData } from "@/lib/long-data";
import { getApprendreDict } from "@/lib/i18n-apprendre";
import { getCalendrierDict } from "@/lib/i18n-calendrier";
import { getCityDict } from "@/lib/i18n-ville";
import { getCodeDict } from "@/lib/i18n-code";
import { getDuelDict } from "@/lib/i18n-duel";
import { getGalaxyDict } from "@/lib/i18n-galaxie";
import { getGrapheDict } from "@/lib/i18n-graphe";
import { getLfDict } from "@/lib/i18n-lf";
import { getLot3Dict } from "@/lib/i18n-lot3";
import { getLot4Dict } from "@/lib/i18n-lot4";
import { getMillesimesDict } from "@/lib/i18n-millesimes";
import { getProjectionsDict } from "@/lib/i18n-projections";
import { getSalleDict } from "@/lib/i18n-salle";
import { getTempsDict } from "@/lib/i18n-temps";
import { getVersionsDict } from "@/lib/i18n-versions";
import { getVideoDict } from "@/lib/i18n-video";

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
  it("séries, thèmes réglementaires, catégories des lois de finances et mesures : tout est traduit", () => {
    const names: string[] = [
      ...Object.values(load<Market>("market.json").series).map((x) => x.libelle_fr),
      ...Object.values(load<Activity>("activity.json").indicateurs).map((x) => x.libelle_fr),
      ...load<{ indicateurs: { fr: string }[] }>("millesimes.json").indicateurs.map((x) => x.fr),
      ...Object.values(load<{ themes: Record<string, { fr: string }> }>("reglementation.json").themes).map((x) => x.fr),
      ...Object.values(load<{ categories: Record<string, { fr: string }> }>("lois_finances.json").categories).map((x) => x.fr),
    ];
    expect([...new Set(names)].filter((x) => !isTranslated(x) && x !== "Commissions – Total")).toEqual([]); // même mot en anglais
    const d = buildLongData(load<Market>("market.json"), load<Analysis>("analyse.json"), load<Activity>("activity.json"), load<Company[]>("companies.json"), "");
    expect(d.mesures.filter((m) => measureLabel(m, "en") === m.fr && !["ROE", "ROA", "Commissions – Total"].includes(m.fr)).map((m) => m.fr)).toEqual([]);
  });
  it("glossaire et fiches du code des assurances : traduits, avec les mêmes nombres", () => {
    for (const g of GLOSSAIRE) {
      expect(g.terme.en && g.def.en, g.id).toBeTruthy();
      expect(nums(g.def.en), g.id).toBe(nums(g.def.fr));
      expect(!!g.formule?.en, g.id).toBe(!!g.formule);
    }
    expect(Object.keys(PROVISIONS_EN).sort()).toEqual(PROVISIONS.map((p) => p.num).sort());
    for (const p of PROVISIONS) expect(PROVISIONS_EN[p.num]!.delais?.length ?? 0, p.num).toBe(p.delais?.length ?? 0);
  });
  it("rubriques récentes : mêmes champs et mêmes variables qu'en français", () => {
    const flat = (o: unknown, p = ""): [string, string][] => typeof o === "string" ? [[p, o]]
      : o && typeof o === "object" ? Object.entries(o).flatMap(([k, v]) => flat(v, `${p}.${k}`)) : [];
    const vars = (s: string) => [...new Set(s.replace("{q}", "{o}").match(/\{\w+\}/g) ?? [])].sort().join();
    for (const get of [getApprendreDict, getCalendrierDict, getCityDict, getCodeDict, getDuelDict, getGalaxyDict, getGrapheDict, getLfDict, getLot3Dict, getLot4Dict,
      getMillesimesDict, getProjectionsDict, getSalleDict, getTempsDict, getVersionsDict, getVideoDict]) {
      const en = new Map(flat(get("en"))), fr = flat(get("fr"));
      for (const [k, v] of fr) {
        expect(en.has(k), `${get.name} ${k}`).toBe(true);
        expect(vars(en.get(k)!), `${get.name} ${k}`).toBe(vars(v));
      }
    }
  });
});
