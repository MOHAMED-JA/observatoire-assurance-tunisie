import { describe, expect, it } from "vitest";
import { buildScenario, coveredMonth, dateNote, featureOfMonth, readable, spoken, spokenName, type VideoInput } from "@/lib/monthly-video";
// @ts-expect-error script de publication sans déclaration de types
import { newSources } from "../../scripts/video-outdated.mjs";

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
    expect(p.texte).toContain("1\u202f100 millions de dinars, en hausse de 10\u00a0%");
    const n = s.scenes.find((x) => x.id === "nouveautes")!;
    expect(n.voix).toBe("Ce mois-ci, 2 compagnies ont publié les indicateurs du troisième trimestre 2026.");
    expect(s.sources.length).toBeGreaterThanOrEqual(3);
    expect((s.scenes.at(-1) as { url: string }).url).toBe("exemple.test/site");
  });
  it("texte écrit : pourcentages, milliers, sigles et noms, sans toucher aux années", () => {
    expect(readable("En 2025, 4243 dinars, soit 11,1 pour cent.")).toBe("En 2025, 4\u202f243 dinars, soit 11,1\u00a0%.");
    expect(readable("celle de B.H. Assurance : 5", ["BH Assurance"])).toBe("celle de BH Assurance : 5");
    expect(readable("devant Star et G.A.T.", ["STAR", "GAT"])).toBe("devant STAR et GAT");
  });
  it("scènes détaillées : branches, comptes, trimestre, agents, Maghreb, textes, sommaire", () => {
    const u = "https://exemple.test/r.pdf";
    const serie = [{ annee: 2023, valeur: 300 }, { annee: 2025, valeur: 400 }];   // 2024 absente
    const s = buildScenario({ ...base,
      branches: { annee: 2025, url: u, lignes: [{ nom: "Automobile", dit: "l'automobile", mdt: 400, part: 40, croissance: 5 }, { nom: "Vie", dit: "l'assurance vie", mdt: 350, part: 35, croissance: 9 }, { nom: "Santé", dit: "la santé", mdt: 250, part: 25, croissance: null }] },
      auto: { annee: 2025, url: u, serie, croissance: null, sp: 70, combine: 101, primeMoyenne: 500, accidents: null, tues: null },
      resultats: { annee: 2025, url: u, roe: { valeur: 12, n: 15 }, sp: null, combine: { valeur: 104, n: 14 }, placements: null },
      trimestre: { annee: 2026, trimestre: 3, url: u, lignes: [{ nom: "DEMO A", mdt: 110, prec: 100, couleur: "#111111" }, { nom: "DEMO B", mdt: 60, prec: 50, couleur: "#222222" }, { nom: "DEMO C", mdt: 40, prec: 50, couleur: "#333333" }] },
      agents: { annee: 2024, url: u, total: 30, prec: { annee: 2023, total: 28 }, gouvernorats: [{ code: "TN-11", nom: "Tunis", total: 20 }, { code: "TN-61", nom: "Sfax", total: 10 }] },
      maghreb: { url: u, pays: [{ nom: "Tunisie", serie: [{ annee: 2025, valeur: 2.5 }] }, { nom: "Maroc", serie: [{ annee: 2025, valeur: 3.7 }] }, { nom: "Algérie", serie: [{ annee: 2024, valeur: 0.5 }] }] },
      reglementation: { total: 9, loi: { annee: 2027, url: u, articles: 100, assurance: [{ n: 34, themes: ["Contrats"] }] } },
    }, new Date("2026-12-19T00:00:00Z"), "https://exemple.test/");
    expect(s.scenes.map((x) => x.id)).toEqual(["intro", "sommaire", "primes", "top", "branches", "auto", "resultats", "trimestre", "agents", "maghreb", "indicateurs", "nouveautes", "reglementation", "decouvrir", "outro"]);
    const at = (id: string) => s.scenes.find((x) => x.id === id)!;
    expect(at("branches").texte).toContain("l'assurance vie, avec 9\u00a0% de plus sur un an");
    // une année absente garde sa place, vide
    expect((at("auto") as unknown as { serie: { v: number | null }[] }).serie.map((p) => p.v)).toEqual([300, null, 400]);
    expect(at("auto").voix).not.toMatch(/hausse|baisse/);
    expect(at("resultats").voix).toContain("ne suffisent pas");
    expect(at("trimestre").texte).toBe("Sur les 9 premiers mois de 2026, les 3 assureurs cotés en bourse totalisent 210 millions de dinars de primes, en hausse de 5\u00a0% sur un an. La plus forte progression est celle de DEMO B : 20\u00a0%.");
    expect(at("agents").voix).toContain("soit 2 de plus qu'en 2023");
    expect(at("maghreb").voix).toContain("0,5 pour cent en Algérie, chiffre 2024");
    expect(at("reglementation").voix).toContain("dont 1 touche l'assurance");
  });
  it("n'invente rien : mois sans publication dit, scène sans donnée retirée", () => {
    const s = buildScenario({ ...base, primes: [], top: null, penetration: null, rates: [] }, new Date("2026-12-19T00:00:00Z"), "https://exemple.test/");
    expect(s.scenes.map((x) => x.id)).toEqual(["intro", "nouveautes", "decouvrir", "outro"]);
    const n = s.scenes.find((x) => x.id === "nouveautes")!;
    expect(n.voix).toBe("Aucune publication officielle datée de ce mois-ci. Les dernières, en octobre 2026 : 2 compagnies ont publié les indicateurs du troisième trimestre 2026.");
  });
  it("rapport du CGA ou de la FTUSA : l'organisme est nommé, jamais compté comme une compagnie", () => {
    const cga = { organisme: true, type: "rapport", nom: "CGA", annee: 2025, trimestre: null, publie: "2026-12-25", url: "https://exemple.test/" };
    const s = buildScenario({ ...base, events: [...base.events, cga, { ...cga, nom: "FTUSA" }] }, new Date("2026-12-26T00:00:00Z"), "https://exemple.test/");
    const n = s.scenes.find((x) => x.id === "nouveautes")!;
    expect(n.texte).toBe("Ce mois-ci, le CGA a publié son rapport annuel 2025 et la FTUSA a publié son rapport annuel 2025.");
    expect(JSON.stringify(n)).toContain("CGA — rapport annuel 2025");
  });
  it("la vidéo est à refaire dès qu'une source plus récente apparaît", () => {
    const src = (...l: string[]) => ({ sources: l.map((libelle) => ({ libelle })) });
    expect(newSources(src("CGA, agents d'assurance 2025", "1 euro (BCT)"), src("CGA, agents d'assurance 2024", "1 euro (BCT)"))).toEqual(["CGA, agents d'assurance 2025"]);
    expect(newSources(src("1 euro (BCT)"), src("1 euro (BCT)", "FTUSA, primes du secteur 2025"))).toEqual([]);
  });
});
