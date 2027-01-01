import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { inkOn, marketMembers, peerSet, prepareBenchmark, valueOf, type Benchmark } from "@/lib/benchmark";
import {
  buildBenchPptx, buildBenchXlsx, buildPlan, consolidated, entiteMarche, exportDict, fileName, fit, fmtCell, heat, palette, techTable, usedDocuments,
} from "@/lib/benchmark-export";
import { charteDe, contraste } from "@/lib/rapport-charte";
import { getRapportDict } from "@/lib/rapport-textes";
import { MIME } from "@/lib/selection-export";
import { load } from "./load";

// Vrais chiffres exportés par le collecteur (benchmark.json) : aucune donnée inventée.
const b: Benchmark = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const bh = b.entites.find((e) => e.id === "c4")!;
const year = 2025;
const unzip = async (x: Blob) => JSZip.loadAsync(await x.arrayBuffer());
const input = (locale: "fr" | "ar" | "en", theme: "sombre" | "clair") => ({
  b, focus: bh, year, mode: "marche", members: marketMembers(b), peerOf: (y: number) => peerSet(b, bh, "marche", y), locale, theme,
  site: `https://example.org/${locale}/benchmark/`,
});

describe("plan des exports", () => {
  it("vision consolidée : groupes à la place de leurs sociétés, dix premières, compagnie choisie incluse", () => {
    const cols = consolidated(b, year, bh);
    expect(cols.some((e) => e.id === "c4")).toBe(true);
    expect(cols.some((e) => e.id === "c11")).toBe(false); // COMAR est dans le groupe COMAR
    expect(cols.some((e) => e.id === "g-comar")).toBe(true);
    expect(cols.some((e) => e.categorie === "reassurance")).toBe(false);
    const comar = b.entites.find((e) => e.id === "c11")!;
    expect(consolidated(b, year, comar).at(-1)!.id).toBe("c11");
  });

  it("comptes techniques : montants en MDT, ratios recalculés", () => {
    const t = techTable(b, consolidated(b, year, bh), bh, year, "auto", "fr");
    const col = t.focusCol!;
    const pe = t.rows[0]!.cells[col]!, rt = t.rows.find((r) => r.label.startsWith("Résultat technique") && !r.ratio)!.cells[col]!;
    expect(pe).toBeCloseTo(bh.annees["2025"]!.v["auto.pe"]! / 1e6, 6);
    expect(t.rows.at(-1)!.cells[col]).toBeCloseTo(rt / pe, 6);
    const g = techTable(b, consolidated(b, year, bh), bh, year, "global", "ar");
    expect(g.rows[0]!.cells[g.focusCol!]).toBeCloseTo(bh.annees["2025"]!.v.CA! / 1e6, 6);
    expect(g.head[0]).toBe("كل الفروع");
  });

  it("tableaux d'évolution : une ligne par société et la référence ; valeurs du collecteur", () => {
    const plan = buildPlan(b, bh, year, "marche", (y) => peerSet(b, bh, "marche", y), "fr");
    expect(plan.tables).toHaveLength(19);
    const sp = plan.tables.find((t) => t.id === "sp_brut")!;
    expect(sp.groups).toHaveLength(8);
    expect(sp.head).toHaveLength(1 + 8 * b.annees.length);
    const row = sp.rows.find((r) => r.focus)!;
    expect(row.cells[b.annees.indexOf(2025)]).toBe(valueOf(bh, "sp_brut.auto", 2025));
    expect(sp.rows.at(-1)!.reference).toBe(true);
    // effectifs (notes des états financiers, CGA en repli) : nombre, évolution, primes par employé ; unités propres à chaque colonne
    const sal = plan.tables.find((t) => t.id === "sal")!;
    expect(sal.na).toBeUndefined();
    const bhRow = sal.rows.find((r) => r.focus)!;
    expect(bhRow.cells[b.annees.indexOf(2024)]).toBe(valueOf(bh, "effectifs", 2024));
    // BH Assurance 2024 : effectif des notes des états financiers (CMF), le rapport du CGA en repli
    expect(Number.isInteger(valueOf(bh, "effectifs", 2024)) && valueOf(bh, "effectifs", 2024)! > 0).toBe(true);
    expect(bhRow.cellFmt![0]).toBe("nb");
    expect(bhRow.cellFmt!.at(-1)).toBe("kdt");
    expect(fmtCell(1735850.5478, "kdt", "fr")).toMatch(/^1\s?736$/);
    expect(fmtCell(115, "nb", "fr")).toBe("115");
    expect(Object.values(plan.sheetOf).every((k) => k >= 1 && k <= 12)).toBe(true);
  });
});

