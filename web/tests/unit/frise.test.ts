import { describe, expect, it } from "vitest";
import { chartMarks, eventsByYear, FRISE_DEFAULT, FRISE_GROUPS, friseEvents, friseGroup, friseYear, parseGroups } from "@/lib/frise";
import type { RegDocument, Reglementation } from "@/lib/types";
import { load } from "./load";

// DEMO-TEST : textes fictifs (années 2097-2099) pour vérifier le classement et le placement sur la frise.
const doc = (slug: string, type: string, theme: string, date: string | null, annee: number | null, titres: RegDocument["titres"] = { fr: slug }): RegDocument =>
  ({ slug, cle: null, type, numero: null, annee, date, code: null, theme, titres, versions: {}, doublons: [] });
const demo: RegDocument[] = [
  doc("lf-2099", "loi", "lois_finances", "2098-12-20", 2098, { ar: "قانون المالية لسنة 2099" }),
  doc("loi-a", "loi", "assurances", "2099-03-01", 2099),
  doc("circ-b", "circulaire", "cga", "2098-05-10", 2098),
  doc("decret-c", "decret", "lbaft", null, 2097),
  doc("code", "code", "assurances", null, null),
  doc("acces", "decision", "acces_information", "2099-01-01", 2099),
];

describe("frise des textes", () => {
  it("classe les textes par groupe", () => {
    expect(demo.map(friseGroup)).toEqual(["lf", "lois", "cga", "lbaft", null, null]);
  });
  it("place une loi de finances sur l'année qu'elle régit", () => {
    expect(friseYear(demo[0]!)).toBe(2099);
    expect(friseYear(demo[2]!)).toBe(2098);
    expect(friseYear(demo[3]!)).toBe(2097);
  });
  it("compte les textes par année de l'axe", () => {
    const ev = friseEvents(demo);
    expect(ev.map((e) => e.slug)).toEqual(["lf-2099", "loi-a", "circ-b", "decret-c"]);
    expect(chartMarks(ev, FRISE_DEFAULT, ["2097", "2098", "2099"])).toEqual([{ x: "2098", n: 1 }, { x: "2099", n: 2 }]);
    expect(chartMarks(ev, FRISE_GROUPS, ["2097"])).toEqual([{ x: "2097", n: 1 }]);
    expect(eventsByYear(ev, ["cga"], 2090, 2100)).toEqual([[2098, [ev[2]!]]]);
    expect(eventsByYear(ev, FRISE_DEFAULT, 2099, 2099)[0]![1]).toHaveLength(2);
  });
  it("lit les groupes dans l'adresse", () => {
    expect(parseGroups("cga,lf,x")).toEqual(["lf", "cga"]);
    expect(parseGroups("")).toEqual([]);
    expect(parseGroups("x")).toBeUndefined();
  });
  it("vraies données : groupes connus, années plausibles", () => {
    const ev = friseEvents(load<Reglementation>("reglementation.json").documents);
    expect(ev.length).toBeGreaterThan(0);
    for (const e of ev) {
      expect(FRISE_GROUPS).toContain(e.group);
      expect(e.annee).toBeGreaterThan(1900);
      expect(e.annee).toBeLessThanOrEqual(new Date().getFullYear() + 1);
    }
  });
});
