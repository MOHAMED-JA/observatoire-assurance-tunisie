import { describe, expect, it } from "vitest";
import { load } from "./load";
import { buildDuel, colorDistance, duelColors, duelYears, overlaps, winnerOf } from "@/lib/duel";
import { FUSION_RATIOS, fusionAmounts, fusionMarket, fusionRows, sumPosts } from "@/lib/fusion";
import { prepareBenchmark, valueOf } from "@/lib/benchmark";
import type { Company, Market } from "@/lib/types";
import { buildWhyData, bysFor, cascade, decompose, mainDriver, MEASURES, subjectYears } from "@/lib/why";
import { whySentences } from "@/lib/why-text";

const bm = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const market = load<Market>("market.json");
const names = Object.fromEntries(load<Company[]>("companies.json").map((c) => [c.id, c.nom]));
const ent = (id: string) => bm.entites.find((e) => e.id === id)!;
const societes = bm.entites.filter((e) => e.type === "societe");

describe("duel", () => {
  it("compte chaque critère comparable une seule fois, pour toutes les paires", () => {
    for (const a of societes) for (const b of societes) {
      if (overlaps(a, b)) continue;
      for (const y of duelYears(bm, a, b)) {
        const d = buildDuel(bm, a, b, y), r = buildDuel(bm, b, a, y);
        expect(d.score.a + d.score.b + d.score.tie).toBe(d.score.comparable);
        expect([r.score.a, r.score.b]).toEqual([d.score.b, d.score.a]); // échanger les camps échange le score
        for (const x of d.themes.flatMap((t) => t.rows)) if (x.a === null || x.b === null) expect(x.winner).toBeNull();
      }
    }
  });
  it("respecte le sens de l'indicateur et l'égalité à l'affichage", () => {
    const sp = bm.indicateurs.find((i) => i.code === "sp_brut.global")!, roe = bm.indicateurs.find((i) => i.code === "roe")!;
    expect(winnerOf(sp, 0.6, 0.7)).toBe("a");
    expect(winnerOf(roe, 0.1, 0.2)).toBe("b");
    expect(winnerOf(roe, 0.1001, 0.1002)).toBe("tie");
    expect(winnerOf(roe, null, 0.1)).toBeNull();
  });
  it("n'oppose pas une compagnie à son groupe et donne deux couleurs distinctes", () => {
    const g = bm.entites.find((e) => e.type === "groupe")!;
    expect(overlaps(g, societes.find((e) => g.membres.includes(e.membres[0]!))!)).toBe(true);
    for (const a of bm.entites) for (const b of bm.entites) {
      const c = duelColors(a, b);
      expect(colorDistance(...c.clair), `${a.nom} / ${b.nom}`).toBeGreaterThanOrEqual(15);
      expect(colorDistance(...c.sombre), `${a.nom} / ${b.nom}`).toBeGreaterThanOrEqual(15);
    }
  });
});

