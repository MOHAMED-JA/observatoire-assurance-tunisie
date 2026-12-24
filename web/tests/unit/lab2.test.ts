import { describe, expect, it } from "vitest";
import writeXlsxFile from "write-excel-file/node";
import { load } from "./load";
import { kb } from "./assistant-kb";
import { prepareBenchmark } from "@/lib/benchmark";
import { LIMITS, RULES, investigate } from "@/lib/detective";
import { checkText, factIndex, readNumber, sectorFacts } from "@/lib/factcheck";
import { runners } from "@/lib/goal";
import { NEUTRAL, YEARS, drawEvents, marketPace, medals, play, starts } from "@/lib/manager";
import { amount, buildMyMarket, guessField, ratioOf, readCsv, readLines, readXlsx } from "@/lib/my-figures";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { companySheet, llmsFull, llmsTxt, withSheet } from "@/lib/ai-pages";
import type { Analysis, Company, Market } from "@/lib/types";

const market = load<Market>("market.json"), analysis = load<Analysis>("analyse.json");
const bm = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const names = Object.fromEntries(load<{ id: number; nom: string }[]>("companies.json").map((c) => [c.id, c.nom]));

describe("détecteur de faux chiffres", () => {
  const index = factIndex(kb, sectorFacts(market.secteur as never, 2010));
  const top = market.secteur!.parts.find((p) => p.annee === 2025)!;
  const star = Number(top.societes.find((s) => s.company_id === 5)!.primes_dt) / 1e6;
  const check = (t: string, en = false) => checkText(t, kb, index, en, 2026);
  const brief = (t: string, en = false) => check(t, en).map((c) => `${c.verdict}:${c.metric}`);
  it("lit les nombres français, anglais et leur précision", () => {
    expect(readNumber("1 234,5")).toEqual({ v: 1234.5, step: 0.1 });
    expect(readNumber("1.234.567")).toEqual({ v: 1234567, step: 1 });
    expect(readNumber("1,234", true)).toEqual({ v: 1234, step: 1 });
    expect(readNumber("4,2").v).toBe(4.2);
  });
  it("confirme un vrai chiffre, à l'arrondi près, et contredit un faux", () => {
    expect(brief(`En 2025, la STAR a réalisé ${star.toFixed(0)} MDT de primes.`)).toEqual(["match:ef:CA"]);
    const [f] = check(`En 2025, la STAR a réalisé ${(star * 1.2).toFixed(0)} MDT de primes.`);
    expect(f!.verdict).toBe("differs");
    expect(f!.fact!.v / 1e6).toBeCloseTo(star, 0);
    expect(f!.fact!.url).toMatch(/^https/);
  });
  it("chaque nombre garde sa compagnie, son indicateur et sa place dans le texte", () => {
    const t = `En 2025, la STAR a réalisé 483 MDT de primes et un résultat net de 39,9 MDT. La COMAR suit avec 282 millions de dinars.`;
    const c = check(t);
    expect(c.map((x) => [x.company, x.metric])).toEqual([[5, "ef:CA"], [5, "ef:RN"], [11, "ef:CA"]]);
    expect(c.map((x) => t.slice(x.start, x.end))).toEqual(["483 MDT", "39,9 MDT", "282 millions de dinars"]);
  });
  it("« de la compagnie STAR » ne cache pas l'indicateur", () => {
    expect(brief("En 2025, le ratio combiné de la compagnie STAR est de 55 %.")).toEqual(["differs:r:combine"]);
    expect(brief(`En 2025, les primes de la compagnie STAR sont de ${star.toFixed(0)} MDT.`)).toEqual(["match:ef:CA"]);
  });
  it("tableaux : chaque valeur garde sa ligne, sa colonne et sa place", () => {
    const t = `Classement\nCompagnie\tPrimes 2025 (MDT)\tPart 2025\tRang 2025\nSTAR\t${star.toFixed(1).replace(".", ",")}\t11,4 %\t1\nBIAT\t999,9\t7,5%\t2`;
    const c = check(t);
    expect(c.map((x) => `${x.company}:${x.metric}:${x.verdict}`)).toEqual(["5:ef:CA:match", "5:share:match", "5:share:match", "9:ef:CA:differs", "9:share:match", "9:share:match"]);
    expect(c.every((x) => t.slice(x.start, x.end) === x.raw)).toBe(true);
    // indicateurs en ligne, années en colonne, compagnie dans le titre
    const f = check("STAR, états financiers\n\t2024\t2025\nRatio combiné\t104,4 %\t55 %");
    expect(f.map((x) => [x.company, x.metric, x.year, x.verdict])).toEqual([[5, "r:combine", 2024, "match"], [5, "r:combine", 2025, "differs"]]);
  });
  it("rang, évolution, part de marché et arabe", () => {
    expect(brief("STAR est le n° 1 du marché.")).toEqual(["match:share"]);
    expect(brief("GAT est le n° 1 du marché.")).toEqual(["differs:share"]);
    const [g] = check("Les primes de BH Assurance ont progressé de 30 % en 2025.");
    expect([g!.kind, g!.verdict, g!.prev?.y]).toEqual(["growth", "differs", 2024]);
    expect(brief("بلغت أقساط شركة ستار ٤٨٣ مليون دينار سنة 2025.")).toEqual(["match:ef:CA"]);
    expect(brief("In 2025, STAR wrote premiums of 483 million dinars.", true)).toEqual(["match:ef:CA"]);
  });
  it("ce qui n'est pas reconnu ou pas publié reste invérifiable, jamais faux", () => {
    expect(brief("Le site a reçu 5 000 visiteurs.")).toEqual(["unknown:null"]);
    expect(check("GAT est n° 2 avec 350 MDT.").map((c) => [c.verdict, c.why])).toEqual([["differs", undefined], ["unknown", "metric"]]);
    expect(check("La STAR a dépensé 12 MDT en publicité.").every((c) => c.verdict !== "differs")).toBe(true);
    expect(check("En 2031, la STAR aura 900 MDT de primes.")[0]!.verdict).toBe("unknown");
    expect(check("L'article 58 du code des assurances date du 9 mars 1992.")).toEqual([]);
  });
  it("tous les chiffres publiés de 2025 se confirment eux-mêmes", () => {
    let n = 0;
    for (const s of top.societes.filter((x) => x.company_id !== null)) {
      const v = (Number(s.primes_dt) / 1e6).toFixed(1).replace(".", ",");
      const [c] = check(`Les primes de ${names[s.company_id!]} atteignent ${v} MDT en 2025.`);
      expect([names[s.company_id!], c?.verdict, c?.company]).toEqual([names[s.company_id!], "match", s.company_id]);
      n++;
    }
    expect(n).toBeGreaterThan(18);
  });
});

