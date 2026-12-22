import { describe, expect, it } from "vitest";
import { load } from "./load";
import { kb } from "./assistant-kb";
import type { Kb } from "@/lib/assistant-kb";
import type { Ctx } from "@/lib/assistant";
import type { Market } from "@/lib/types";
import { arithmetic, findProvisions, isFollow, questionLang, reply, spoken } from "@/lib/copilot-brain";
import { pickHeard, run } from "@/lib/copilot-engine";
import { fmtNumber, type SiteLocale } from "@/lib/format";

const K = kb as Kb;
const market = load<Market>("market.json");
const id = (cle: string) => K.companies.find((c) => c.cle === cle)!.id;
const ask = (q: string, locale: SiteLocale = "fr", prev?: Ctx) => reply(q, { kb: K, locale, prev, load: async (n) => load(n) });
const mdt = (v: number) => fmtNumber(v, "fr", 1)!;
const total = market.secteur!.primes_totales_md;
const last = total.at(-1)!;

describe("copilote : ne répond jamais à côté", () => {
  it("phrases familières : la bonne question, pas un mot attrapé au passage", async () => {
    expect((await ask("fais-moi un topo sur Astrée")).text).toMatch(/^ASTREE a gagné/);
    expect((await ask("fais-moi un topo sur le marché")).text).toMatch(/^Le marché a collecté/);
    expect((await ask("dans quel domaine STAR est la plus présente")).text).toContain("première branche");
    expect((await ask("j'ai cabossé ma voiture je dois prévenir sous combien de jours")).text).not.toContain("parc automobile");
    expect((await ask("combien ça va me coûter par mois")).ok).toBe(false);
    expect((await ask("évolution du marché sur 5 ans")).text).toMatch(new RegExp(`entre ${last.annee - 5} et ${last.annee}`));
    expect(findProvisions("l'assureur peut-il résilier mon contrat", "fr")[0]!.x.num).toBe("11");
    expect(findProvisions("comment résilier mon contrat", "fr")[0]!.x.num).toBe("5");
  });
  it.each(["quelle est la capitale de la Tunisie", "quel temps fait-il demain", "qui a gagné le match hier", "raconte-moi une blague", "combien gagne un agent d'assurance", "2024", "what is the weather tomorrow"])("avoue : %s", async (q) => {
    const r = await ask(q);
    expect(r.ok).toBe(false);
    expect(r.suggestions!.length).toBeGreaterThan(1);
  });
  it.each([["combien coûte une assurance auto", /tarifs/], ["qui est le directeur général de la STAR", /pas dans les données/], ["quel est le cours de l'action STAR", /pas le cours/], ["sinistres incendie en 2024", /n'est pas disponible/]])("dit pourquoi : %s", async (q, re) => {
    const r = await ask(q);
    expect(r.ok).toBe(false);
    expect(r.text).toMatch(re);
  });
  it("chaque question proposée obtient une réponse, dans les trois langues", async () => {
    const seeds: [string, SiteLocale][] = [["xyz", "fr"], ["xyz", "ar"], ["xyz", "en"], ["que peux-tu faire", "fr"], ["ماذا تستطيع أن تفعل", "ar"], ["what can you do", "en"], ["que penses-tu de STAR", "fr"], ["ما رأيك في ستار", "ar"], ["what do you think of STAR", "en"], ["résumé du marché", "fr"], ["ملخص السوق", "ar"], ["summary of the market", "en"], ["quelle est la meilleure compagnie", "fr"], ["which company is the best", "en"], ["combien coûte une assurance", "fr"], ["c'est quoi le ratio combiné", "fr"], ["what is a combined ratio", "en"], ["quelle est la densité d'assurance", "fr"], ["comment résilier mon contrat", "fr"], ["je veux souscrire une assurance", "fr"], ["وين نلقى وكيل", "ar"], ["I need car insurance", "en"], ["prime moyenne auto", "fr"], ["est-ce que l'assurance incendie est obligatoire", "fr"], ["est-ce que le takaful progresse", "fr"]];
    for (const [s, l] of seeds) for (const q of (await ask(s, l)).suggestions ?? []) {
      const r = await run(q, { kb: K, locale: l, base: "", bench: K.companies.map((c) => c.id), benchYears: [2024, 2025], branchIds: [], load: async (n) => load(n) });
      expect(r.reply.ok, `${s} → ${q} : ${r.reply.text}`).toBe(true);
    }
  });
});

describe("copilote : raisonnement sur les chiffres", () => {
  it("avis sur une compagnie : forces, points à surveiller, source, pas un conseil", async () => {
    const r = await ask("que penses-tu de COMAR");
    expect(r.text).toMatch(/Points forts : .*secteur/);
    expect(r.text).toContain("À surveiller");
    expect(r.text).toContain("pas un conseil");
    expect(r.text).toContain(mdt(Number(K.ef[String(id("COMAR"))]!["2025"]!.p.RN) / 1e6));
    expect(r.sources.length).toBeGreaterThan(0);
  });
  it("seuil : liste exactement les compagnies au-dessus", async () => {
    const want = K.companies.filter((c) => Number(K.ef[String(c.id)]?.["2025"]?.r.roe ?? 0) > 0.15).length;
    const r = await ask("quelles compagnies ont un ROE supérieur à 15 % en 2025");
    expect(r.text).toMatch(new RegExp(`^${want} compagnies`));
    expect(r.list).toHaveLength(want);
  });
  it("somme, écart, part d'une branche, tête du marché", async () => {
    const p = K.parts[0]!, v = (c: string) => Number(p.parts.find((x) => x.id === id(c))!.mdt), pct = (c: string) => Number(p.parts.find((x) => x.id === id(c))!.pct);
    expect((await ask("part de marché de STAR plus COMAR")).text).toContain(fmtNumber(pct("STAR") + pct("COMAR"), "fr", 2)!);
    expect((await ask("la différence entre STAR et COMAR en primes")).text).toContain(mdt(v("STAR") - v("COMAR")));
    const b = market.secteur!.branches!.annees.at(-1)!.total as Record<string, string>;
    expect((await ask("quel est le poids de l'automobile dans le marché")).text).toContain(fmtNumber((Number(b.auto) / Number(b.total_directes)) * 100, "fr", 1)!);
    expect((await ask("quel pourcentage du marché pour les 3 premières compagnies")).text).toContain("3 premières");
  });
  it("progression : série de la FTUSA, base trop petite écartée", async () => {
    const r = await ask("quelle compagnie a le plus progressé en 2024");
    expect(r.text).toContain("entre 2023 et 2024");
    expect(r.list!.join()).not.toMatch(/\d{5,} %|\d \d{3} \d{3},/);
    const s = await ask("évolution des primes de STAR depuis 2010");
    expect(s.list![0]).toMatch(/^2010/);
  });
  it("marché : hausse depuis une année, année ancienne, oui ou non", async () => {
    const a = total.find((x) => x.annee === 2015)!;
    const r = await ask("les primes ont augmenté de combien depuis 2015");
    expect(r.text).toContain(fmtNumber((Number(last.valeur) / Number(a.valeur) - 1) * 100, "fr", 1)!);
    expect((await ask("primes du marché en 2010")).text).toContain(mdt(Number(total.find((x) => x.annee === 2010)!.valeur)));
    expect((await ask("le marché auto a-t-il baissé en 2020")).text).toMatch(/^Non, .*augmenté/);
  });
  it("comptes d'une branche, parc automobile, effectif, pays voisins, pertes", async () => {
    expect((await ask("combien de sinistres auto en 2025")).text).toContain(mdt(1082.288));
    expect((await ask("combien de voitures sont assurées")).text).toContain("véhicules en");
    expect((await ask("combien d'employés à la STAR")).text).toMatch(/STAR emploie \d+ personnes/);
    expect((await ask("Tunisie ou Maroc qui a le plus grand marché")).text).toMatch(/PIB.*monnaies/);
    expect((await ask("quelles compagnies ont perdu de l'argent en 2024")).text).toMatch(/^Aucune|en perte/);
  });
});

describe("copilote : questions inédites relevées à l'essai", () => {
  it("ne répond pas « auto » à une question sur une autre assurance obligatoire", async () => {
    const r = await ask("est-ce que l'assurance incendie est obligatoire");
    expect(r.ok).toBe(false);
    expect(r.text).toContain("que pour l'automobile");
  });
  it("oui ou non quand on demande si une compagnie dépasse l'autre", async () => {
    const roe = (c: string) => Number(K.ef[String(id(c))]!["2025"]!.r.roe);
    expect((await ask("est-ce que CARTE est plus rentable que ASTREE")).text).toMatch(roe("CARTE") > roe("ASTREE") ? /^Oui : CARTE/ : /^Non : CARTE/);
    expect((await ask("est-ce que ASTREE est plus rentable que CARTE")).text).toMatch(roe("ASTREE") > roe("CARTE") ? /^Oui : ASTREE/ : /^Non : ASTREE/);
    expect((await ask("is STAR bigger than GAT", "en")).text).toMatch(/^Yes: STAR/);
  });
  it("corrige une affirmation fausse, et ne cite l'inflation du jour que pour la dernière année", async () => {
    expect((await ask("pourquoi le résultat de STAR a baissé en 2025")).text).toMatch(/^En fait, non/);
    expect((await ask("le marché a-t-il augmenté")).text).toContain("inflation");
    expect((await ask("que s'est-il passé en 2020")).text).not.toContain("inflation");
  });
  it("classement : le meilleur ratio combiné en tête, sauf si on demande le plus élevé", async () => {
    const v = (x: string) => Number(/: ([\d,]+)/.exec(x)![1]!.replace(",", "."));
    const best = (await ask("classement des compagnies par ratio combiné")).list!, high = (await ask("quelle compagnie a le ratio combiné le plus élevé")).list!;
    expect(v(best[0]!)).toBeLessThan(v(best[1]!));
    expect(v(high[0]!)).toBeGreaterThan(v(high[1]!));
  });
  it("garde le fil même après un « non disponible »", async () => {
    const a = await ask("le ratio combiné de MAE est-il bon");
    expect(a.ok).toBe(false);
    expect((await ask("et celui de STAR", "fr", a.ctx)).text).toContain("Ratio combiné de STAR");
  });
  it("takaful, souscription, loi de finances", async () => {
    expect((await ask("est-ce que le takaful progresse")).text).toMatch(/^(Oui|Non)\. Les primes des 3 compagnies takaful/);
    expect((await ask("je veux souscrire une assurance santé")).page).toBe("agents/");
    expect((await ask("loi de finances 2026")).page).toBe("reglementation/lois-de-finances/");
    expect((await ask("شنية أكثر شركة رابحة", "ar")).list!.length).toBeGreaterThan(2);
  });
});

describe("copilote : droit, vocabulaire, conversation", () => {
  it.each([["comment résilier mon contrat d'assurance", "Résilier"], ["quel est le délai pour déclarer un sinistre", "Déclarer à temps"], ["ma voiture a été volée que dois-je faire", "Déclarer à temps"], ["que se passe-t-il si je ne paie pas ma prime", "Prime impayée"], ["est-ce que l'assurance auto est obligatoire", "L'assurance auto est obligatoire"], ["que dit l'article 14", "Deux ans pour agir"]])("%s", async (q, titre) => {
    const r = await ask(q);
    expect(r.text.startsWith(titre), r.text).toBe(true);
    expect(r.sources[0]!.label).toContain("Code des assurances, article");
    expect(findProvisions(q, "fr")[0]!.score).toBeGreaterThan(2);
  });
  it("définitions, calcul, identité", async () => {
    expect((await ask("c'est quoi une prime")).text).toMatch(/^Prime émise/);
    expect((await ask("c'est quoi la franchise")).text).toContain("définition générale");
    expect((await ask("combien font 25 fois 4")).text).toBe("25 × 4 = 100.");
    expect(arithmetic("15 % de 480")!.v).toBe(72);
    expect(arithmetic("2024 - 2025")).toBeNull();
    expect((await ask("qui es-tu")).text).toContain("indépendant");
  });
  it("suite de conversation : garde la question, change la compagnie, l'année ou la branche", async () => {
    const chain = async (qs: string[], l: SiteLocale = "fr") => { let c: Ctx | undefined, t = ""; for (const q of qs) { const r = await ask(q, l, c); t = r.text; c = r.ok ? r.ctx ?? c : c; } return t; };
    expect(await chain(["que penses-tu de STAR", "et la GAT"])).toMatch(/^GAT a gagné/);
    expect(await chain(["poids de l'automobile dans le marché", "et la santé"])).toContain("santé");
    expect(await chain(["quelle compagnie a le plus progressé en 2024", "et en 2023"])).toContain("entre 2022 et 2023");
    expect(await chain(["primes de STAR en 2024", "et la BH", "et en 2022"])).toContain("BH ASSURANCE en 2022");
    expect(await chain(["premiums of STAR in 2024", "and COMAR"], "en")).toContain("COMAR in 2024");
    expect(isFollow("وضع السوق", K, "ar")).toBe(false);
  });
});

describe("copilote : langues, dialecte et voix", () => {
  it.each([["شنوة أحسن شركة تأمين", /يتوقف/], ["قداش عملت ستار أرباح", /STAR/], ["كيفاش نفسخ العقد", /فسخ العقد كل سنة/], ["شكون أكبر شركة تأمين", /2025/], ["قداش من كرهبة في تونس", /عربة/]])("tunisien : %s", async (q, re) => {
    const r = await ask(q, "ar");
    expect(r.ok).toBe(true);
    expect(`${r.text} ${r.list?.join(" ")}`).toMatch(re);
  });
  it.each(["chkoun akber charika", "ahsen charika ta2min", "9adech rib7 star"])("tunisien en lettres latines : %s", async (q) => expect((await ask(q)).ok).toBe(true));
  it("répond dans la langue de la question, et en anglais sur la page anglaise", async () => {
    expect(questionLang("ما رأيك في كومار", "fr")).toBe("ar");
    expect(questionLang("what do you think of STAR", "fr")).toBe("en");
    expect(questionLang("que penses-tu de STAR", "en")).toBe("fr");
    expect(questionLang("STAR 2024", "ar")).toBe("ar");
    expect((await ask("how many employees does STAR have", "en")).text).toMatch(/STAR employs \d+ people/);
  });
  it("comparaison de deux compagnies en tableau, même après une autre question", async () => {
    const r = await ask("comparer star et astree", "fr", (await ask("résultat comar en 2023")).ctx);
    expect(r.table!.head).toEqual(["", "STAR", "ASTREE"]);
  });
  it("lit les premiers résultats d'un classement et développe les unités", async () => {
    const r = await ask("qui a le plus grand chiffre d'affaires");
    const s = spoken(r, "fr").join(" ");
    expect(s).toContain("STAR");
    expect(s).toContain("millions de dinars");
    expect(s).not.toContain("MDT");
  });
  it("choisit la phrase entendue la plus compréhensible", () => {
    expect(pickHeard(["primes de start en deux mille", "primes de STAR en 2024"], K, "fr")).toBe("primes de STAR en 2024");
    expect(pickHeard(["primes de COMAR", "primes de COMAR"], K, "fr")).toBe("primes de COMAR");
  });
});
