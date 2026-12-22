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
    // MAE : aucun état financier publié au CMF, primes connues par le rapport du CGA
    expect(Object.keys(kb.ef[String(kb.companies.find((c) => c.cle === "MAE")!.id)] ?? {})).toHaveLength(0);
    const a = ok(fr("évolution des primes de la mae"));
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
    const a = fr("rentabilite mae");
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
  for (const loc of ["fr", "ar", "en"] as const) {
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

describe("toutes les familles de questions, en français et en arabe", () => {
  const qs = [
    "bonjour", "merci", "primes semestrielles de bna", "résultat net au premier semestre", "sinistres réglés au 3e trimestre",
    "classement des primes cédées", "commissions de star et astree au T2", "nombre de sinistres déclarés de la star",
    "dividende le plus élevé", "per de star depuis 2020", "isin de la star", "action comar", "bourse",
    "évolution de la concentration", "hhi 2010", "évolution de la part de marché de la star", "part de marché star et comar 2024",
    "plus petite part de marché", "part de marché 1990", "évolution du roe de star et comar", "primes de star et comar en 2024",
    "agents de star", "agents de cotunace", "agents 2023 à Sousse", "évolution des agents à Sfax", "classement des agents par gouvernorat",
    "société avec le moins d'agents", "évolution du nombre d'agents", "agents 1999", "densité la plus faible",
    "évolution du taux directeur", "c'est quoi le tmm", "site de la comar", "site de la mae", "est-ce que la star est cotée",
    "sociétés d'assurance vie", "les réassureurs", "c'est quoi la part de marché", "définition de la concentration",
    "c'est quoi un agent", "c'est quoi les indemnisations", "définition du résultat net", "c'est quoi les primes cédées",
    "indemnisations 1980", "évolution des charges techniques sur les 5 dernières années", "évolution du roe du secteur",
    "ratio combiné le pire", "résultat net 2025", "primes de star de 2020 à 2024", "résultat de la star l'an dernier",
    "primes de la carte", "comparer gat et carte", "levier financier de comar", "primes de gat vie au T4",
  ];
  for (const loc of ["fr", "ar"] as const) {
    it(`${loc} : chaque question reçoit une réponse cohérente`, () => {
      for (const q of qs) {
        const a = answer(q, kb, loc);
        expect(a.ok ? a.text.length > 0 || !!a.list : true, q).toBe(true);
        expect(a.sources.every((s) => typeof s.url === "string"), q).toBe(true);
      }
    });
  }
  it("questions arabes variées", () => {
    for (const q of ["مرحبا", "شكرا", "تطور الحصة في السوق لستار", "كثافة الوكلاء", "الوكلاء حسب الولاية", "التضخم", "الشركات المدرجة",
      "شركات التكافل", "تعريف مردودية الأموال الذاتية", "مقارنة مردودية ستار و كومار", "الأقساط الصادرة لستار في 2019", "التركيز في السوق"]) {
      expect(() => arQ(q), q).not.toThrow();
    }
  });
});

describe("questions en anglais", () => {
  const en = (q: string, ctx?: Ctx) => ok(answer(q, kb, "en", ctx));
  it("comprend les tournures courantes, avec les mêmes valeurs qu'en français", () => {
    const digits = (s: string) => s.replace(/[^\d]/g, "");
    for (const [e, f] of [["combined ratio of ASTREE", "ratio combiné d'ASTREE"], ["total assets of STAR", "total actif de la STAR"],
      ["How many agents in Sfax?", "combien d'agents à Sfax"]] as const) {
      expect(digits(en(e).text), e).toBe(digits(ok(fr(f)).text));
    }
    expect(en("policy rate of the central bank").text).toMatch(/\d\.\d\d%/);
  });
  it("suite de conversation, classement, branche et comparaison", () => {
    const a = en("What are the premiums of STAR?");
    expect(en("and in 2023?", a.ctx).text).toMatch(/STAR in 2023/);
    expect(en("Top 5 companies by premiums").list).toHaveLength(5);
    expect(en("health insurance trend").text).toMatch(/Health in \d{4}/);
    expect(en("Compare STAR and GAT").table?.head).toEqual(["", "STAR", "GAT"]);
  });
  it("aucun mot, signe ou nombre écrit à la française dans les réponses", () => {
    for (const q of ["hello", "thanks", "What is the market share of COMAR in 2024?", "what is the combined ratio?", "ROE of BH Assurance", "inflation", "market concentration",
      "star dividend", "claims paid by STAR Q3 2026", "which insurers are listed on the stock exchange", "life insurance premiums in 2025", ...getPlusDict("en").assistant.ex]) {
      const a = en(q);
      const all = [a.text, ...(a.list ?? []), ...(a.suggestions ?? []), ...(a.table ? [...a.table.head, ...a.table.rows.flat()] : []), ...a.sources.map((s) => s.label)].join("\n");
      expect(all, q).not.toMatch(/\b(le|les|des|une|avec|primes|sinistres|exercice|MDT|états)\b| :|\d,\d(?!\d\d)|\d %|undefined/i);
    }
  });
});