describe("détective du marché", () => {
  const cases = investigate(analysis, market, bm);
  it("chaque dossier a des indices chiffrés et sourcés, et dépasse le seuil annoncé", () => {
    expect(cases.length).toBeGreaterThan(5);
    for (const c of cases) {
      expect(RULES).toContain(c.rule);
      expect(c.clues.length).toBeGreaterThanOrEqual(2);
      for (const k of c.clues) { expect(Number.isFinite(k.value)).toBe(true); expect(k.url).toMatch(/^https?:/); }
      if (c.rule === "share") expect(Math.abs(c.facts.d!)).toBeGreaterThanOrEqual(LIMITS.shareMove);
      if (c.rule === "rescued") expect(c.facts.c! / 100).toBeGreaterThanOrEqual(LIMITS.combined);
    }
    expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
  });
  it("retrouve une anomalie glissée dans les comptes (DEMO-TEST)", () => {
    const demo = structuredClone(analysis), s = demo.societes.find((x) => x.company_id === 5)!;
    const last = s.exercices.reduce((x, y) => (y.annee > x.annee ? y : x));
    last.postes.CA!.valeur = String(Number(last.postes.CA!.valeur) * 1.3);
    last.postes.RN!.valeur = "5000000";
    const found = investigate(demo, market, bm).filter((c) => c.company === 5 && c.year === last.annee).map((c) => c.rule);
    expect(found).toEqual(expect.arrayContaining(["sources", "opposite"]));
  });
});

describe("dirigez une compagnie", () => {
  const r = runners(market.secteur!.parts, names), pace = marketPace(r.list);
  const life = new Set(bm.entites.filter((e) => e.categorie === "vie").map((e) => Number(e.id.slice(1))));
  const all = starts(analysis, names, life, r.list);
  it("part de vrais comptes : sans événement ni décision, le résultat suit les primes et les placements", () => {
    expect(all.length).toBeGreaterThan(8);
    for (const s of all) {
      const [t] = play(s, r.list, pace, ["calm"], [NEUTRAL]);
      const net = (primes: number) => { const g = primes * (1 - s.sp - s.frais + s.autres) + s.placements * s.rendement; return g > 0 ? g * (1 - s.impot) : g; };
      expect(net(s.primes)).toBeCloseTo(s.resultat, 1);
      expect(t!.resultat).toBeCloseTo(net(s.primes * (1 + pace)), 6);
    }
  });
  it("même partie, mêmes événements ; le pilote automatique ne gagne pas contre lui-même", () => {
    expect(drawEvents(42)).toEqual(drawEvents(42));
    expect(new Set(drawEvents(7)).size).toBe(YEARS);
    const e = drawEvents(3), auto = play(all[0]!, r.list, pace, e, Array(YEARS).fill(NEUTRAL));
    expect(medals(auto, auto)).toMatchObject({ profit: false, share: false });
  });
  it("aucune décision n'est toujours gagnante : le tarif aide le résultat mais coûte des parts", () => {
    const e = drawEvents(3), s = all[0]!, go = (price: number) => play(s, r.list, pace, e, Array(YEARS).fill({ ...NEUTRAL, price }));
    expect(go(5).at(-1)!.part).toBeLessThan(go(0).at(-1)!.part);
    expect(go(-10).at(-1)!.part).toBeGreaterThan(go(0).at(-1)!.part);
    expect(go(-10).at(-1)!.capitaux).toBeLessThan(go(0).at(-1)!.capitaux);
  });
});

