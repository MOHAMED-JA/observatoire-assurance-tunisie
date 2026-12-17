import { describe, expect, it } from "vitest";
import {
  aggregate, attentionPoints, evaluate, favorable, gap, indicatorsOf, label, marketMembers, median, peerSet, prepareBenchmark,
  rankOf, SECTIONS, sourcesOf, top5, unitFormat, valueOf, yearsOf, type Benchmark, type Indicateur,
} from "@/lib/benchmark";
import { load } from "./load";

const raw = load<Record<string, unknown>>("benchmark.json");
const b: Benchmark = prepareBenchmark(raw, { 1: "logos/1.png" });

// DEMO-TEST : indicateur et postes fictifs, uniquement pour vérifier le calcul
const demo: Indicateur = {
  code: "demo", fr: "Démo", ar: "تجربة", section: "sp_net", num: ["a"], den: ["b"], moins: ["c"], den_moins: ["d"],
  coef: 1, sens: "down", unite: "%", estimation: false, note: null,
};

describe("évaluation d'un indicateur", () => {
  it("(a − c) / (b − d)", () => {
    expect(evaluate(demo, { a: 80, b: 120, c: 20, d: 20 })).toBeCloseTo(0.6);
  });
  it("poste manquant ou dénominateur nul : non disponible", () => {
    expect(evaluate(demo, { a: 80, b: 120, c: 20 })).toBeNull();
    expect(evaluate(demo, { a: 80, b: 20, c: 20, d: 20 })).toBeNull();
  });
  it("coefficient (moyenne de deux exercices)", () => {
    expect(evaluate({ ...demo, moins: [], den_moins: [], den: ["b", "d"], coef: 0.5 }, { a: 10, b: 90, d: 110 })).toBeCloseTo(0.1);
  });
});

