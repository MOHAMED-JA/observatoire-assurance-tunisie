// Assistant : phrases libres (fautes, synonymes, arabe, derja, suites de conversation) sur les vraies données.
import { describe, expect, it } from "vitest";
import { answer, editDistance, findCompany, norm, wordMatch, type Answer, type Ctx } from "@/lib/assistant";
import { getPlusDict } from "@/lib/i18n-plus";
import { rankPassages } from "@/lib/report-search";
import { kb } from "./assistant-kb";

const fr = (q: string, ctx?: Ctx) => answer(q, kb, "fr", ctx);
const arQ = (q: string, ctx?: Ctx) => answer(q, kb, "ar", ctx);
const lastEf = (cid: number, key: string) => Object.entries(kb.ef[String(cid)] ?? {}).filter(([, e]) => e.p[key] != null).map(([y]) => Number(y)).sort().at(-1)!;
const ok = (a: Answer) => { expect(a.ok, JSON.stringify(a)).toBe(true); return a; };

describe("analyse du texte", () => {
  it("normalise le français et l'arabe", () => {
    expect(norm("Résultat NET")).toBe("resultat net");
    expect(norm("الأقساط الصادرة")).toBe("الاقساط الصادره");
    expect(norm("٢٠٢٤")).toBe("2024");
  });
  it("tolère les fautes de frappe sans confondre les mots courts", () => {
    expect(editDistance("sinistralitee", "sinistralite", 2)).toBe(1);
    expect(wordMatch("resulta", "resultat")).toBeGreaterThan(0);
    expect(wordMatch("comarr", "comar")).toBeGreaterThan(0);
    expect(wordMatch("gat", "bat")).toBe(0);
    expect(wordMatch("لستار", "ستار")).toBe(2);
    expect(wordMatch("لكومار", "كومار")).toBe(2);
  });
  it("retient la société la plus précise", () => {
    expect(findCompany("primes de maghrebia vie", kb.companies)?.cle).toBe("MAGHREBIA VIE");
    expect(findCompany("الأقساط الصادرة لستار", kb.companies)?.cle).toBe("STAR");
    expect(findCompany("la carte des agents", kb.companies)).toBeUndefined();
  });
});

