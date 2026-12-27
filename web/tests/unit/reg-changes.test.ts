import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { changeLine, getRegChanges } from "@/lib/reg-changes";
import type { RegBlock, RegChange, Reglementation } from "@/lib/types";

const root = join(process.cwd(), "..");
const reg = JSON.parse(readFileSync(join(root, "data", "public", "reglementation.json"), "utf-8")) as Reglementation;
const blocs = (slug: string, l: string) => (JSON.parse(readFileSync(join(process.cwd(), "public", "textes", `${slug}.${l}.json`), "utf-8")) as { blocs: RegBlock[] }).blocs;

const change = (over: Partial<RegChange> = {}): RegChange => ({
  article: "8 bis", nature: "ajoute", acte: { type: "arrete", date: "2009-01-05" }, langues: ["fr", "ar"], dans: "code-assurances", blocs: {}, ...over,
});

describe("changements d'un texte depuis la copie publiée", () => {
  it("nomme l'article, le changement et l'acte dans les trois langues", () => {
    expect(changeLine(change(), "fr", ["fr", "ar"])).toEqual({ what: "Article 8 bis", how: "ajouté par l'arrêté du 5 janvier 2009" });
    expect(changeLine(change(), "ar", ["fr", "ar"])).toEqual({ what: "الفصل 8 مكرر", how: "أُضيف بالقرار المؤرخ في 5 جانفي 2009" });
    expect(changeLine(change(), "en", ["fr", "ar"])).toEqual({ what: "Article 8 bis", how: "added by the order of 5 January 2009" });
  });
  it("numéro d'un décret, texte cité, jour inconnu", () => {
    const c = change({ article: "1", nature: "modifie", acte: { type: "decret", numero: "2016-1140" }, du: { fr: "du décret n° 95-416", ar: "من الأمر عدد 416 لسنة 1995", en: "of decree No. 95-416" } });
    expect(changeLine(c, "fr", ["fr"])).toEqual({ what: "Article premier du décret n° 95-416", how: "modifié par le décret n° 2016-1140" });
    expect(changeLine(c, "ar", ["fr"])).toEqual({ what: "الفصل الأول من الأمر عدد 416 لسنة 1995", how: "نُقّح بالأمر عدد 1140 لسنة 2016" });
    expect(changeLine(c, "en", ["fr"]).how).toBe("amended by decree No. 2016-1140");
  });
  it("dit quelle copie est en retard quand l'autre est à jour", () => {
    expect(changeLine(change({ langues: ["ar"] }), "fr", ["fr", "ar"]).how).toContain("(manque dans la copie en arabe)");
    expect(changeLine(change({ langues: ["ar"] }), "fr", ["ar"]).how).not.toContain("copie");
    expect(changeLine(change({ article: null, precision: { fr: "nom changé", ar: "ا", en: "e" }, langues: ["fr"] }), "fr", ["fr", "ar"]))
      .toEqual({ what: "Dans tout le texte", how: "ajouté par l'arrêté du 5 janvier 2009 (nom changé ; manque dans la copie en français)" });
  });
  it("une abrogation cite l'article qui abroge", () => {
    const c = change({ article: "15", nature: "abroge", acte: { type: "decision", date: "2019-05-08" } });
    expect(changeLine(c, "fr", ["ar"]).how).toBe("Abrogé par l'article 15 de la décision du 8 mai 2019");
    expect(changeLine(c, "ar", ["ar"]).how).toBe("أُلغي بالفصل 15 من المقرر المؤرخ في 8 ماي 2019");
    expect(changeLine(c, "en", ["ar"]).how).toBe("Repealed by article 15 of the decision of 8 May 2019");
  });
});

describe("réglementation publiée", () => {
  const changed = reg.documents.filter((d) => d.modifie_depuis);
  it("chaque changement mène à un passage du texte à jour, et sa phrase est complète", () => {
    expect(changed.length).toBeGreaterThanOrEqual(11);
    for (const d of changed) for (const c of d.modifie_depuis!.changements) {
      const langs = Object.entries(c.blocs);
      expect(langs.length, `${d.slug} ${c.article}`).toBeGreaterThan(0);
      for (const [l, i] of langs) expect(blocs(c.dans, l)[i!]?.x, `${d.slug} ${c.article} ${l}`).toBeTruthy();
      const copies = (["fr", "ar"] as const).filter((l) => d.versions[l]);
      expect(c.langues.some((l) => copies.includes(l)), d.slug).toBe(true);
      for (const loc of ["fr", "ar", "en"] as const) {
        const { how } = changeLine(c, loc, copies);
        expect(how, `${d.slug} ${loc}`).not.toMatch(/undefined|\{|\s{2}|^\s|\s$/);
        expect(how).toMatch(/\d{4}/);
        expect(getRegChanges(loc).badge[d.modifie_depuis!.statut]).toBeTruthy();
      }
    }
  });
  it("chaque ancienne adresse mène à une page qui existe, et n'est plus celle d'un texte", () => {
    const slugs = new Set(reg.documents.map((d) => d.slug)), old = Object.entries(reg.anciennes_adresses ?? {});
    expect(old.length).toBeGreaterThan(0);
    expect(old.filter(([, to]) => !slugs.has(to))).toEqual([]);
    expect(old.filter(([from]) => slugs.has(from))).toEqual([]);
  });
  it("un même fichier de la source n'est présenté que sur une page", () => {
    const seen = new Map<string, string>(), twice: string[] = [];
    for (const d of reg.documents) for (const v of [...Object.values(d.versions), ...d.doublons]) {
      const other = seen.get(v!.url);
      if (other && other !== d.slug) twice.push(`${v!.url} : ${other} et ${d.slug}`);
      seen.set(v!.url, d.slug);
    }
    expect(twice).toEqual([]);
  });
  it("les textes publiés sont tous présents", () => {
    for (const d of reg.documents) for (const v of Object.values(d.versions)) if (v?.fichier) expect(existsSync(join(process.cwd(), "public", v.fichier)), v.fichier).toBe(true);
  });
});
