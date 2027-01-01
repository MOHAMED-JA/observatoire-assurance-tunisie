import JSZip from "jszip";
import { charteDe, contraste, svgCouverture } from "@/lib/rapport-charte";
import { describe, expect, it } from "vitest";
import { marketMembers, peerSet, prepareBenchmark, valueOf, type Benchmark } from "@/lib/benchmark";
import { entiteMarche, nombreDe, rapportDe, TOUTES } from "@/lib/benchmark-export";
import { couper, svgGraphique, TEINTES } from "@/lib/rapport-graphiques";
import type { Bloc, Rapport } from "@/lib/rapport";
import { construireWord } from "@/lib/rapport-word";
import { load } from "./load";

// Vrais chiffres exportés par le collecteur (benchmark.json) : aucune donnée inventée.
const b: Benchmark = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const LOCALES = ["fr", "ar", "en"] as const;
type L = (typeof LOCALES)[number];
const rapport = (id: string | null, locale: L, year = 2025): Rapport => {
  const e = b.entites.find((x) => x.id === id);
  return rapportDe({ b, focus: e ?? entiteMarche(locale), year, mode: "marche", peerOf: (y) => (e ? peerSet(b, e, "marche", y) : []), locale, site: `https://example.org/${locale}/benchmark/` });
};
const textes = (r: Rapport) => [r.titre, r.sousTitre, r.mention, r.avertissement, ...r.blocs.flatMap((z: Bloc) => (z.g === "tableau" ? [z.titre ?? "", ...z.tete, ...z.lignes.flatMap((l) => l.c)]
  : z.g === "graphique" ? [z.titre, ...z.graph.etiquettes, ...(z.graph.type === "barres" ? z.graph.series.flatMap((s) => [s.nom, ...s.textes]) : z.graph.textes)] : [z.x]))];

describe("rapport d'analyse", () => {
  it("toutes les compagnies, tous les exercices, trois langues : aucun texte cassé, lignes complètes", () => {
    for (const locale of LOCALES) for (const e of [null, ...b.entites]) for (const y of locale === "fr" ? Object.keys(e?.annees ?? { 2022: 0, 2025: 0 }).map(Number).filter((n) => b.annees.includes(n)) : [2025]) {
      const r = rapport(e?.id ?? null, locale, y), tout = textes(r).join("\n");
      expect(tout, `${e?.id} ${locale} ${y}`).not.toMatch(/undefined|NaN|Infinity|null|\{\w+\}/);
      for (const z of r.blocs) if (z.g === "tableau") for (const l of z.lignes) expect(l.c).toHaveLength(z.tete.length);
      const ancres = r.blocs.flatMap((z) => (z.g === "h1" ? [z.id] : []));
      expect(new Set(ancres).size).toBe(ancres.length);
      expect(ancres.every(Boolean)).toBe(true);
    }
  }, 60_000);

  it("les chiffres du rapport sont ceux de la page", () => {
    const bh = b.entites.find((e) => e.id === "c4")!, v = valueOf(bh, "sp_brut.auto", 2025)!;
    const attendu = `${(v * 100).toFixed(1).replace(".", ",")}`;
    expect(textes(rapport("c4", "fr")).some((s) => s.includes(attendu))).toBe(true);
  });

  it("nombreDe : les cases chiffrées restent des nombres dans Excel", () => {
    expect(nombreDe("−3,2 %", "fr")).toEqual({ v: -0.032, format: "0.0%" });
    expect(nombreDe("1 234,5", "fr")!.v).toBe(1234.5);
    expect(nombreDe("1,234.5", "en")!.v).toBe(1234.5);
    expect(nombreDe("+2,1 pt", "fr")!.v).toBe(2.1);
    expect(nombreDe("3 / 23", "fr")).toBeNull();
    expect(nombreDe("s. o.", "fr")).toBeNull();
  });

  it("graphiques : SVG bien formé, miroir en arabe", () => {
    for (const l of LOCALES) for (const z of rapport("c5", l).blocs) if (z.g === "graphique") {
      const svg = svgGraphique(z.graph, z.titre, { ...TEINTES, marque: "#0a5" }, l === "ar");
      expect(svg).not.toMatch(/NaN|undefined/);
      expect(svg.includes('direction="rtl"')).toBe(l === "ar");
      expect((svg.match(/<text/g) ?? []).length).toBe((svg.match(/<\/text>/g) ?? []).length);
    }
    expect(couper("Frais d'acquisition et d'administration", 14)).toEqual(["Frais", "d'acquisition", "et d'administration"]);
  });

  it("Word : sommaire relié aux chapitres, en-tête, pied numéroté, sens de lecture", async () => {
    for (const locale of LOCALES) for (const id of ["c5", null]) {
      const r = rapport(id, locale), z = await JSZip.loadAsync(await (await construireWord(r, { locale, charte: charteDe(id ? b.entites.find((e) => e.id === id)! : entiteMarche(locale)), logo: null, nomSite: "Observatoire", sommaire: "Sommaire", propos: "À propos" })).arrayBuffer());
      const doc = await z.file("word/document.xml")!.async("string");
      const ancres = [...doc.matchAll(/w:anchor="([^"]+)"/g)].map((m) => m[1]!);
      expect(ancres).toHaveLength(r.blocs.filter((x) => x.g === "h1").length);
      for (const a of ancres) expect(doc).toContain(`w:name="${a}"`);
      expect((doc.match(/<w:tbl>/g) ?? []).length).toBe(r.blocs.filter((x) => x.g === "tableau").length);
      expect(doc.includes("<w:bidiVisual/>")).toBe(locale === "ar");
      expect(await z.file("word/footer1.xml")!.async("string")).toContain("NUMPAGES");
      const rels = await z.file("word/_rels/document.xml.rels")!.async("string");
      for (const m of doc.matchAll(/r:id="([^"]+)"/g)) expect(rels).toContain(`Id="${m[1]}"`);
    }
  });

  it("charte : blanc lisible sur la couleur de marque, couverture tirée des chiffres, statut indépendant", () => {
    for (const e of b.entites) {
      const c = charteDe(e);
      expect(contraste(c.fond, "#ffffff"), e.nom).toBeGreaterThanOrEqual(4.5);
      expect(contraste(c.accent, c.fond), e.nom).toBeGreaterThanOrEqual(1.25);
      for (const l of LOCALES) {
        const k = rapport(e.id, l).couverture;
        expect(k.anneaux.length, e.nom).toBeGreaterThan(0);
        expect(k.chiffres.length, e.nom).toBeGreaterThan(0);
        expect(k.statut).toContain(e.nom);
        expect(svgCouverture(k, c, l === "ar")).not.toMatch(/NaN|undefined/);
      }
    }
  });

  it("toutes les compagnies : personne n'est mis en avant", () => {
    expect(entiteMarche("fr").id).toBe(TOUTES);
    for (const e of marketMembers(b)) expect(textes(rapport(null, "fr")).some((s) => s.includes(e.nom))).toBe(true);
  });
});
