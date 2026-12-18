import { describe, expect, it } from "vitest";
import { buildSeries, leaders, pointAt, segmentsUpTo, yearSpan, yoy } from "@/lib/time-machine";
import type { Sector } from "@/lib/types";

// DEMO-TEST : secteur construit pour le test, pas des données publiées.
const v = (annee: number, valeur: string) => ({ annee, valeur, url: "https://exemple.test/r.pdf", page: 3, rapport_annee: annee });
const part = (annee: number, cr3: string) => ({ annee, nb_societes: 2, total_dt: "1", hhi: "5000", cr3_pct: cr3, url: "https://exemple.test/r.pdf", page: 4, rapport_annee: annee,
  societes: [{ cle: "b", libelle: "Bêta", company_id: null, rang: 2, primes_dt: "1", part_pct: "40", nom_lu_par_ocr: false },
    { cle: "a", libelle: "Alpha lu", company_id: 1, rang: 1, primes_dt: "2", part_pct: "60", nom_lu_par_ocr: false }] });
const sector = {
  source_id: "x", methode: "", penetration: [], primes_par_habitant: [v(2010, "")],
  primes_totales_md: [v(2012, "120"), v(2010, "100"), v(2011, "110")].concat([v(2014, "150")]),
  parts: [part(2011, "90"), part(2010, "80")], annees_non_controlees: [], rapports: [],
} as unknown as Sector;

describe("machine à remonter le temps", () => {
  const s = buildSeries(sector);
  const primes = s.find((x) => x.id === "primes")!;
  it("trie les valeurs publiées et écarte les cases vides", () => {
    expect(primes.points.map((p) => p.annee)).toEqual([2010, 2011, 2012, 2014]);
    expect(s.find((x) => x.id === "habitant")!.points).toEqual([]);
    expect(s.find((x) => x.id === "cr3")!.points.map((p) => p.valeur)).toEqual([80, 90]);
    expect(yearSpan(s)).toEqual([2010, 2014]);
  });
  it("ne calcule la variation que d'une année publiée à la suivante", () => {
    expect(yoy(primes, 2011)).toBe(10);
    expect(yoy(primes, 2014)).toBeNull();
    expect(pointAt(primes, 2013)).toBeNull();
  });
  it("coupe la courbe sur une année manquante", () => {
    expect(segmentsUpTo(primes, 2014).map((g) => g.map((p) => p.annee))).toEqual([[2010, 2011, 2012], [2014]]);
    expect(segmentsUpTo(primes, 2011).flat()).toHaveLength(2);
  });
  it("donne le premier du marché avec le nom de sa fiche", () => {
    expect(leaders(sector, { 1: "Alpha" })).toEqual([{ annee: 2010, nom: "Alpha", part: 60 }, { annee: 2011, nom: "Alpha", part: 60 }]);
  });
});