describe("mes chiffres face au marché", () => {
  it("reconnaît les libellés usuels sans confondre avec les montants cédés", () => {
    expect(["Primes émises", "Charge de sinistres", "Résultat net de l'exercice", "Total du bilan", "الأقساط المكتسبة", "Written premiums", "FG", "Primes cédées", "Effectif"].map(guessField)).toEqual(["CA", "CS", "RN", "TA", "PA", "CA", "FG", null, null]);
  });
  it("lit les nombres comptables", () => {
    expect(["1 234,5", "(1.234.567)", "1,234,567.8", "12,5", "abc", ""].map(amount)).toEqual([1234.5, -1234567, 1234567.8, 12.5, null, null]);
  });
  it("lit un vrai fichier xlsx et un csv, et retrouve les ratios publiés d'une compagnie", async () => {
    const my = buildMyMarket(analysis, market.secteur!.parts as never);
    const s = analysis.societes.find((x) => x.company_id === 1)!, e = s.exercices.find((x) => x.annee === my.annee)!;
    const rows: [string, number][] = ([["Primes émises", "CA"], ["Primes acquises", "PA"], ["Charge de sinistres", "CS"], ["Frais de gestion", "FG"], ["Résultat net", "RN"], ["Capitaux propres", "CP"]] as const).map(([l, k]) => [l, Number(e.postes[k]!.valeur)]);
    const buf = await writeXlsxFile([[{ value: "Poste" }, { value: "2025" }], ...rows.map(([l, v]) => [{ value: l }, { value: v }])] as never).toBuffer();
    for (const grid of [await readXlsx(new Uint8Array(buf)), readCsv(`Poste;2025\n${rows.map(([l, v]) => `${l};${String(v).replace(".", ",")}`).join("\n")}\n`)]) {
      const { lines, heads } = readLines(grid);
      expect(heads).toEqual(["2025"]);
      expect(lines.map((l) => l.field)).toEqual(["CA", "PA", "CS", "FG", "RN", "CP"]);
      const v = Object.fromEntries(lines.map((l) => [l.field!, l.values[0]!]));
      for (const code of ["sp", "frais", "combine", "roe"]) expect(ratioOf(my.ratios.find((x) => x.code === code)!, v)).toBeCloseTo(Number(e.ratios[code]), 3);
      expect(ratioOf(my.ratios.find((x) => x.code === "couverture")!, v)).toBeNull();
    }
  });
});

describe("lisible par les IA", () => {
  const input = { site: "https://exemple.test", date: "2026-12-22", analysis, market, companies: load<Company[]>("companies.json") };
  it("chaque ligne chiffrée porte une source, et chaque compagnie listée a sa fiche", () => {
    const lines = [...llmsFull(input).split("\n"), ...withSheet(input).flatMap((c) => companySheet(input, c.id).split("\n"))].filter((l) => l.startsWith("- "));
    expect(lines.length).toBeGreaterThan(800);
    for (const l of lines) expect(l).toMatch(/^- \d{4}, .+ : .+ Source : (\[|https:)/);
    for (const c of withSheet(input)) expect(llmsTxt(input)).toContain(`/ia/compagnie-${c.id}.md`);
    expect(llmsFull(input)).not.toMatch(/NaN|undefined|null/);
  });
});

describe("textes du second lot", () => {
  const shape = (o: unknown, p = ""): string[] => (typeof o === "object" && o ? Object.entries(o).flatMap(([k, v]) => shape(v, `${p}.${k}`)) : [p]);
  const holes = (o: unknown): string[] => (typeof o === "string" ? [[...o.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort().join()] : Object.values(o as object).flatMap(holes));
  it("mêmes clés et mêmes variables dans les trois langues", () => {
    for (const l of ["ar", "en"] as const) { expect(shape(getLab2Dict(l))).toEqual(shape(getLab2Dict("fr"))); expect(holes(getLab2Dict(l))).toEqual(holes(getLab2Dict("fr"))); }
  });
});
