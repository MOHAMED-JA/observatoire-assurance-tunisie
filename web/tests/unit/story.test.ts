import { describe, expect, it } from "vitest";
import { storyFacts } from "@/lib/story";
import type { Sector } from "@/lib/types";

// Données DEMO-TEST
const part = (annee: number, total: number) => ({
  annee, nb_societes: 2, total_dt: String(total * 1e6), hhi: "5000", cr3_pct: "100", url: `https://x/${annee}.pdf`, page: 1, rapport_annee: annee,
  societes: [
    { cle: "A", libelle: "A", company_id: 1, rang: 1, primes_dt: String(total * 0.6e6), part_pct: "60", nom_lu_par_ocr: false },
    { cle: "B", libelle: "B LIBELLE", company_id: null, rang: 2, primes_dt: String(total * 0.4e6), part_pct: "40", nom_lu_par_ocr: false },
  ],
});
const sec: Sector = {
  source_id: "ftusa_secteur", methode: "", annees_non_controlees: [], rapports: [], primes_totales_md: [],
  parts: [part(2020, 100), part(2022, 121), part(2023, 133.1)],
  penetration: [{ annee: 2023, valeur: "2.5", url: "", page: 1, rapport_annee: 2023 } as never],
  primes_par_habitant: [],
  branches: { source_id: "", methode: "", non_lus: [], annees: [
    { annee: 2022, url: "", page: 1, rapport_annee: 2022, notes: [], societes: [], total: { auto: "50", vie: "20", total_directes: "70" } },
    { annee: 2023, url: "u", page: 1, rapport_annee: 2023, notes: [], societes: [], total: { auto: "60", vie: "40", total_directes: "100" } },
  ] },
};

describe("storyFacts", () => {
  const f = storyFacts(sec, [{ id: 1, nom: "Alpha" } as never], [])!;
  it("primes, croissance sur un an et TCAM depuis le premier exercice de la fenêtre", () => {
    expect(f.annee).toBe(2023);
    expect(f.croissance).toBeCloseTo(10, 6);
    expect(f.depuis).toBe(2020);
    expect(f.tcam).toBeCloseTo(10, 6);
  });
  it("axe continu : l'exercice manquant reste un trou", () => {
    expect(f.serie.map((p) => p.annee)).toEqual([2020, 2021, 2022, 2023]);
    expect(f.serie[1]!.valeur).toBeNull();
  });
  it("noms des sociétés et branches triées avec leur part et leur croissance", () => {
    expect(f.top.map((t) => t.nom)).toEqual(["Alpha", "B LIBELLE"]);
    expect(f.branches.map((b) => [b.key, b.part])).toEqual([["auto", 60], ["vie", 40]]);
    expect(f.branches[1]!.croissance).toBeCloseTo(100, 6);
    expect(f.sante).toBeNull();
  });
  it("aucune donnée : null", () => {
    expect(storyFacts(undefined, [], [])).toBeNull();
  });
});
