import { describe, expect, it } from "vitest";
import { fillsFrame, filterPress, headline, isRecent, pressName, pressSite, pressTitle, type PressItem } from "@/lib/press";

const item = (p: Partial<PressItem>): PressItem => ({ source_id: "ftusa_actualites", cle: "DEMO-TEST", titre: "DEMO-TEST", titre_ar: null, langue: "fr", date: "2026-12-23",
  extrait: null, url: "https://exemple.test/", image: "a.webp", largeur: 1200, hauteur: 800, avis: false, ...p });

describe("actualités du secteur", () => {
  const avis = item({ cle: "1", source_id: "cga_actualites", avis: true }), sansPhoto = item({ cle: "2", image: null }), cga = item({ cle: "3", source_id: "cga_actualites", titre_ar: "خبر" });
  const all = [avis, sansPhoto, cga];
  it("filtre par organisme en laissant les avis à part", () => {
    expect(filterPress(all, "tout")).toHaveLength(3);
    expect(filterPress(all, "cga")).toEqual([cga]);
    expect(filterPress(all, "avis")).toEqual([avis]);
  });
  it("range à part les nouvelles des compagnies, sous leur nom et leur site", () => {
    const co = item({ cle: "4", source_id: "societes_actualites", editeur: "DEMO-TEST SA", site: "exemple.test" });
    expect(filterPress([...all, co], "societes")).toEqual([co]);
    expect(filterPress([...all, co], "cga")).toEqual([cga]);
    expect([pressName(co, {}), pressSite(co)]).toEqual(["DEMO-TEST SA", "exemple.test"]);
    expect([pressName(cga, { CGA: "CGA" }), pressSite(cga)]).toEqual(["CGA", "cga.gov.tn"]);
  });
  it("met à la une une vraie nouvelle avec photo, jamais un avis s'il y a mieux", () => {
    expect(headline(all)).toBe(cga);
    expect(headline([avis])).toBe(avis);
    const co = item({ cle: "5", source_id: "societes_actualites" });
    expect(headline([co, ...all])).toBe(cga);   // la FTUSA et le CGA passent avant les sociétés
    expect(headline([co])).toBe(co);
    expect(headline([])).toBeUndefined();
  });
  it("prend le titre arabe publié, sinon le titre d'origine", () => {
    expect(pressTitle(cga, "ar")).toEqual({ text: "خبر", lang: "ar" });
    expect(pressTitle(sansPhoto, "ar").lang).toBe("fr");
  });
  it("garde entiers les avis et les affiches", () => {
    expect(fillsFrame(cga)).toBe(true);
    expect(fillsFrame(avis)).toBe(false);
    expect(fillsFrame(item({ largeur: 600, hauteur: 800 }))).toBe(false);
  });
  it("« Nouveau » pendant sept jours", () => {
    expect(isRecent("2026-12-23", new Date("2026-12-24T10:00:00Z"))).toBe(true);
    expect(isRecent("2026-12-23", new Date("2026-12-31T10:00:00Z"))).toBe(false);
    expect(isRecent(null, new Date())).toBe(false);
  });
});
