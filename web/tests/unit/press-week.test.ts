import { describe, expect, it } from "vitest";
import type { PressItem } from "@/lib/press";
import { chapitrePour } from "@/lib/press-context";
import { resume, semaine, texteSemaine, total } from "@/lib/press-week";
import { load } from "./load";

const item = (p: Partial<PressItem>): PressItem => ({ source_id: "cmf_communiques", cle: "DEMO-TEST", titre: "DEMO-TEST", titre_ar: null, langue: "fr", date: "2026-12-30",
  extrait: null, url: "https://exemple.test/", image: null, largeur: null, hauteur: null, avis: false, ...p });
const week = (press: PressItem[]) => semaine("2027-01-01", "fr", { press, textes: [{ titre: "Loi DEMO-TEST", lang: "fr", date: "2026-12-26", url: "x" }, { titre: "vieux", lang: "fr", date: null, url: "y" }],
  events: [{ type: "etats", company_id: 1, annee: 2025, url: "z", date: "2026-12-31", date_collecte: null, source_id: "cmf_etats" }, { type: "rapport", company_id: null, url: "r", date: "2026-12-30", date_collecte: null, source_id: "cga_rapports" }],
  nom: () => "DEMO SA", societe: () => "DEMO SA", label: () => "comptes" });

describe("la semaine en bref", () => {
  it("garde sept jours, dernier compris, et range par rubrique", () => {
    const s = week([item({ date: "2026-12-26" }), item({ date: "2026-12-25" }), item({ avis: true }), item({ date: "2027-01-02" })]);
    expect([s.de, s.nouvelles.length, s.avis.length, s.documents.length, s.textes.length, total(s)]).toEqual(["2026-12-26", 1, 1, 1, 1, 4]);
  });
  it("texte pour LinkedIn et pour WhatsApp", () => {
    const s = week([item({})]);
    const wa = texteSemaine(s, "fr", "whatsapp", "https://lien.test/"), li = texteSemaine(s, "fr", "linkedin", "https://lien.test/");
    expect(wa).toContain("*Nouvelles*\n• DEMO SA : DEMO-TEST (30/12)");
    expect(wa).not.toContain("#");
    expect(li).toContain("#Assurance #Tunisie");
    expect(li).not.toContain("*");
    expect(li).toContain("https://lien.test/");
  });
  it("remplace « Communiqué de presse : X » par les mots du communiqué", () => {
    expect(resume({ titre: "Communiqué de presse : DEMO", extrait: "DEMO informe." })).toBe("DEMO informe.");
    expect(resume({ titre: "Communiqué de presse : DEMO", extrait: "mot ".repeat(90) }).length).toBeLessThanOrEqual(171);
    expect(resume({ titre: "Autre titre", extrait: "x" })).toBe("Autre titre");
  });
});

describe("chapitre du Grand Livre relié à une nouvelle", () => {
  it("reconnaît le sujet des nouvelles publiées, et se tait sur un sujet inconnu", () => {
    const by = (re: RegExp) => chapitrePour(load<PressItem[]>("actualites.json").find((n) => re.test(n.titre))!);
    expect(by(/Alyssa Vie/)).toBe("fusion");
    expect(by(/Douane scellent/)).toBe("transport");
    expect(by(/Registre des Experts/)).toBe("expert");
    expect(by(/^Rapport annuel du secteur/)).toBe("marche");
    expect(chapitrePour({ titre: "DEMO-TEST", extrait: null })).toBeNull();
  });
});
