// Chiffre d'affaires par branche : calculs de l'observatoire sur des tableaux fabriqués (DEMO-TEST).
import { describe, expect, it } from "vitest";
import { SECTOR, branchCompanies, branchRows, cagrPct, groupValue, growthPct, sharePct, valuesFor } from "@/lib/branches";
import type { BranchYear } from "@/lib/types";

function year(annee: number, a: Record<string, string>, b: Record<string, string> | null): BranchYear {
  const societes = [{ cle: "DEMO A", libelle: "DEMO-TEST A", company_id: 1, deduite: annee === 2022, valeurs: a }];
  if (b) societes.push({ cle: "DEMO B", libelle: "DEMO-TEST B", company_id: null as unknown as number, deduite: false, valeurs: b });
  const total: Record<string, string> = {};
  for (const s of societes) for (const [k, v] of Object.entries(s.valeurs)) total[k] = String(Number(total[k] ?? 0) + Number(v));
  return { annee, url: "https://exemple.invalid/demo.pdf", page: 82, rapport_annee: annee, total, notes: [], societes };
}

const YEARS = [
  year(2020, { auto: "600", vie: "400", total_directes: "1000" }, { auto: "300", sante: "200", total_directes: "500" }),
  year(2022, { auto: "660", vie: "500", credit: "40", total_directes: "1200" }, null),
  year(2023, { auto: "726", vie: "474", credit: "0", total_directes: "1200" }, { auto: "330", sante: "270", total_directes: "600" }),
];

describe("branches", () => {
  it("lit les montants d'une société et du secteur", () => {
    const a = valuesFor(YEARS[0]!, "DEMO A")!;
    expect(a.values.auto).toBe(600);
    expect(a.values.sante).toBeNull();
    expect(a.total).toBe(1000);
    expect(valuesFor(YEARS[0]!, SECTOR)!.values.auto).toBe(900);
    expect(valuesFor(YEARS[1]!, "DEMO B")).toBeNull();
  });

  it("calcule parts, évolutions et croissance moyenne", () => {
    expect(sharePct(250, 1000)).toBe(25);
    expect(sharePct(1, 0)).toBeNull();
    expect(growthPct(110, 100)).toBeCloseTo(10);
    expect(growthPct(5, -46)).toBeNull();
    expect(cagrPct(100, 121, 2)).toBeCloseTo(10);
    expect(cagrPct(null, 121, 2)).toBeNull();
    expect(groupValue(valuesFor(YEARS[1]!, "DEMO A")!, ["credit", "agricole"])).toBe(40);
    expect(groupValue(valuesFor(YEARS[0]!, "DEMO A")!, ["credit", "agricole"])).toBeNull();
  });

  it("compare à l'exercice publié précédent et donne la part de marché dans la branche", () => {
    const a = branchRows(YEARS, "DEMO A", 2023);
    expect(a.prevYear).toBe(2022);
    const auto = a.rows.find((r) => r.branch === "auto")!;
    expect(auto.share).toBeCloseTo(60.5);
    expect(auto.growth).toBeCloseTo(10);
    expect(auto.market).toBeCloseTo((726 / 1056) * 100);
    expect(a.rows.map((r) => r.branch)).toEqual(["auto", "sante", "vie", "credit"]);   // santé : présente dans le secteur
    const b = branchRows(YEARS, "DEMO B", 2023);
    expect(b.prevYear).toBe(2020);                     // absente en 2022 : on remonte au dernier exercice où elle figure
    expect(b.totalGrowth).toBeCloseTo(20);
    const s = branchRows(YEARS, SECTOR, 2023);
    expect(s.rows.every((r) => r.market === null)).toBe(true);
    expect(branchRows(YEARS, "DEMO B", 2022).rows).toEqual([]);
  });

  it("liste les sociétés présentes", () => {
    expect(branchCompanies(YEARS).map((c) => c.cle).sort()).toEqual(["DEMO A", "DEMO B"]);
  });
});
