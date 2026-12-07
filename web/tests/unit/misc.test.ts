import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";
import { fmtDateTime, fmtMonth, newsYear } from "@/lib/format";
import { getDict, isLocale, t } from "@/lib/i18n";
import { companyBranches, latestPeriod, marketYears } from "@/lib/series";
import { cn } from "@/lib/utils";
import { load } from "./load";
import type { Activity, Market } from "@/lib/types";

describe("i18n", () => {
  it("les dictionnaires FR et AR ont exactement les mêmes clés", () => {
    const keys = (o: unknown, p = ""): string[] =>
      typeof o === "object" && o !== null ? Object.entries(o).flatMap(([k, v]) => keys(v, `${p}${k}.`)) : [p];
    expect(keys(getDict("ar")).sort()).toEqual(keys(getDict("fr")).sort());
  });
  it("t remplace les variables et laisse visibles celles qui manquent", () => {
    expect(t("{n} sociétés, {x}", { n: 3 })).toBe("3 sociétés, {x}");
  });
  it("isLocale", () => {
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("en")).toBe(false);
  });
});

describe("toCsv", () => {
  it("BOM, séparateur ; et échappement", () => {
    const csv = toCsv([{ label: "Nom" }, { label: "Valeur", numeric: true }], [
      [{ raw: 'A "B"; C', text: "" }, { raw: 1.5, text: "" }],
      [{ raw: "D", text: "" }, { raw: null, text: "" }],
    ]);
    expect(csv).toBe('﻿Nom;Valeur\r\n"A ""B""; C";1.5\r\nD;');
  });
});

describe("format et séries (cas limites)", () => {
  it("dates absentes ou invalides → null", () => {
    expect(fmtDateTime(null, "fr")).toBeNull();
    expect(fmtDateTime("pas une date", "fr")).toBeNull();
    expect(fmtMonth("pas une date", "ar")).toBeNull();
    expect(fmtDateTime("2026-12-06T05:00:00Z", "fr")).toContain("06/12/2026");
  });
  it("branches, années, dernière période", () => {
    const activity = load<Activity>("activity.json");
    const market = load<Market>("market.json");
    const id = Object.keys(activity.societes)[0]!;
    expect(companyBranches(activity, id, "primes_emises")).not.toContain("total");
    expect(companyBranches(activity, -1, "primes_emises")).toEqual([]);
    expect(latestPeriod([])).toBeNull();
    const years = marketYears(market);
    expect(years).toEqual([...years].sort());
  });
  it("cn fusionne les classes Tailwind", () => {
    expect(cn("px-2", false && "x", "px-4")).toBe("px-4");
  });
});

describe("newsYear", () => {
  it("retient l'exercice le plus récent cité dans le titre", () => {
    expect(newsYear("Rapport annuel 2025 – STAR")).toBe(2025);
    expect(newsYear("CGA – Rapport annuel 2019-2020")).toBe(2020);
  });
  it("vaut 0 sans année, pour trier en dernier", () => {
    expect(newsYear("Rapport annuel (exercice non indiqué) – STAR")).toBe(0);
    expect(newsYear("Tarif 12345")).toBe(0);
  });
});
