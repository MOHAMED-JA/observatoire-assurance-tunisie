import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getVersionsDict } from "@/lib/i18n-versions";
import type { RegBlock, Reglementation } from "@/lib/types";
import { comparisonId, condense, countStatuts, filterArticles, STATUTS, type ComparedArticle } from "@/lib/versions";
import { load } from "./load";

const read = <T>(f: string) => JSON.parse(readFileSync(join(__dirname, "..", "..", "public", f), "utf-8")) as T;
const docs = load<Reglementation>("reglementation.json").documents.flatMap((d) => (d.comparaisons ?? []).map((c) => ({ d, c })));

describe("comparaison de versions", () => {
  it("chaque comparaison publiée est cohérente avec son fichier et avec le texte affiché", () => {
    expect(docs.length).toBeGreaterThan(0);
    expect(new Set(docs.map(({ c }) => comparisonId(c))).size).toBe(docs.length);
    for (const { d, c } of docs) {
      expect(existsSync(join(__dirname, "..", "..", "public", c.fichier)), c.fichier).toBe(true);
      const { articles } = read<{ articles: ComparedArticle[] }>(c.fichier);
      const blocs = read<{ blocs: RegBlock[] }>(d.versions[c.langue]!.fichier!).blocs;
      expect(articles).toHaveLength(c.nb_articles);
      expect(countStatuts(articles)).toEqual(c.statuts);
      expect(new Set(articles.map((a) => a.num)).size).toBe(articles.length);
      for (const a of articles) {
        expect(STATUTS).toContain(a.statut);
        if (a.bloc !== null) expect(blocs[a.bloc], a.num).toBeDefined();
        if (a.statut === "identique") expect(a.segments.every((s) => s[0] === 0), a.num).toBe(true);
        if (a.statut === "modifie") expect(a.segments.some((s) => s[0] !== 0), a.num).toBe(true);
      }
    }
  });

  it("filtre par statut, numéro, mots sans accent et texte modificatif nommé", () => {
    const art = (num: string, statut: ComparedArticle["statut"], x: string, actes?: ComparedArticle["actes"]): ComparedArticle =>
      ({ num, bloc: 0, statut, segments: [[0, x]], actes });
    const list = [art("1", "identique", "La prime échue"), art("11", "modifie", "Le sinistre", [{ type: "loi", annee: 2002, numero: 37 }])];
    const f = { statut: "tous" as const, q: "", actes: false };
    const nums = (o: object) => filterArticles(list, { ...f, ...o }).map((a) => a.num);
    expect(nums({})).toEqual(["1", "11"]);
    expect(nums({ statut: "modifie" })).toEqual(["11"]);
    expect(nums({ q: "1" })).toEqual(["1"]);
    expect(nums({ q: "ECHUE prime" })).toEqual(["1"]);
    expect(nums({ actes: true })).toEqual(["11"]);
  });

  it("raccourcit les longs passages communs sans toucher aux différences", () => {
    const long = Array.from({ length: 80 }, (_, i) => `m${i}`).join(" ");
    const r = condense([[0, long], [-1, "ancien"], [1, "nouveau"], [0, long]]);
    expect(r.cut).toBe(true);
    expect(r.segments).toContainEqual([-1, "ancien"]);
    expect(r.segments).toContainEqual([1, "nouveau"]);
    expect(r.segments.filter((s) => s === "gap")).toHaveLength(2);
    expect((r.segments[1] as [number, string])[1].endsWith("m79")).toBe(true);
    expect(condense([[0, long]]).cut).toBe(false);
  });

  it("a les mêmes rubriques en français et en arabe", () => {
    const [fr, ar] = [getVersionsDict("fr"), getVersionsDict("ar")];
    expect(ar.notice).toHaveLength(fr.notice.length);
    for (const s of STATUTS) { expect(fr.statuts[s] && fr.statutHelp[s]).toBeTruthy(); expect(ar.statuts[s] && ar.statutHelp[s]).toBeTruthy(); }
  });
});
