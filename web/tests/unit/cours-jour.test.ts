import { describe, expect, it } from "vitest";
import { lireChapitre } from "@/content/cours/edition";
import { questionsDuJour } from "@/content/cours/jour";
import { questionDe, repondreJour, RIEN, serieActuelle } from "@/lib/cours/jour";
import { getJourDict } from "@/lib/i18n-jour";

const qs = questionsDuJour();

describe("question du jour", () => {
  it("plus de huit mois sans répétition, choix distincts, bonne réponse valide, section existante", () => {
    expect(qs.length).toBeGreaterThan(245);
    expect(new Set(qs.map((e) => e.q)).size).toBe(qs.length);
    for (const e of qs) {
      expect(new Set(e.choix).size, e.q).toBe(e.choix.length);
      expect(e.choix.length, e.q).toBeGreaterThanOrEqual(2);
      expect(e.choix[e.bonne], e.q).toBeTruthy();
      expect(lireChapitre(e.c).sections.some((s) => s.id === e.s), `${e.c}#${e.s}`).toBe(true);
      expect([e.q, e.pourquoi, ...e.choix].join(" "), e.q).not.toMatch(/\[\[|\]\]|\*\*|undefined/);
    }
  });
  it("la bonne réponse n'est pas toujours à la même place", () => {
    const n = [0, 1, 2].map((i) => qs.filter((e) => e.bonne === i).length);
    for (const x of n) expect(x).toBeGreaterThan(40);
  });
  it("même question le même jour ; la série continue, se coupe, et ne compte qu'une réponse par jour", () => {
    expect(questionDe(qs, 20_800)).toBe(questionDe(qs, 20_800));
    expect(questionDe(qs, 20_801)).not.toBe(questionDe(qs, 20_800));
    let s = repondreJour(RIEN, 100, 0, true);
    expect(repondreJour(s, 100, 1, false)).toBe(s);
    s = repondreJour(s, 101, 1, false);
    expect([serieActuelle(s, 101), serieActuelle(s, 102), serieActuelle(s, 103)]).toEqual([2, 2, 0]);
    s = repondreJour(s, 105, 0, true);
    expect([s.serie, s.record]).toEqual([1, 2]);
    expect(Object.keys(repondreJour(s, 200, 0, true).jours)).toEqual(["200"]);
  });
  it("textes dans les trois langues", () => { for (const l of ["fr", "ar", "en"] as const) expect(getJourDict(l).serie(3)).toContain("3"); });
});