describe("fusion", () => {
  const parts = market.secteur!.parts;
  it("part = somme des parts, HHI avant = HHI publié, écart = 2 × part A × part B", () => {
    for (const y of parts.filter((p) => bm.annees.includes(p.annee))) {
      const ids = y.societes.map((s) => s.company_id).filter((x): x is number => x !== null);
      for (const a of ids) for (const b of ids) {
        if (a === b) continue;
        const m = fusionMarket(y, a, b, names)!;
        expect(m.ensemble.part).toBeCloseTo(m.a.part + m.b.part, 9);
        expect(m.hhi.delta).toBeCloseTo(2 * m.a.part * m.b.part, 6);
        expect(Math.abs(m.hhi.avant - Number(y.hhi))).toBeLessThan(1);
        expect(m.n).toBe(y.societes.length - 1);
        expect(m.classement.reduce((s, x) => s + x.part, 0)).toBeCloseTo(100, 1);
      }
    }
  });
  it("refuse une compagnie absente du tableau", () => {
    expect(fusionMarket(parts.at(-1), 5, 9999, names)).toBeNull();
    expect(fusionMarket(undefined, 5, 11, names)).toBeNull();
  });
  it("les ratios d'une compagnie et de sa filiale vie sont ceux du groupe publié par le Benchmark", () => {
    let n = 0;
    for (const g of bm.entites.filter((e) => e.type === "groupe" && e.membres.length === 2)) {
      const [a, b] = g.membres.map((m) => societes.find((e) => e.membres[0] === m)!) as [typeof g, typeof g];
      for (const y of duelYears(bm, a, b)) for (const r of fusionRows(bm, a, b, y, FUSION_RATIOS)) {
        const own = valueOf(g, r.ind.code, y);
        if (own === null || r.ensemble === null || r.ind.code === "solvabilite") continue;
        // le collecteur publie ses ratios à quatre décimales
        expect(Math.abs(r.ensemble - own), `${g.nom} ${y} ${r.ind.code}`).toBeLessThan(Math.max(6e-5, Math.abs(own) * 1e-6));
        n++;
      }
    }
    expect(n).toBeGreaterThan(50);
  });
  it("un poste absent chez l'une donne « non disponible », jamais un total partiel", () => {
    const a = { ...ent("c1"), annees: { "2025": { v: { CA: 100e6, RN: 5e6 }, ratios: {}, src: {} } } }; // DEMO-TEST
    const b = { ...ent("c5"), annees: { "2025": { v: { CA: 50e6 }, ratios: {}, src: {} } } }; // DEMO-TEST
    expect(sumPosts(a.annees["2025"], b.annees["2025"])).toEqual({ CA: 150e6 });
    expect(fusionAmounts(a, b, 2025, ["CA", "RN"])).toEqual([{ code: "CA", a: 100, b: 50, ensemble: 150 }, { code: "RN", a: 5, b: null, ensemble: null }]);
    expect(fusionRows(bm, a, b, 2025, ["ror"])[0]!.ensemble).toBeNull();
  });
});

describe("pourquoi ce chiffre a changé", () => {
  const data = buildWhyData(market, names);
  it("les contributions s'additionnent à la variation, pour chaque chiffre, périmètre et paire d'années", () => {
    let n = 0;
    for (const m of MEASURES) {
      const pts = data[m];
      const subjects = m === "primes" ? ["s", ...Object.keys(pts.at(-1)!.parBranche).map((b) => `b:${b}`), ...Object.keys(pts.at(-1)!.parSociete)] : ["s"];
      for (const s of subjects) {
        const ys = subjectYears(pts, s);
        for (let i = 1; i < ys.length; i++) for (const by of bysFor(m, s)) {
          const w = decompose(pts, s, by, ys[i - 1]!, ys[i]!)!;
          // arrondis de la source : au plus quelques dinars (FTUSA) ou quelques centaines de milliers (CGA, à 0,1 MDT)
          expect(Math.abs(w.residual), `${m} ${s} ${by} ${ys[i]}`).toBeLessThan(m === "primes" ? 0.001 : 0.75);
          const st = cascade(w);
          expect(st.at(-1)!.delta).toBeCloseTo(w.delta, 9);
          if (st.length > 1) expect(Math.abs(st.at(-2)!.end - w.delta)).toBeLessThan(0.051);
          expect(st.length).toBeLessThanOrEqual(12);
          n++;
        }
      }
    }
    expect(n).toBeGreaterThan(200);
  });
  it("retrouve la hausse 2024-2025 et sa première contribution", () => {
    const w = decompose(data.primes, "s", "branche", 2024, 2025)!;
    expect(w.delta).toBeCloseTo(4223.766653 - 3804.563609, 6);
    expect(mainDriver(w)!.key).toBe("vie");
    const s = whySentences({ w, measure: "primes", who: "Tout le marché", y0: 2024, y1: 2025, locale: "fr", name: (k) => k });
    expect(s[0]).toMatch(/ont augmenté de 419,2 MDT, soit \+11,0 %/);
    expect(decompose(data.primes, "s", "branche", 2025, 2025)).toBeNull();
    expect(decompose(data.primes, "s", "branche", 2011, 2025)).toBeNull(); // 2011 non publié
  });
});
