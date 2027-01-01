import { describe, expect, it } from "vitest";
import raw from "../../../data/public/benchmark.json";
import { prepareBenchmark, valueOf } from "@/lib/benchmark";
import { IDS } from "@/content/cours/plan";
import { CHAPITRE, corriger, ecrire, ETAPES, etudes, montants, reponse, type Etape } from "@/lib/etude";
import { getEtudeDict } from "@/lib/i18n-etude";

const b = prepareBenchmark(raw as never), { etudes: es, medianes } = etudes(b, "fr");
const v = { CA: 120, CA_1: 100, PA: 110, "nv.pe": 90, "nv.pa": 80, "nv.charges": 56, "nv.cag": 20, "nv.ced": 16, RPLAC: 12, RN: 11, RN_1: 9, PLAC: 220, PLAC_1: 180, CP: 99, CP_1: 81 };

describe("étude guidée", () => {
  it("chaque réponse est exactement le ratio du benchmark, et chaque montant utilisé a sa source", () => {
    expect(es.length).toBeGreaterThan(20);
    for (const e of es) {
      const [id] = e.cle.split("-"), ent = b.entites.find((x) => x.id === id)!;
      for (const c of e.etapes) expect(reponse(c, montants(e)), `${e.cle} ${c}`).toBeCloseTo(valueOf(ent, c, e.annee)! * 100, 1);
      for (const p of e.postes) if (!["PA", "nv.pe"].includes(p.code)) expect(p.src.length, `${e.cle} ${p.code}`).toBeGreaterThan(0);
      expect(medianes[e.annee]!.ror!.n).toBeGreaterThan(5);
    }
  });
  it("réponses calculées à la main", () => {
    expect(ETAPES.map((c) => Number(reponse(c, v).toFixed(2)))).toEqual([20, 70, 25, 95, 20, 6, 10, 11]);
    expect(ecrire("roe", v, String)).toBe("11 ÷ [(99 + 11 + 81 + 9) ÷ 2]");
    expect(ecrire("croissance", v, String)).toBe("(120 − 100) ÷ 100");
  });
  it("accepte un arrondi et reconnaît l'erreur commise", () => {
    const p = (c: Etape, x: number) => { const r = corriger(c, v, x); return r.ok ? "ok" : r.piege; };
    expect(p("sp_brut.nv", 70.1)).toBe("ok");
    expect(p("sp_brut.nv", 62.2)).toBe("emises");
    expect(p("sp_brut.nv", 50.9)).toBe("total");
    expect(p("sp_brut.nv", 0.7)).toBe("pourcent");
    expect(p("croissance", 120)).toBe("rapport");
    expect(p("croissance", 16.7)).toBe("arrivee");
    expect(p("croissance", -20)).toBe("signe");
    expect(p("combine.nv", 70)).toBe("sansFrais");
    expect(p("rendement_plac", 5.5)).toBe("cloture");
    expect(p("roe", 12.2)).toBe("sansResultat");
    expect(p("ror", 33)).toBeNull();
  });
  it("sur les vrais comptes, la bonne réponse arrondie est toujours acceptée", () => {
    for (const e of es) for (const c of e.etapes) expect(corriger(c, montants(e), Number(reponse(c, montants(e)).toFixed(1))).ok).toBe(true);
  });
  it("chapitres existants et textes complets", () => {
    for (const c of ETAPES) expect(IDS).toContain(CHAPITRE[c]);
    const cles = (l: "fr" | "ar" | "en") => Object.keys(getEtudeDict(l).p).sort();
    expect(cles("ar")).toEqual(cles("fr"));
    expect(cles("en")).toEqual(cles("fr"));
  });
});