describe("le site refait exactement les ratios du collecteur", () => {
  it("chaque ratio publié est retrouvé à partir des postes", () => {
    let n = 0;
    for (const e of b.entites) {
      for (const [y, a] of Object.entries(e.annees)) {
        const v = { ...a.v, ...b.marche[y] };
        for (const ind of b.indicateurs) {
          const mine = evaluate(ind, v);
          const pub = a.ratios[ind.code];
          if (ind.code === "solvabilite") continue; // SOL.C et SOL.E viennent du collecteur
          if (pub === undefined) { expect(mine, `${e.id} ${y} ${ind.code}`).toBeNull(); continue; }
          expect(mine, `${e.id} ${y} ${ind.code}`).not.toBeNull();
          expect(Math.abs(mine! - pub), `${e.id} ${y} ${ind.code}`).toBeLessThan(6e-5);
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(500);
  });
});

describe("ensembles de comparaison", () => {
  const astree = b.entites.find((e) => e.id === "c1")!;
  const groupe = b.entites.find((e) => e.type === "groupe")!;
  it("le marché exclut le réassureur et les groupes", () => {
    const m = marketMembers(b);
    expect(m.every((e) => e.type === "societe" && e.categorie !== "reassurance")).toBe(true);
    expect(m.length).toBeGreaterThan(15);
  });
  it("top 5 par primes FTUSA, ordre décroissant", () => {
    const t = top5(b, 2025);
    expect(t).toHaveLength(5);
    const p = t.map((e) => e.annees["2025"]!.v["F.total"]!);
    expect([...p].sort((x, y) => y - x)).toEqual(p);
  });
  it("même catégorie, groupes, pairs choisis", () => {
    expect(peerSet(b, astree, "categorie", 2025).every((e) => e.categorie === astree.categorie)).toBe(true);
    expect(peerSet(b, groupe, "categorie", 2025).every((e) => e.type === "groupe")).toBe(true);
    expect(peerSet(b, astree, "pairs", 2025, ["c1", "c4", "c11"]).map((e) => e.id)).toEqual(["c4", "c11"]);
    expect(peerSet(b, astree, "marche", 2025)).toEqual(marketMembers(b));
    expect(peerSet(b, astree, "top5", 2025)).toEqual(top5(b, 2025));
  });
  it("logo de la société ; un groupe prend celui de sa première société ; clé du groupe = son nom", () => {
    expect(astree.logo).toBe("logos/1.png");
    expect(groupe.logo).toBeNull(); // la première société de ce groupe n'a pas de logo dans ce test
    expect(groupe.cle).toBe(groupe.nom);
  });
});

describe("agrégats, rangs, écarts", () => {
  const ind = (c: string) => b.indicateurs.find((i) => i.code === c)!;
  const m = marketMembers(b);
  it("part de marché agrégée = somme des primes / total du marché", () => {
    const a = aggregate(b, ind("part.total"), m, 2025);
    const s = m.reduce((t, e) => t + (e.annees["2025"]?.v["F.total"] ?? 0), 0);
    expect(a.value).toBeCloseTo(s / b.marche["2025"]!["M.F.total"]!, 6);
    expect(a.value!).toBeLessThanOrEqual(1.0001);
  });
  it("S/P agrégé = moyenne pondérée, entre le minimum et le maximum", () => {
    const i = ind("sp_brut.global");
    const a = aggregate(b, i, m, 2025);
    const vals = m.map((e) => valueOf(e, i.code, 2025)).filter((v): v is number => v !== null);
    expect(a.n).toBe(vals.length);
    expect(a.value!).toBeGreaterThanOrEqual(Math.min(...vals));
    expect(a.value!).toBeLessThanOrEqual(Math.max(...vals));
    expect(a.median).toBe(median(vals));
  });
  it("une seule société : l'agrégat est exactement son ratio (postes comptés une fois)", () => {
    for (const e of m) for (const i of b.indicateurs) {
      const own = valueOf(e, i.code, 2025);
      if (own === null) continue;
      expect(aggregate(b, i, [e], 2025).value, `${e.id} ${i.code}`).toBeCloseTo(own, 3);
    }
  });
  it("ensemble vide : non disponible", () => {
    expect(aggregate(b, ind("roe"), [], 2025)).toEqual({ value: null, n: 0, total: 0, median: null });
    expect(median([])).toBeNull();
    expect(median([3, 1, 2, 10])).toBe(2.5);
  });
  it("rang selon le sens de l'indicateur", () => {
    const i = ind("sp_brut.global");
    const best = m.filter((e) => valueOf(e, i.code, 2025) !== null).sort((x, y) => valueOf(x, i.code, 2025)! - valueOf(y, i.code, 2025)!)[0]!;
    expect(rankOf(best, i, m, 2025)!.rank).toBe(1);
    expect(rankOf(best, ind("taux_is"), m, 2025)).toBeNull(); // pas de sens
  });
  it("écart et sens favorable", () => {
    expect(gap(0.7, 0.6)).toBeCloseTo(0.1);
    expect(gap(null, 0.6)).toBeNull();
    expect(favorable(ind("sp_brut.global"), 0.1)).toBe(false);
    expect(favorable(ind("roe"), 0.1)).toBe(true);
    expect(favorable(ind("roe"), 0)).toBeNull();
  });
});

describe("points d'attention et sources", () => {
  it("forces favorables, vigilances défavorables, sans part de marché", () => {
    for (const e of b.entites) {
      const { forces, vigilances } = attentionPoints(b, e, marketMembers(b), 2025);
      for (const f of forces) expect(f.good).toBe(true);
      for (const v of vigilances) expect(v.good).toBe(false);
      expect([...forces, ...vigilances].some((a) => a.code.startsWith("part."))).toBe(false);
      expect(forces.length).toBeLessThanOrEqual(4);
    }
  });
  it("chaque ratio d'ASTREE 2025 renvoie à un document du CMF ou de la FTUSA", () => {
    const e = b.entites.find((x) => x.id === "c1")!;
    for (const ind of b.indicateurs) {
      if (valueOf(e, ind.code, 2025) === null || ind.code === "solvabilite") continue;
      const s = sourcesOf(b, e, ind, 2025);
      expect(s.length, ind.code).toBeGreaterThan(0);
      for (const r of s) expect(r.url).toMatch(/^https:\/\/(www\.)?(cmf\.tn|ftusanet\.org)\//);
    }
  });
  it("années, rubriques, libellés", () => {
    const e = b.entites.find((x) => x.id === "c1")!;
    expect(yearsOf(b, e)[0]).toBe(Math.max(...b.annees));
    for (const s of SECTIONS) if (s !== "salaries") expect(indicatorsOf(b, s).length, s).toBeGreaterThan(0);
    expect(indicatorsOf(b, "synthese")[0]!.code).toBe("part.total");
    expect(label(b.indicateurs[0]!, "ar")).toBe(b.indicateurs[0]!.ar);
  });
});

describe("effectifs (notes des états financiers, CGA en repli)", () => {
  const eff = b.indicateurs.find((i) => i.code === "effectifs")!;
  it("valeur brute : la référence est la moyenne par entité, pas la somme", () => {
    const peers = marketMembers(b).filter((e) => valueOf(e, "effectifs", 2024) !== null);
    const vals = peers.map((e) => valueOf(e, "effectifs", 2024)!);
    const agg = aggregate(b, eff, peers, 2024);
    expect(agg.n).toBe(peers.length);
    expect(agg.value).toBeCloseTo(vals.reduce((a, x) => a + x, 0) / vals.length, 6);
    expect(evaluate(eff, { EFF: 42 })).toBe(42);
  });
  it("évolution et primes par employé recalculées depuis les postes publiés", () => {
    const bh = b.entites.find((e) => e.id === "c4")!;
    const v = bh.annees["2024"]!.v;
    expect(valueOf(bh, "effectifs.croissance", 2024)).toBeCloseTo((v.EFF! - v.EFF_1!) / v.EFF_1!, 4);
    expect(valueOf(bh, "primes_par_salarie", 2024)).toBeCloseTo(v.CA! / v.EFF!, 2);
    const v25 = bh.annees["2025"]?.v;
    // effectif publié dans les notes 2025, sinon non disponible (rapport CGA 2025 pas encore publié)
    expect(valueOf(bh, "effectifs", 2025)).toBe(v25?.EFF ?? null);
  });
  it("formats : nombre entier, milliers de dinars", () => {
    expect(unitFormat("nb", "fr")).toEqual({ scale: 1, digits: 0, suffix: "" });
    expect(unitFormat("dt", "fr").suffix).toBe("mille DT");
    expect(unitFormat("dt", "ar").scale).toBe(0.001);
  });
});

describe("périmètre du benchmark", () => {
  it("exclut le réassureur Tunis Re (acceptations non comparables à un assureur direct)", () => {
    const ents = (raw as { entites: { cle?: string; categorie: string }[] }).entites;
    expect(ents.some((e) => e.cle === "TUNIS RE" || e.categorie === "reassurance")).toBe(false);
  });
});
