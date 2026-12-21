import { describe, expect, it } from "vitest";
import { agentsShare, missingYears, pageUrl, type IntermediariesYear } from "@/lib/intermediaries";
import { load } from "./load";

// DEMO-TEST : ligne fictive
const demo: IntermediariesYear = { annee: 2030, url: "https://exemple.test/r.pdf", total: 130, agents: 100, courtiers: 20,
  producteurs_vie: 10, experts: 90, commissaires_avaries: 9, pages: { total: 4 }, problemes: [] };

describe("intermédiaires", () => {
  it("lien de page pour un PDF, adresse inchangée sinon", () => {
    expect(pageUrl(demo.url, 4)).toBe("https://exemple.test/r.pdf#page=4");
    expect(pageUrl("https://drive.google.com/file/d/x/view", 4)).toBe("https://drive.google.com/file/d/x/view");
    expect(pageUrl(demo.url, undefined)).toBe(demo.url);
  });
  it("années manquantes et part des agents", () => {
    expect(missingYears([{ annee: 2008 }, { annee: 2012 }])).toEqual([2009, 2010, 2011]);
    expect(agentsShare(demo)).toBeCloseTo(76.92, 1);
    expect(agentsShare({ ...demo, total: null })).toBeNull();
  });
  it("données réelles : total = agents + courtiers + producteurs, agents = tableau par gouvernorat", () => {
    const a = load<{ exercices: { annee: number; total: number }[]; intermediaires: { annees: IntermediariesYear[] } }>("agents.json");
    for (const r of a.intermediaires.annees) {
      if (r.total !== null && r.agents !== null && r.courtiers !== null && r.producteurs_vie !== null)
        expect(r.agents + r.courtiers + r.producteurs_vie, String(r.annee)).toBe(r.total);
      const e = a.exercices.find((x) => x.annee === r.annee);
      if (e && r.agents !== null) expect(r.agents, String(r.annee)).toBe(e.total);
    }
  });
});
