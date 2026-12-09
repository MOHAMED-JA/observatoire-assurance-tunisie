// Assistant à règles : questions types sur les vraies données exportées.
import { describe, expect, it } from "vitest";
import { answer, findCompany, norm } from "@/lib/assistant";
import { buildKb } from "@/lib/assistant-kb";
import type { Agents, Analysis, Company, Market, Rate } from "@/lib/types";
import { load } from "./load";

const kb = buildKb(load<Company[]>("companies.json"), load<Analysis>("analyse.json"), load<Market>("market.json"),
  load<Agents>("agents.json"), load<Record<string, Rate>>("rates.json"));

describe("assistant", () => {
  it("normalise le français et l'arabe", () => {
    expect(norm("Résultat NET")).toBe("resultat net");
    expect(norm("الأقساط الصادرة")).toBe("الاقساط الصادره");
  });
  it("retient la société la plus précise", () => {
    expect(findCompany(` ${norm("primes de maghrebia vie")} `, kb.companies)?.nom).toBe("ASSURANCES MAGHREBIA VIE");
    expect(findCompany(` ${norm("الأقساط الصادرة لستار")} `, kb.companies)?.nom).toBe("STAR");
  });
  it("répond avec la valeur et sa source pour un poste des états financiers", () => {
    const y = Object.keys(kb.ef["5"] ?? {}).sort().at(-1)!;
    const a = answer(`Résultat net de STAR en ${y}`, kb, "fr");
    expect(a.ok).toBe(true);
    expect(a.text).toContain(`STAR en ${y}`);
    expect(a.source?.url).toMatch(/^https:\/\/www\.cmf\.tn\//);
  });
  it("classe les parts de marché", () => {
    const a = answer("Quelle société a la plus grande part de marché ?", kb, "fr");
    expect(a.ok).toBe(true);
    expect(a.list?.length).toBe(5);
    expect(a.source?.label).toMatch(/^CGA/);
  });
  it("répond en arabe sur le taux directeur", () => {
    const a = answer("نسبة الفائدة المديرية للبنك المركزي", kb, "ar");
    expect(a.ok).toBe(true);
    expect(a.source?.label).toBe("BCT");
  });
  it("agents par gouvernorat", () => {
    if (!kb.agents) return;
    const a = answer("Combien d'agents à Sfax ?", kb, "fr");
    expect(a.ok).toBe(true);
    expect(a.text).toMatch(/^Sfax : \d+ agents/);
  });
  it("ne devine pas une question hors sujet", () => {
    expect(answer("Quelle est la capitale du Japon ?", kb, "fr").ok).toBe(false);
  });
});

import { getPlusDict } from "@/lib/i18n-plus";

describe("les exemples proposés reçoivent une réponse", () => {
  for (const loc of ["fr", "ar"] as const) {
    for (const q of getPlusDict(loc).assistant.ex) {
      it(`${loc} : ${q}`, () => {
        const a = answer(q, kb, loc);
        expect(a.ok, `${q} → ${JSON.stringify(a)}`).toBe(true);
      });
    }
  }
});
