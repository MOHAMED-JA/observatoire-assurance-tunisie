import { describe, expect, it } from "vitest";
import { chercher, GLOSSAIRE, graine, juste, lireNombre, plier, poolExercices, serie, solution, type Donnee } from "@/lib/apprendre";
import type { Benchmark } from "@/lib/benchmark";
import { getApprendreDict, nbTermes, remplir } from "@/lib/i18n-apprendre";
import { NAV, PATHS } from "@/lib/nav";
import type { SectorShareYear } from "@/lib/types";

describe("glossaire", () => {
  it("chaque terme a un identifiant unique, une définition FR et AR, et des liens valides", () => {
    const ids = new Set(GLOSSAIRE.map((t) => t.id));
    expect(ids.size).toBe(GLOSSAIRE.length);
    for (const t of GLOSSAIRE) {
      expect(t.terme.fr && t.terme.ar && t.def.fr && t.def.ar).toBeTruthy();
      expect(/[\u0600-\u06ff]/.test(t.terme.ar) && /[\u0600-\u06ff]/.test(t.def.ar)).toBe(true);
      for (const l of t.lies ?? []) expect(ids.has(l), `${t.id} → ${l}`).toBe(true);
      if (t.voir) expect(PATHS[t.voir]).toBeDefined();
    }
    expect(NAV).toContain("learn");
  });

  it("recherche sans accents ni casse, par sigle, et noms qui correspondent en premier", () => {
    expect(plier("Résultat ÉLEVÉ")).toBe("resultat eleve");
    expect(chercher(GLOSSAIRE, "s/p", "fr")[0]!.id).toBe("sp");
    expect(chercher(GLOSSAIRE, "roe", "fr")[0]!.id).toBe("roe");
    expect(chercher(GLOSSAIRE, "provisions", "fr")[0]!.id).toBe("provisions-techniques");
    expect(chercher(GLOSSAIRE, "réassurance", "fr")[0]!.id).toBe("reassurance");
    expect(chercher(GLOSSAIRE, "التكافلي", "ar").map((t) => t.id)).toContain("takaful");
    expect(chercher(GLOSSAIRE, "mot introuvable", "fr")).toEqual([]);
    const tous = chercher(GLOSSAIRE, "", "fr");
    expect(tous).toHaveLength(GLOSSAIRE.length);
    expect(tous[0]!.terme.fr.localeCompare(tous[1]!.terme.fr, "fr")).toBeLessThan(0);
  });

  it("les textes FR et AR ont les mêmes questions et exemples", () => {
    const fr = getApprendreDict("fr"), ar = getApprendreDict("ar");
    expect(Object.keys(ar.q)).toEqual(Object.keys(fr.q));
    expect(Object.keys(ar.ex)).toEqual(Object.keys(fr.ex));
    expect(remplir("{a} et {b}", { a: 1 })).toBe("1 et {b}");
    expect([0, 1, 29].map((n) => nbTermes(n, "fr"))).toEqual(["0 terme", "1 terme", "29 termes"]);
    expect([0, 1, 2, 3, 10, 29].map((n) => nbTermes(n, "ar"))).toEqual(["0 مصطلح", "مصطلح واحد", "مصطلحان", "3 مصطلحات", "10 مصطلحات", "29 مصطلحا"]);
  });
});

