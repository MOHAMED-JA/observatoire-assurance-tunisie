import { describe, expect, it } from "vitest";
import { buildScenario, coveredMonth, dateNote, featureOfMonth, spoken, spokenName, type VideoInput } from "@/lib/monthly-video";

// DEMO-TEST : chiffres inventés pour les tests, jamais publiés sur le site
const base: VideoInput = {
  primes: [{ annee: 2024, valeur: 1000, url: "https://exemple.test/r.pdf", page: 3 }, { annee: 2025, valeur: 1100, url: "https://exemple.test/r.pdf", page: 3 }],
  penetration: { annee: 2025, valeur: 2.5, url: "https://exemple.test/r.pdf", page: 4 },
  top: { annee: 2025, url: "https://exemple.test/r.pdf", page: 5, societes: [
    { nom: "DEMO-TEST UN", part: 10, couleur: "#123456" }, { nom: "GAT", part: 8, couleur: "#654321" }, { nom: "ASSURANCES DEMO", part: 6, couleur: "#abcdef" }] },
  rates: [{ code: "TAUX_DIRECTEUR", libelle: "Taux directeur (BCT)", valeur: 7, date: "2026-12-18", url: "https://exemple.test/bct" }],
  events: [
    { type: "indicateurs", nom: "DEMO A", annee: 2026, trimestre: 3, publie: "2026-10-20", url: "u1" },
    { type: "indicateurs", nom: "DEMO B", annee: 2026, trimestre: 3, publie: "2026-10-21", url: "u2" },
  ],
  feature: { key: "fan", titre: "Projections en éventail", desc: "Estimations et leur incertitude", path: "projections/" },
  sourceId: "ftusa_secteur",
};

describe("vidéo du mois : scénario", () => {
  it("couvre le mois précédent la première semaine, sinon le mois en cours", () => {
    expect(coveredMonth(new Date("2027-01-01T08:00:00Z")).mois).toBe("2026-12");
    expect(coveredMonth(new Date("2026-12-19T08:00:00Z")).mois).toBe("2026-12");
    expect(featureOfMonth("2026-12")).not.toBe(featureOfMonth("2027-01"));
  });
  it("écrit les nombres et les noms pour la voix", () => {
    expect(spoken(4242.598, 0)).toBe("4243");
    expect(spoken(11.07, 1)).toBe("11,1");
    expect(spoken(7, 2)).toBe("7");
    expect(spokenName("ASSURANCES BIAT")).toBe("Assurances Biat");
    expect(spokenName("GAT")).toBe("G.A.T.");
    expect(dateNote("2026-11-01", true)).toBe("novembre 2026");
    expect(dateNote("2026-12-01", false)).toBe("au 1er décembre 2026");
  });
  it("scènes chiffrées à partir des données, avec leurs sources", () => {
    const s = buildScenario(base, new Date("2026-10-25T00:00:00Z"), "https://exemple.test/site/");
    expect(s.scenes.map((x) => x.id)).toEqual(["intro", "primes", "top", "indicateurs", "nouveautes", "decouvrir", "outro"]);
    const p = s.scenes.find((x) => x.id === "primes")!;
    expect(p.voix).toContain("1100 millions de dinars, en hausse de 10 pour cent");
    const n = s.scenes.find((x) => x.id === "nouveautes")!;
    expect(n.voix).toBe("Ce mois-ci, 2 compagnies ont publié les indicateurs du 3e trimestre 2026.");
    expect(s.sources.length).toBeGreaterThanOrEqual(3);
    expect((s.scenes.at(-1) as { url: string }).url).toBe("exemple.test/site");
  });
  it("n'invente rien : mois sans publication dit, scène sans donnée retirée", () => {
    const s = buildScenario({ ...base, primes: [], top: null, penetration: null, rates: [] }, new Date("2026-12-19T00:00:00Z"), "https://exemple.test/");
    expect(s.scenes.map((x) => x.id)).toEqual(["intro", "nouveautes", "decouvrir", "outro"]);
    const n = s.scenes.find((x) => x.id === "nouveautes")!;
    expect(n.voix).toBe("Aucune publication officielle datée de ce mois-ci. Les dernières, en octobre 2026 : 2 compagnies ont publié les indicateurs du 3e trimestre 2026.");
  });
});
