import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { buildPptx, buildXlsx, conformSheetXml, fileName, MIME, type CompanySummary, type ExportContext } from "@/lib/selection-export";

// Données DEMO-TEST : sociétés et chiffres fictifs, uniquement pour vérifier la fabrication des fichiers.
const co = (id: number, cle: string, primes: (number | null)[], ex: boolean): CompanySummary => ({
  id, nom: `DEMO-TEST ${cle}`, cle, logo: null, type: "mixte", cotee: false,
  annee: 2025, primes: primes.at(-1) ?? null, part: 10, rang: id, n: 20, croissance: 0.05, trend: [],
  exercice: ex ? 2024 : null, roe: null, combine: null,
  serie: primes.map((p, i) => ({ annee: 2023 + i, primes: p, part: p === null ? null : p / 10, rang: id, n: 20 })),
  ex: ex ? { annee: 2024, url: "https://example.org/demo.pdf", ratios: { roe: 0.12, combine: 0.95, autonomie: 1.4 } } : null,
});
const sel = [co(1, "ALPHA", [100, 110, 121], true), co(2, "BETA", [50, null, 60], false)];
const ctx: ExportContext = {
  site: "https://example.org/",
  ratios: [
    { code: "roe", fr: "ROE", ar: "مردودية", cible: "≥ 10 %", multiple: false },
    { code: "combine", fr: "Ratio combiné", ar: "النسبة المجمعة", cible: "< 100 %", multiple: false },
    { code: "autonomie", fr: "Autonomie", ar: "الاستقلالية", cible: null, multiple: true },
  ],
  secteur: { "2024": { roe: 0.15, combine: 0.98, autonomie: null } },
  ftusa: [{ annee: 2025, url: "https://example.org/ftusa.pdf", page: 3, rapport: 2025 }],
};
const all = { summary: true, primes: true, ratios: true, perCompany: true };
const unzip = async (b: Blob) => JSZip.loadAsync(await b.arrayBuffer());

describe("export d'une sélection (DEMO-TEST)", () => {
  it("nom de fichier daté par langue", () => {
    expect(fileName("pptx", "fr")).toMatch(/^selection-observatoire-assurance-fr-\d{4}-\d{2}-\d{2}\.pptx$/);
    expect(fileName("xlsx", "ar")).toMatch(/-ar-\d{4}-\d{2}-\d{2}\.xlsx$/);
  });

  it("classeur : feuilles demandées, valeur absente laissée vide", async () => {
    const book = await buildXlsx(sel, ctx, "fr", all);
    expect(book.type).toBe(MIME.xlsx);
    const z = await unzip(book);
    const wb = await z.file("xl/workbook.xml")!.async("string");
    for (const s of ["Synthèse", "Primes par année", "Parts par année", "Ratios", "Sources"]) expect(wb).toContain(s);
    const strings = await z.file("xl/sharedStrings.xml")!.async("string");
    expect(strings).toContain("ALPHA");
    const ar = await unzip(await buildXlsx(sel, ctx, "ar", { ...all, ratios: false }));
    expect(await ar.file("xl/workbook.xml")!.async("string")).not.toContain("Ratios");
  });

  it("classeur conforme au schéma qu'Excel vérifie : ordre des éléments des feuilles, volet figé", async () => {
    // ordre imposé par CT_Worksheet (Office Open XML) pour les éléments utilisés ici
    const ORDER = ["sheetPr", "dimension", "sheetViews", "sheetFormatPr", "cols", "sheetData", "hyperlinks", "pageMargins"];
    for (const locale of ["fr", "ar"] as const) {
      const z = await unzip(await buildXlsx(sel, ctx, locale, all));
      const names = Object.keys(z.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f));
      expect(names).toHaveLength(5);
      for (const n of names) {
        const xml = await z.file(n)!.async("string");
        const body = xml.replace(/^[\s\S]*?<worksheet[^>]*>/, "");
        const top: string[] = [];
        let depth = 0;
        for (const m of body.matchAll(/<(\/?)([a-zA-Z]+)[^>]*?(\/?)>/g)) {
          if (m[1]) { depth--; continue; }
          if (depth === 0 && m[2] !== "worksheet") top.push(m[2]!);
          if (!m[3]) depth++;
        }
        const idx = top.map((t) => ORDER.indexOf(t));
        expect(idx.every((i) => i >= 0), `${n} : ${top.join(", ")}`).toBe(true);
        expect([...idx].sort((a, b) => a - b), `${n} : ${top.join(", ")}`).toEqual(idx);
        expect(xml).not.toContain('activePane="bottomRight"');
        if (locale === "ar") expect(xml).toContain('rightToLeft="1"');
      }
    }
  });

  it("correction d'une feuille : sans dimension, volet bas-gauche pour des lignes figées", () => {
    const xml = '<worksheet><sheetViews><sheetView><pane ySplit="1" xSplit="0" topLeftCell="A2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><dimension ref="A1:B2"/><sheetData/></worksheet>';
    expect(conformSheetXml(xml)).toBe('<worksheet><sheetViews><sheetView><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData/></worksheet>');
    const both = '<pane xSplit="1" ySplit="1" topLeftCell="B2" activePane="bottomRight" state="frozen"/>';
    expect(conformSheetXml(both)).toBe(both);
  });

  it("présentation : diapositives et graphiques natifs, en français et en arabe", async () => {
    for (const locale of ["fr", "ar"] as const) {
      for (const opts of [all, { ...all, perCompany: false }]) {
        const blob = await buildPptx(sel, ctx, locale, opts);
        expect(blob.type).toBe(MIME.pptx); // pas « application/zip »
        const z = await unzip(blob);
        const slides = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
        expect(slides.length).toBeGreaterThanOrEqual(4);
        expect(Object.keys(z.files).some((f) => f.startsWith("ppt/charts/"))).toBe(true);
      }
    }
  });
});