describe("exercices", () => {
  // Données DEMO-TEST
  const b = {
    annees: [2022, 2023, 2024], documents: ["https://x/a.pdf", "https://x/b.pdf"],
    entites: [
      { id: "c1", type: "societe", nom: "ALPHA", annees: {
        "2024": { v: { PA: 200, CS: 150, RN: 10, CP: 100, CA: 220, CA_1: 200 }, ratios: {}, src: { PA: [[0, 4]], CS: [[0, 4]], RN: [[0, 3]], CP: [[0, 3]], CA: [[0, 4]] } },
        "2023": { v: { PA: 180, CS: 90 }, ratios: {}, src: { PA: [[1, 4]], CS: [[1, 4]] } },
        "2022": { v: { PA: 1, CS: 1 }, ratios: {}, src: { PA: [[1, 4]], CS: [[1, 4]] } },
      } },
      { id: "c2", type: "societe", nom: "BETA", annees: { "2024": { v: { PA: 100, CS: 80, RN: 5, CP: 0 }, ratios: {}, src: { PA: [[1, 2]] } } } },
      { id: "g1", type: "groupe", nom: "GROUPE", annees: { "2024": { v: { PA: 1, CS: 1 }, ratios: {}, src: { PA: [[0, 1]], CS: [[0, 1]] } } } },
    ],
  } as unknown as Benchmark;
  const soc = (rang: number, cle: string, primes: number) =>
    ({ cle, libelle: cle, company_id: rang, rang, primes_dt: String(primes), part_pct: "0", nom_lu_par_ocr: false });
  const parts = [
    { annee: 2025, total_dt: "1000", url: "https://f/2025.pdf", page: 34, societes: [soc(2, "B", 250), soc(1, "A", 300), soc(3, "C", 200), soc(4, "D", 150), soc(5, "E", 100)] },
    { annee: 2024, total_dt: "900", url: "https://f/2024.pdf", page: 30, societes: [soc(1, "A", 1)] },
  ] as unknown as SectorShareYear[];
  const pool = poolExercices(b, parts, (id, l) => `Nom ${l}`);

  it("ne retient que des données complètes et sourcées, des deux derniers exercices, sociétés seules", () => {
    const sp = pool.filter((d) => d.kind === "sp");
    expect(sp.map((d) => `${(d as { nom: string }).nom} ${(d as { annee: number }).annee}`)).toEqual(["ALPHA 2024", "ALPHA 2023"]);
    expect(sp[0]!.src).toEqual([{ url: "https://x/a.pdf", page: 4 }]);
    expect(pool.filter((d) => d.kind === "roe")).toHaveLength(1);  // BETA : fonds propres nuls
    expect(pool.filter((d) => d.kind === "croissance")).toHaveLength(1);
    const pt = pool.filter((d) => d.kind === "part");
    expect(pt).toHaveLength(5);
    expect(pt[0]).toMatchObject({ nom: "Nom A", annee: 2025, primes: 300, total: 1000, src: [{ url: "https://f/2025.pdf", page: 34 }] });
    const lead = pool.find((d) => d.kind === "leader") as Extract<Donnee, { kind: "leader" }>;
    expect(lead.noms).toEqual(["Nom A", "Nom B", "Nom C", "Nom D"]);
  });

  it("solutions en pourcentage et tolérance d'un demi-point", () => {
    const sp = pool.find((d) => d.kind === "sp")!;
    expect(solution(sp)).toBeCloseTo(75, 9);
    expect(solution(pool.find((d) => d.kind === "roe")!)).toBeCloseTo(10, 9);
    expect(solution(pool.find((d) => d.kind === "croissance")!)).toBeCloseTo(10, 9);
    expect(solution(pool.find((d) => d.kind === "part")!)).toBeCloseTo(30, 9);
    const q = { donnee: sp, reponse: 75 };
    expect(juste(q, 75.4)).toBe(true);
    expect(juste(q, 74.5)).toBe(true);
    expect(juste(q, 76)).toBe(false);
  });

  it("lit les nombres tapés à la française ou à l'anglaise", () => {
    expect(lireNombre("77,3")).toBe(77.3);
    expect(lireNombre(" 77.3 % ")).toBe(77.3);
    expect(lireNombre("-2")).toBe(-2);
    expect(lireNombre("abc")).toBeNull();
    expect(lireNombre("")).toBeNull();
  });

  it("série reproductible, variée, sans doublon, bonne réponse retrouvée après mélange", () => {
    const a = serie(pool, 7), bis = serie(pool, 7);
    expect(a).toHaveLength(5);
    expect(a.map((q) => q.donnee)).toEqual(bis.map((q) => q.donnee));
    expect(new Set(a.map((q) => q.donnee)).size).toBe(5);
    expect(new Set(a.map((q) => q.donnee.kind)).size).toBe(5);
    for (let s = 1; s < 30; s++) {
      for (const q of serie(pool, s)) {
        if (q.choix) {
          expect(q.choix[q.reponse]).toBe("Nom A");
          expect(juste(q, q.reponse)).toBe(true);
          expect(juste(q, (q.reponse + 1) % 4)).toBe(false);
        }
      }
    }
    expect(serie([], 1)).toEqual([]);
    expect(serie(pool.slice(0, 2), 1)).toHaveLength(2);
  });

  it("le générateur pseudo-aléatoire est déterministe et dans [0, 1)", () => {
    const r1 = graine(42), r2 = graine(42);
    for (let i = 0; i < 100; i++) {
      const x = r1();
      expect(x).toBe(r2());
      expect(x >= 0 && x < 1).toBe(true);
    }
  });
});