describe("couleurs et formats", () => {
  it("palette : la charte du Word et du PDF, textes lisibles sur chaque fond", () => {
    expect(`#${palette(bh, "clair").brand}`.toLowerCase()).toBe(charteDe(bh).fond.toLowerCase());
    for (const e of [...b.entites, entiteMarche("fr")]) for (const th of ["clair", "sombre"] as const) {
      const p = palette(e, th), paires = [[p.brand, p.bg], [p.ink, p.surface], [p.ink2, p.bg], [p.ink2, p.zebra], [p.ink, p.zebra], [p.ink, p.brandSoft], [p.headInk, p.head], [p.refInk, p.ref],
        [p.brandInk, p.brand], [p.focusHeadInk, p.focusHead], [p.heatInk, p.good], [p.heatInk, p.mid], [p.heatInk, p.bad]];
      for (const [x, y] of paires) expect(contraste(`#${x}`, `#${y}`), `${e.nom} ${th} ${x}/${y}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(inkOn("#FFFFFF")).toBe("#0b1630");
    expect(inkOn("#072343")).toBe("#ffffff");
  });
  it("palette : deuxième couleur du logo (bleu et rouge de BH), sinon la première", () => {
    expect(bh.couleur.secondaire).toBeDefined();
    expect(`#${palette(bh, "clair").brand2}`.toLowerCase()).toBe(charteDe(bh).accent.toLowerCase());
    expect(palette(bh, "sombre").brand2).toBe(palette(bh, "clair").brand2);
    expect(palette(bh, "clair").brand2).not.toBe(palette(bh, "clair").brand);
  });
  it("échelle de couleur : meilleur en vert selon le sens, rien sans sens ni avec moins de trois valeurs", () => {
    const p = palette(bh, "clair");
    expect(heat([0.5, 0.7, 0.9], 0, "down", p)).toBe(p.good);
    expect(heat([0.5, 0.7, 0.9], 0, "up", p)).toBe(p.bad);
    expect(heat([0.5, 0.7, 0.9], 0, null, p)).toBeNull();
    expect(heat([0.5, null], 0, "up", p)).toBeNull();
    expect(heat([0.5, 0.5, 0.5], 0, "up", p)).toBeNull();
  });
  it("logo placé sans déformation, centré dans sa boîte", () => {
    expect(fit(2, { x: 0, y: 0, w: 2, h: 2 })).toEqual({ x: 0, y: 0.5, w: 2, h: 1 });
    expect(fit(0.5, { x: 0, y: 0, w: 2, h: 2 })).toEqual({ x: 0.5, y: 0, w: 1, h: 2 });
  });
  it("formats et nom de fichier", () => {
    expect(fmtCell(null, "pct", "fr")).toBe("ND");
    expect(fmtCell(null, "pct", "ar")).toBe(exportDict("ar").na);
    expect(fmtCell(0.256, "pct", "fr", 1)).toMatch(/^25,6\s%$/);
    expect(fmtCell(1.5, "x", "fr")).toMatch(/^1,50 x$/);
    expect(fmtCell(208.711, "mdt", "fr")).toMatch(/^208,71$/);
    expect(fmtCell(3, "rank", "fr")).toBe("3");
    expect(fileName("pptx", bh, 2025, "ar", "clair")).toBe(`benchmark-${bh.cle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-2025-ar-clair.pptx`);
    expect(fileName("xlsx", bh, 2025, "en", "sombre")).toMatch(/-2025-en-dark\.xlsx$/);
    expect(usedDocuments(b, [bh], 2025).every((u) => u.startsWith("https://"))).toBe(true);
  });
});

describe("fichiers", () => {
  it("classeur : feuilles au plan du fichier de référence, thème et langue", async () => {
    for (const [locale, theme] of [["fr", "sombre"], ["ar", "clair"], ["en", "clair"]] as const) {
      const book = await buildBenchXlsx(input(locale, theme));
      expect(book.type).toBe(MIME.xlsx);
      const z = await unzip(book);
      const wb = await z.file("xl/workbook.xml")!.async("string");
      const names = [...wb.matchAll(/<sheet [^>]*?name="([^"]*)"/g)].map((m) => m[1]!.replace(/&amp;/g, "&").replace(/&apos;|&#39;/g, "'"));
      const f = getRapportDict(locale).feuilles, plan = exportDict(locale).sheets.map((s) => s.slice(0, 31)), an = [...b.annees].reverse();
      // l'analyse d'abord, puis le plan de référence ; tous les ratios et montants publiés avant les points d'attention
      expect(names).toEqual([getRapportDict(locale).couv.feuille, f.analyse, ...plan.slice(0, 13), ...an.map((y) => `${f.ratios} ${y}`), ...an.slice(0, 2).map((y) => `${f.montants} ${y}`), ...plan.slice(13)]);
      const strings = await z.file("xl/sharedStrings.xml")!.async("string");
      expect(strings).toContain(bh.nom);
      const styles = await z.file("xl/styles.xml")!.async("string");
      expect(styles).toContain(palette(bh, theme).brand);
      expect(styles).toContain(palette(bh, theme).brand2);
      if (locale === "ar") expect(await z.file("xl/worksheets/sheet1.xml")!.async("string")).toContain('rightToLeft="1"');
      expect(styles.includes('readingOrder="2"')).toBe(locale === "ar");
      // une seule page imprimée pour la couverture, les autres feuilles sur la largeur ; onglets à la couleur de la marque
      const s1 = await z.file("xl/worksheets/sheet1.xml")!.async("string"), s2 = await z.file("xl/worksheets/sheet2.xml")!.async("string");
      expect([s1.includes('fitToHeight="1"'), s2.includes('fitToHeight="0"')]).toEqual([true, true]);
      expect(s2).toContain(`<tabColor rgb="FF${palette(bh, "clair").brand}"/>`);
      expect(s1).toContain("HYPERLINK(");
    }
  }, 30000);

  it("présentation : rapport puis tableaux de référence, couleur de la compagnie, points d'attention", async () => {
    for (const [locale, theme] of [["fr", "sombre"], ["ar", "clair"], ["en", "clair"]] as const) {
      const deck = await buildBenchPptx({ ...input(locale, theme), logoUrl: null });
      expect(deck.type).toBe(MIME.pptx);
      const z = await unzip(deck);
      const slides = Object.keys(z.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
      expect(slides.length).toBeGreaterThan(35);
      const s3 = await z.file("ppt/slides/slide3.xml")!.async("string");
      expect(s3).toContain(palette(bh, theme).brand);
      expect(s3).toContain(palette(bh, theme).brand2);
      expect(await z.file("ppt/slides/slide1.xml")!.async("string")).toContain(palette(bh, theme).brand2);
      // arabe : chaque paragraphe est déclaré de droite à gauche, sinon les phrases avec chiffres se lisent à l'envers
      if (locale === "ar") for (const pp of s3.match(/<a:p>.*?<\/a:p>/gs)!.filter((m) => /[\u0600-\u06ff]/.test(m))) expect(pp).toContain('rtl="1"');
      const s22 = await z.file(`ppt/slides/slide${slides.length - 1}.xml`)!.async("string");
      expect(s22).toContain(exportDict(locale).strengths);
      const charts = Object.keys(z.files).filter((f) => /^ppt\/charts\/chart\d+\.xml$/.test(f));
      expect(charts.length).toBeGreaterThan(3);
    }
  }, 30000);

  it("anglais : mêmes textes et nombres que le français, aucun texte français dans les fichiers", async () => {
    const [fr, en] = [exportDict("fr"), exportDict("en")];
    const nums = (x: string) => (x.replace("4,5", "4.5").match(/\d+(?:\.\d+)?/g) ?? []).join(" ");
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    expect(en.sheets).toHaveLength(fr.sheets.length);
    expect(new Set(en.sheets.map((x) => x.slice(0, 31))).size).toBe(en.sheets.length);
    expect(en.sheets.every((x) => x.length <= 31 && !/[\\/?*[\]:]/.test(x))).toBe(true);
    expect(en.methodItems.map(nums)).toEqual(fr.methodItems.map(nums));
    expect(fmtCell(0.256, "pct", "en", 1)).toBe("25.6%");
    expect(fmtCell(null, "pct", "en")).toBe("n/d");
    const french = /\b(?:le|les|des|du|une|avec|par|société|exercice|compagnie|branche|taux|résultat|mille|MDT|ND)\b/i;
    const texts = (xml: string, tag: string) => [...xml.matchAll(new RegExp(`<${tag}(?: [^>]*)?>([^<]*)</${tag}>`, "g"))].map((m) => m[1]!).filter((x) => !/https?:|\.pdf|\.tn\//.test(x));
    const deck = await unzip(await buildBenchPptx({ ...input("en", "clair"), logoUrl: null }));
    const book = await unzip(await buildBenchXlsx(input("en", "sombre")));
    const names = new Set(b.entites.map((e) => e.nom));
    const all: string[] = texts(await book.file("xl/sharedStrings.xml")!.async("string"), "t");
    for (const f of Object.keys(deck.files).filter((x) => /^ppt\/(?:slides\/slide|charts\/chart)\d+\.xml$/.test(x))) {
      const xml = await deck.file(f)!.async("string");
      all.push(...texts(xml, "a:t"), ...texts(xml, "c:v"));
    }
    expect(all.length).toBeGreaterThan(500);
    expect([...new Set(all.filter((x) => !names.has(x.replace(/&amp;/g, "&")) && french.test(x)))]).toEqual([]);
  }, 30000);
});

it("Toutes les compagnies : la ligne de référence porte la moyenne du marché, jamais « ND »", async () => {
  const z = await unzip(await buildBenchXlsx({ ...input("fr", "clair"), focus: entiteMarche("fr"), peerOf: () => [] }));
  const textes = [...(await z.file("xl/sharedStrings.xml")!.async("string")).matchAll(/<si>(.*?)<\/si>/gs)].map((m) => m[1]!.replace(/<[^>]+>/g, ""));
  const ref = textes.findIndex((s) => s.startsWith("Référence : "));
  expect(ref).toBeGreaterThan(-1);
  expect(await z.file("xl/worksheets/sheet1.xml")!.async("string")).toMatch(/fitToPage="1".*<pageSetup [^>]*landscape[^>]*\/><\/worksheet>$/s);
  let lignes = 0;
  for (const f of Object.keys(z.files).filter((n) => /worksheets\/sheet\d+\.xml$/.test(n))) {
    for (const [, l] of (await z.file(f)!.async("string")).matchAll(/<row[^>]*>(.*?)<\/row>/gs)) {
      if (!new RegExp(`t="s"[^>]*><v>${ref}</v>`).test(l!.split("</c>")[0]!)) continue;
      const nombres = [...l!.matchAll(/<c [^>]*?(t="s")?[^>]*><v>/g)].filter((m) => !m[0].includes('t="s"')).length;
      if (l!.split("<v>").length > 4) { lignes++; expect(nombres, f).toBeGreaterThan(3); }
    }
  }
  expect(lignes).toBeGreaterThan(5);
});
