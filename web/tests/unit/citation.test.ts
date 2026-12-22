import { describe, expect, it } from "vitest";
import { DOI, LICENCE, citeBibtex, citeRis, citeText } from "@/lib/citation";
import { getCiterDict } from "@/lib/i18n-citer";
import { getPlusDict } from "@/lib/i18n-plus";
import { OPEN_FILES } from "@/lib/open-data";

const doc = { title: "Observatoire Assurance Tunisie", url: "https://exemple.test/fr/", version: "2026-12-21" };

describe("citation", () => {
  it("texte : auteur, année, version, adresse et licence", () => {
    expect(citeText(doc, "Version du", "Licence")).toBe(
      "Jaouadi, Mohamed Aziz (2026). Observatoire Assurance Tunisie. Version du 2026-12-21. https://exemple.test/fr/ — DOI 10.5281/zenodo.25507194 — Licence CC BY 4.0.");
  });
  it("BibTeX bien formé", () => {
    const b = citeBibtex(doc);
    expect(b.startsWith("@misc{observatoire_assurance_tunisie_2026,")).toBe(true);
    expect(b).toContain("howpublished = {\\url{https://exemple.test/fr/}}");
    expect(b).toContain(`doi          = {${DOI.id}}`);
    expect(b.trim().endsWith("}")).toBe(true);
  });
  it("RIS : type DATA, fin d'enregistrement", () => {
    const r = citeRis(doc).split("\n");
    expect(r[0]).toBe("TY  - DATA");
    expect(r).toContain("PY  - 2026");
    expect(r).toContain("DO  - 10.5281/zenodo.25507194");
    expect(r.at(-1)).toBe("ER  - ");
    expect(r.join("\n")).toContain(LICENCE.url);
  });
  it("textes anglais complets : mêmes rubriques que le français, aucun mot français hors du nom officiel", () => {
    const { shortFr: _s, longFr: _l, shortAr: _a, longAr: _b, ...press } = getCiterDict("en").press;
    const texts = JSON.stringify([{ ...getCiterDict("en"), press }, OPEN_FILES.map((f) => f.en), getPlusDict("en").openData])
      .replace(/Comité Général des Assurances|L'assurance algérienne en chiffres/g, "");
    expect(texts).not.toMatch(/\b(le|les|des|une|avec|société|année|exercice|compagnie|voir)\b| :/i);
    expect(getCiterDict("en").licence.notCoveredItems).toHaveLength(getCiterDict("fr").licence.notCoveredItems.length);
  });
});