describe("questions libres", () => {
  it("« Résultat comar » donne le résultat net de COMAR avec sa source", () => {
    const y = lastEf(11, "RN");
    const a = ok(fr("Résultat comar"));
    expect(a.text).toMatch(new RegExp(`^Résultat net.* de COMAR en ${y} : [\\d  ,]+ MDT`));
    expect(a.sources[0]?.url).toMatch(/^https:\/\/www\.cmf\.tn\//);
  });
  it("comprend une phrase avec fautes et un exercice", () => {
    const a = ok(fr("resulta net de la star 2023"));
    expect(a.text).toContain("STAR en 2023");
  });
  it("compare deux sociétés dans un tableau", () => {
    const a = ok(fr("comparer star et comar"));
    expect(a.table?.head).toEqual(["", "STAR", "COMAR"]);
    expect(a.table?.rows.length).toBeGreaterThan(4);
    expect(a.sources.length).toBe(2);
  });
  it("montre l'évolution, même sans états financiers lus (primes du CGA)", () => {
    const a = ok(fr("évolution des primes de gat"));
    expect(a.text).toContain("CGA");
    expect(a.list?.length).toBeGreaterThan(0);
  });
  it("classe les sociétés par rentabilité", () => {
    const a = ok(fr("quelle compagnie est la plus rentable"));
    expect(a.text).toMatch(/Classement par rentabilité/);
    expect(a.list?.length).toBe(5);
  });
  it("pour un ratio où bas est mieux, « le meilleur » classe du plus bas au plus haut", () => {
    const a = ok(fr("meilleur ratio combiné"));
    const v = a.list!.map((l) => Number(l.split(" : ")[1]!.replace(/[^\d,]/g, "").replace(",", ".")));
    expect(v).toEqual([...v].sort((x, y) => x - y));
  });
  it("explique un ratio avec sa formule", () => {
    const a = ok(fr("c'est quoi le ratio combiné"));
    expect(a.text).toContain("Formule");
    expect(a.text).toContain("Primes acquises");
    ok(fr("chnowa el ratio combiné"));
  });
  it("suit la conversation : « et en 2022 ? », « et la comar ? », « et son roe ? »", () => {
    const a1 = ok(fr("primes de star"));
    const a2 = ok(fr("et en 2022 ?", a1.ctx));
    expect(a2.text).toContain("STAR en 2022");
    const a3 = ok(fr("et la comar ?", a2.ctx));
    expect(a3.text).toContain("COMAR en 2022");
    const a4 = ok(fr("et son roe ?", a3.ctx));
    expect(a4.text).toMatch(/ROE.*COMAR en 2022/);
  });
  it("indicateurs trimestriels, marché par branche, agents, taux, Bourse", () => {
    expect(ok(fr("primes de star au T3")).text).toMatch(/STAR au T3 \d{4}/);
    expect(ok(fr("primes auto du marché en 2022")).text).toMatch(/Automobile en 2022/);
    expect(ok(fr("Combien d'agents à Sfax ?")).text).toMatch(/^Sfax : \d+ agents/);
    expect(ok(fr("agents en tunisie")).text).toMatch(/^\d+ agents généraux d'assurance en Tunisie/);
    expect(ok(fr("densité des agents")).list?.length).toBeGreaterThan(3);
    expect(ok(fr("combien vaut l'euro")).sources[0]?.label).toBe("BCT");
    expect(ok(fr("per de star")).text).toMatch(/PER/);
    expect(ok(fr("concentration du marché")).text).toMatch(/Herfindahl/);
    expect(ok(fr("liste des sociétés cotées")).list?.length).toBeGreaterThan(3);
    expect(ok(fr("takaful")).list?.length).toBeGreaterThan(1);
  });
  it("fiche d'une société citée seule", () => {
    const a = ok(fr("astree"));
    expect(a.list?.some((l) => l.startsWith("Primes émises"))).toBe(true);
  });
});

describe("arabe et derja", () => {
  it("valeur, comparaison, définition et évolution en arabe", () => {
    expect(ok(arQ("النتيجة الصافية لكومار في 2023")).text).toContain("COMAR سنة 2023");
    expect(ok(arQ("ارباح كومار")).text).toContain("COMAR");
    expect(ok(arQ("مقارنة ستار و كومار")).table?.head).toEqual(["", "STAR", "COMAR"]);
    expect(ok(arQ("ما هي النسبة المجمعة؟")).text).toContain("الصيغة");
    expect(ok(arQ("تطور الأقساط الصادرة لستار")).list?.length).toBeGreaterThan(2);
    expect(ok(arQ("نسبة الفائدة المديرية للبنك المركزي")).sources[0]?.label).toBe("BCT");
  });
  it("comprend la derja en lettres latines", () => {
    expect(ok(fr("9adech el benefice mta3 star")).text).toContain("STAR");
  });
});

describe("ne jamais inventer", () => {
  it("une question hors sujet n'a pas de réponse chiffrée, seulement des mots à chercher dans les rapports", () => {
    const a = fr("Quelle est la capitale du Japon ?");
    expect(a.ok).toBe(false);
    expect(a.text).toBe("");
    expect(a.search).toEqual(["capitale", "japon"]);
  });
  it("une valeur absente est signalée comme non disponible", () => {
    const a = fr("rentabilite carte");
    expect(a.ok).toBe(false);
    expect(a.text).toMatch(/non disponible/);
  });
  it("les passages des rapports demandent tous les mots (deux au plus) ou la moitié", () => {
    const reports = [{ slug: "x", pages: ["La réassurance cédée progresse.", "Autre sujet sans rapport."] }];
    expect(rankPassages(["reassurance", "cedee"], reports).map((p) => p.page)).toEqual([1]);
    expect(rankPassages(["capitale", "japon"], [{ slug: "y", pages: ["Le Japon, 4e marché mondial."] }])).toEqual([]);
    expect(rankPassages(["reassurance", "cedee", "japon"], reports).length).toBe(1);
  });
});

describe("les exemples proposés reçoivent une réponse", () => {
  for (const loc of ["fr", "ar"] as const) {
    for (const q of getPlusDict(loc).assistant.ex) {
      it(`${loc} : ${q}`, () => { ok(answer(q, kb, loc)); });
    }
  }
});

describe("contexte", () => {
  it("une nouvelle question complète n'hérite pas de l'indicateur précédent", () => {
    const a1 = ok(fr("c'est quoi les primes cédées"));
    const a2 = ok(fr("comparer star et comar", a1.ctx));
    expect(a2.table?.rows.some((r) => r[0] === "Résultat net")).toBe(true);
  });
  it("une année seule reprend la question précédente", () => {
    const a1 = ok(fr("agents à Sfax"));
    expect(ok(fr("2023", a1.ctx)).text).toMatch(/^Sfax : \d+ agents.* 2023/);
  });
});
