import writeXlsxFile from "write-excel-file/node";
import { describe, expect, it } from "vitest";
import { norm } from "@/lib/assistant";
import { label, prepareBenchmark, valueOf } from "@/lib/benchmark";
import { comparer, lireNombre, trouverBranche, trouverEntite } from "@/lib/benchmark-fichier";
import { causeTexte } from "@/lib/benchmark-fichier-txt";
import { appliquer, DEFAUT, type Choix } from "@/lib/benchmark-formules";
import { readBook, readCsv, type Cell } from "@/lib/my-figures";
import { load } from "./load";

// DEMO-TEST : classeurs fabriqués ici à partir des valeurs publiées, avec des écarts mis exprès
const b = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const Y = 2025, D = { e: "c5", annee: Y };
const ent = (id: string) => b.entites.find((e) => e.id === id)!;
const v = (id: string, code: string, y = Y) => valueOf(ent(id), code, y)!;
const xlsx = async (feuilles: [string, Cell[][]][]) => {
  const buf = await writeXlsxFile(feuilles.map(([sheet, rows]) => ({ sheet, data: rows.map((r) => r.map((value) => (value === null ? null : { value }))) })) as never).toBuffer();
  return readBook(new Uint8Array(buf));
};

describe("comparer mon fichier : reconnaissance", () => {
  it("compagnies et groupes, même mal orthographiés", () => {
    const id = (t: string) => trouverEntite(b, norm(t)).e?.id ?? null;
    expect([id("STAR Assurances"), id("Mahgrebia & Maghrebia Vie"), id("COMAR & HAYETT"), id("GAT VIE"), id("Groupe GAT (GAT + GAT Vie)"), id("BH Assurance"), id("El Amana Takaful"), id("مجمع GAT")])
      .toEqual(["c5", "g-maghrebia", "g-comar", "c19", "g-gat", "c4", "c23", "g-gat"]);
    expect(id("Moyenne du secteur")).toBeNull();
    expect(id("STAR et ASTREE")).toBeNull();
    for (const e of b.entites) expect(id(e.nom), e.nom).toBe(e.id);
    expect(["Non-vie", "Vie", "Automobile", "Risques divers", "Toutes branches"].map((t) => trouverBranche(norm(t)))).toEqual(["nv", "vie", "auto", "rds", "total"]);
  });
  it("nombres : pourcentages, décimales, années écartées", () => {
    expect(lireNombre("84,7 %")).toEqual({ v: 0.847, dec: 3 });
    expect(lireNombre(0.85)).toEqual({ v: 0.85, dec: 2 });
    expect(lireNombre(2025)).toBeNull();
    expect(lireNombre("ND")).toBeNull();
  });
});

describe("comparer mon fichier : écarts et causes", () => {
  it("compagnies en lignes, indicateurs et exercices en colonnes", async () => {
    const bruts = appliquer(b, { ...DEFAUT, placements: "bruts" } as Choix).entites.find((e) => e.id === "c5")!;
    const r = comparer(b, DEFAUT, await xlsx([["S.P brut par branche", [
      ["Évolution du ratio S/P brut par branche"], [null, "Automobile", null, "Incendie", null], ["Compagnie", 2024, 2025, 2024, 2025],
      ["STAR", v("c5", "sp_brut.auto", 2024), v("c5", "sp_brut.auto", 2024), v("c5", "sp_brut.incendie", 2024), v("c5", "sp_net.incendie")],
      ["ASTREE", Math.round(v("c1", "sp_brut.auto", 2024) * 100) / 100, -v("c1", "sp_brut.auto"), "ND", v("c1", "sp_brut.incendie") + 0.2]]],
    ["Placements", [["Compagnie", "Placements / provisions techniques", "Note interne"], ["STAR 2025", valueOf(bruts, "plac_pt", Y), 12.5]]]]), D);
    const c = Object.fromEntries(r.lignes.map((l) => [l.cellule + l.feuille[0], l.cause?.type ?? l.statut]));
    expect(c).toEqual({ B4S: "egal", C4S: "annee", D4S: "egal", E4S: "cession", B5S: "egal", C5S: "signe", E5S: "inconnu", B2P: "formule" });
    expect(r.ignores).toBe(1);   // la « Note interne » n'emprunte pas l'indicateur voisin
    const f = r.lignes.find((l) => l.cause?.type === "formule")!;
    expect(f.cause).toEqual({ type: "formule", choix: { placements: "bruts" } });
    expect(causeTexte(f.cause!, { b, locale: "fr", nom: (x) => x })).toBe("Autre définition. Montant des placements : Bruts");
    // la définition du fichier une fois choisie, l'écart disparaît
    const r2 = comparer(b, { ...DEFAUT, placements: "bruts" } as Choix, await xlsx([["P", [["Compagnie", "Placements / provisions techniques"], ["STAR 2025", valueOf(bruts, "plac_pt", Y)]]]]), D);
    expect(r2.lignes[0]!.statut).toBe("egal");
  });
  it("indicateurs en lignes, compagnies en colonnes, montants en millions, branche dans le coin", async () => {
    const m = (id: string, k: string) => Math.round(ent(id).annees[Y]!.v[k]! / 1e3) / 1e3;
    const r = comparer(b, DEFAUT, await xlsx([["Comptes", [["Automobile", "STAR", "BH Assurance"], ["Chiffre d'affaires", m("c5", "auto.pe"), m("c4", "auto.pe")], ["Résultat technique / CA", 0.2, 0.1], [],
      ["Toutes branches", "STAR", "BH Assurance"], ["Primes acquises", m("c5", "PA"), m("c4", "PA") * 1000], ["Résultat net", m("c5", "RN"), m("c4", "RN")]]]]), D);
    expect(r.lignes.map((l) => [l.e, l.ind.code, l.statut, l.cause?.type ?? null])).toEqual([["c5", "auto.pe", "egal", null], ["c4", "auto.pe", "egal", null],
      ["c5", "PA", "egal", null], ["c4", "PA", "ecart", "unite"], ["c5", "RN", "egal", null], ["c4", "RN", "egal", null]]);
    expect(r.lignes.every((l) => l.deduite && l.annee === Y)).toBe(true);
    expect(r.ignores).toBe(2);
  });
  it("fichier d'une seule compagnie (csv) : la compagnie affichée ; libellés du site reconnus dans les trois langues", () => {
    for (const l of ["fr", "ar", "en"] as const) {
      const codes = b.indicateurs.filter((i) => valueOf(ent("c5"), i.code, Y) !== null);
      const r = comparer(b, DEFAUT, [{ nom: "x", lignes: readCsv(`Indicateur;2025\n${codes.map((i) => `"${label(i, l)}";${String(v("c5", i.code)).replace(".", ",")}`).join("\n")}`) }], D);
      expect(r.lignes.length, l).toBe(codes.length);
      expect(r.lignes.filter((x) => x.statut !== "egal").map((x) => x.ind.code), l).toEqual([]);
    }
  });
  it("un fichier sans rapport ne donne rien", () => {
    expect(comparer(b, DEFAUT, [{ nom: "Courses", lignes: [["Article", "Prix"], ["Pain", 0.3], ["Lait", 1.5]] }], D).lignes).toEqual([]);
  });
});
