import { describe, expect, it } from "vitest";
import { mots, SECTIONS } from "@/content/cours/mots";
import { GLOSSAIRE } from "@/lib/apprendre";
import { chercheur } from "@/lib/mots";

const vus = (l: "fr" | "ar" | "en", s: string) => chercheur(mots(l), l)(s).map((x) => [x.mot.id, s.slice(x.de, x.a)]);
describe("mots expliqués", () => {
  it("chaque terme du glossaire mène à une section du livre, dans les trois langues", () => {
    expect(Object.keys(SECTIONS).sort()).toEqual(GLOSSAIRE.map((x) => x.id).sort());
    for (const l of ["fr", "ar", "en"] as const) for (const m of mots(l)) { expect(m.d.length, m.id).toBeGreaterThan(20); expect(m.c[2]).toMatch(/^\w+\/#[\w-]+$/); expect(m.c[1]).not.toMatch(/\*\*|\[\[/); }
    expect(new Set(mots("fr").map((x) => x.id)).size).toBe(mots("fr").length);
  });
  it("retrouve pluriels, sigles et espaces insécables, sans couper un mot", () => {
    expect(vus("fr", "Les provisions techniques et le ratio\u00a0combiné, puis deux franchises.")).toEqual([["provisions-techniques", "provisions techniques"], ["ratio-combine", "ratio\u00a0combiné"], ["franchise", "franchises"]]);
    expect(vus("fr", "Le rapport S/P baisse ; le ROE monte.")).toEqual([["sp", "rapport S/P"], ["roe", "ROE"]]);
    expect(vus("fr", "roe, réassurances et affranchise")).toEqual([["reassurance", "réassurances"]]);
    expect(vus("fr", "le rachat de parts, puis le rachat du contrat pendant l'exercice")).toEqual([["rachat", "rachat"]]);
    expect(vus("en", "Written premiums and the loss ratio")).toEqual([["prime-emise", "Written premiums"], ["sp", "loss ratio"]]);
    expect(vus("ar", "بلغت الأقساط الصادرة وحصة السوق")).toEqual([["prime-emise", "الأقساط الصادرة"], ["part-marche", "وحصة السوق"]]);
  });
});
