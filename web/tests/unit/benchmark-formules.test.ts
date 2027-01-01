import { describe, expect, it } from "vitest";
import { ecrireCalcul } from "@/components/benchmark-preuve";
import { aggregate, label, marketMembers, prepareBenchmark, valueOf, type Entite } from "@/lib/benchmark";
import { appliquer, AXE_IDS, AXES, DEFAUT, ecrireChoix, FORMULES_TXT, lireChoix, TOUCHES, type Choix } from "@/lib/benchmark-formules";
import { preuve } from "@/lib/benchmark-preuve";
import { load } from "./load";

const b = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const Y = Math.max(...b.annees);
const avec = (c: Partial<Choix>) => appliquer(b, { ...DEFAUT, ...c } as Choix);
const ent = (x: typeof b, id: string): Entite => x.entites.find((e) => e.id === id)!;

describe("choix de la formule", () => {
  it("sans choix, rien ne change ; l'adresse garde seulement les écarts", () => {
    expect(appliquer(b, DEFAUT)).toBe(b);
    expect(ecrireChoix(DEFAUT)).toBe("");
    const c = { ...DEFAUT, vie: "avec", roe: "fin" } as Choix;
    expect(ecrireChoix(c)).toBe("vie.avec,roe.fin");
    expect(lireChoix("vie.avec,roe.fin,faux.x,cession.rien,toString.a")).toEqual(c);
  });
  it("S/P vie avec participation : la participation publiée s'ajoute aux sinistres", () => {
    const bb = avec({ vie: "avec" });
    const e = b.entites.find((x) => (x.annees[Y]?.v.PBV ?? 0) > 0)!, v = e.annees[Y]!.v;
    expect(valueOf(ent(bb, e.id), "sp_brut.vie", Y)).toBeCloseTo((v.CSV! + v.PBV!) / v.PAV!, 9);
    expect(valueOf(ent(bb, e.id), "sp_brut.vie", Y)!).toBeGreaterThan(valueOf(e, "sp_brut.vie", Y)!);
    // les ratios non concernés restent ceux du collecteur
    expect(valueOf(ent(bb, e.id), "roe", Y)).toBe(valueOf(e, "roe", Y));
  });
  it("placements, ROE et cession : formules attendues, et une donnée absente donne « non disponible »", () => {
    const bb = avec({ placements: "bruts", produits: "bruts", roe: "fin", cession: "emises" });
    let n = 0;
    for (const e of b.entites) {
      const v = e.annees[Y]?.v ?? {}, x = ent(bb, e.id);
      if (v.PPLAC !== undefined && v.PLACB !== undefined && v.PLACB_1 !== undefined) { n++; expect(valueOf(x, "rendement_plac", Y)).toBeCloseTo(v.PPLAC / ((v.PLACB + v.PLACB_1) / 2), 9); }
      else expect(valueOf(x, "rendement_plac", Y)).toBeNull();
      if (v.RN !== undefined && v.CP !== undefined && v.CP + v.RN > 0) expect(valueOf(x, "roe", Y)).toBeCloseTo(v.RN / (v.CP + v.RN), 9);
      if (v["nv.ced"] !== undefined) expect(valueOf(x, "cession.nv", Y)).toBeCloseTo(v["nv.ced"]! / v["nv.pe"]!, 9);
    }
    expect(n).toBeGreaterThan(8);
    const ind = bb.indicateurs.find((i) => i.code === "rendement_plac")!;
    expect(aggregate(bb, ind, marketMembers(bb), Y).n).toBeGreaterThan(8);
    expect(label(ind, "fr")).toBe("Rendement des placements (produits bruts / placements bruts moyens)");
    expect(label(bb.indicateurs.find((i) => i.code === "cession.auto")!, "fr")).toBe("Taux de cession (sur primes émises) — Automobile");
  });
  it("chaque choix a ses textes et touche des indicateurs existants", () => {
    for (const a of AXE_IDS) {
      for (const l of ["fr", "ar", "en"] as const) expect(Object.keys(FORMULES_TXT[l].axes[a].options)).toEqual([...AXES[a]]);
      for (const c of TOUCHES[a]) expect(b.indicateurs.some((i) => i.code === c)).toBe(true);
    }
  });
});

describe("preuve du calcul", () => {
  it("redonne chaque ratio affiché, avec un nom et un document pour chaque montant", () => {
    for (const l of ["fr", "ar", "en"] as const) for (const e of b.entites) for (const ind of b.indicateurs) {
      const r = valueOf(e, ind.code, Y);
      if (r === null) continue;
      const p = preuve(b, e, ind, Y, l);
      expect(p.resultat, `${e.id} ${ind.code}`).toBeCloseTo(r, 3);
      for (const x of p.lignes) {
        expect(x.nom, `${ind.code} ${x.code} ${l}`).not.toMatch(/^[A-Z.]+(_1)?$|undefined/);
        if (!x.code.startsWith("SOL.") && x.montant !== 0 && !(x.code.endsWith("_1") && Y - 1 < b.depuis)) expect(x.sources.length, `${e.id} ${ind.code} ${x.code}`).toBeGreaterThan(0);
      }
    }
  });
  it("écrit le calcul en entier", () => {
    const e = b.entites.find((x) => valueOf(x, "roe", Y) !== null)!;
    const p = preuve(b, e, b.indicateurs.find((i) => i.code === "roe")!, Y, "fr");
    expect(ecrireCalcul(p, (n) => String(n))).toMatch(/^−?[\d.]+ ÷ \[\(.+ [+−] .+\) ÷ 2\]$/);
  });
});
