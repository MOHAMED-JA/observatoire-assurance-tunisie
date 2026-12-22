import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { OG_KEYS, languageUrls, ogImage, shareMeta } from "@/lib/seo";
import { localeHref, stripLocale } from "@/lib/nav";
import { coverage, ldJson } from "@/lib/jsonld";
import type { Market } from "@/lib/types";

describe("référencement", () => {
  it("chaque rubrique a son image d'aperçu dans les deux langues", () => {
    for (const k of OG_KEYS) for (const l of ["fr", "ar"] as const) {
      const file = ogImage(k, l).url.split("/og/")[1]!;
      expect(existsSync(join(__dirname, "..", "..", "public", "og", file)), file).toBe(true);
    }
  });
  it("anglais : image, langues et adresses seulement pour les pages traduites", () => {
    for (const k of ["market", "companies", "compare", "analysis", "motor", "life", "health", "benchmark", "agents", "rates", "stock", "method", "sources", "legal"] as const) {
      expect(existsSync(join(__dirname, "..", "..", "public", "og", ogImage(k, "en").url.split("/og/")[1]!)), k).toBe(true);
    }
    expect(languageUrls("marche/")).toHaveProperty("en");
    expect(languageUrls("sante/")).toHaveProperty("en");
    expect(languageUrls("reglementation/")).not.toHaveProperty("en");
    expect(localeHref("en", "compagnies/5/")).toBe("/en/compagnies/5/");
    expect(localeHref("en", "compagnies/5/fiche/")).toBe("/fr/compagnies/5/fiche/");
    expect(localeHref("en", "reglementation/code-assurances/")).toBe("/fr/reglementation/code-assurances/");
    expect(localeHref("ar", "sante/")).toBe("/ar/sante/");
    expect(stripLocale("/observatoire/en/marche/")).toBe("marche/");
  });
  it("adresse canonique et version dans l'autre langue", () => {
    const m = shareMeta("ar", "T", "D", "sante/");
    expect(m.alternates?.canonical).toMatch(/\/ar\/sante\/$/);
    expect(languageUrls("sante/")["x-default"]).toMatch(/\/fr\/sante\/$/);
    expect(shareMeta("fr", "T", "D").alternates).toBeUndefined();
  });
  it("période couverte et JSON-LD sans fermeture de balise (DEMO-TEST)", () => {
    const m = { series: { x: { serie: [{ periode: "2021" }, { periode: "2024-T2" }] } }, secteur: { primes_totales_md: [{ annee: 2003 }] } } as unknown as Market;
    expect(coverage(m)).toBe("2003/2024");
    expect(ldJson({ a: "</script>" })).not.toContain("</script>");
  });
});
