import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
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
    const cmf = item({ cle: "7", source_id: "cmf_communiques", image: null, logo: "logos/5.png", editeur: "DEMO-TEST SA", site: "cmf.tn" });
    expect(filterPress([...all, cmf], "societes")).toEqual([cmf]);
    expect(pressSite(cmf)).toBe("cmf.tn");
    expect([pressName(co, {}), pressSite(co)]).toEqual(["DEMO-TEST SA", "exemple.test"]);
    expect([pressName(cga, { CGA: "CGA" }), pressSite(cga)]).toEqual(["CGA", "cga.gov.tn"]);
  });
  it("met à la une une vraie nouvelle avec photo, jamais un avis s'il y a mieux", () => {
    expect(headline(all)).toBe(cga);
    expect(headline([avis])).toBe(avis);
    const co = item({ cle: "5", source_id: "societes_actualites" });
    expect(headline([co, ...all])).toBe(cga);   // la FTUSA et le CGA passent avant les sociétés
    const f = item({ cle: "6", date: "2026-12-01" });
    expect(headline([cga, f])).toBe(f);   // la FTUSA garde la une, même si le CGA a publié après elle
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

describe("documents publiés avec autorisation", () => {
  it("le fichier est en ligne, l'auteur et ses droits sont indiqués, l'original est lié", () => {
    const items: PressItem[] = JSON.parse(readFileSync(resolve(__dirname, "../../../data/public/actualites.json"), "utf8"));
    const docs = items.filter((n) => n.document);
    expect(docs.length).toBeGreaterThan(0);
    for (const n of docs) {
      expect(existsSync(resolve(__dirname, "../../public", n.document!))).toBe(true);
      expect(n.auteur && n.pages && n.droits?.startsWith("©") && n.url.startsWith("https://")).toBeTruthy();
    }
    expect(headline(items)?.source_id).not.toBe("societes_actualites");
  });
});
