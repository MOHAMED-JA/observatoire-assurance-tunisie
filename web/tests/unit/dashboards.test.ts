// DEMO-TEST : séries fictives
import { describe, expect, it } from "vitest";
import { detectSignals, quarterValues, rolling12, scoreCompanies } from "@/lib/dashboards";
import type { ActivityPoint } from "@/lib/types";

const pts = (vals: [string, number][]): ActivityPoint[] => vals.map(([p, v]) => [p, String(v), 0, 1]);

describe("trimestres seuls et 12 mois glissants", () => {
  it("ignore les cumuls et somme quatre trimestres consécutifs", () => {
    const q = quarterValues(pts([["2024-T1", 10], ["2024-T2-cumul", 30], ["2024-T2", 20], ["2024-T3", 30], ["2024-T4", 40], ["2025-T1", 15], ["2024", 100]]));
    expect(q.map((x) => x.periode)).toEqual(["2024-T1", "2024-T2", "2024-T3", "2024-T4", "2025-T1"]);
    const r = rolling12(q);
    expect(r[2]!.glissant).toBeNull();
    expect(r[3]!.glissant).toBe(100);
    expect(r[4]!.glissant).toBe(105);
    expect(r[4]!.variation).toBeNull(); // pas de 12 mois un an plus tôt
  });
  it("ne somme pas à travers un trimestre manquant", () => {
    const r = rolling12(quarterValues(pts([["2024-T1", 1], ["2024-T2", 1], ["2024-T4", 1], ["2025-T1", 1]])));
    expect(r.every((x) => x.glissant === null)).toBe(true);
  });
});

describe("signaux", () => {
  it("repère un trimestre très éloigné de l'historique et une valeur négative", () => {
    const base: [string, number][] = [];
    for (let a = 2022; a <= 2024; a++) for (let t = 1; t <= 4; t++) base.push([`${a}-T${t}`, 10000 + ((a * 4 + t) % 3) * 100]);
    base.push(["2025-T1", 30000], ["2025-T2", -5000]);
    const s = detectSignals(quarterValues(pts(base)));
    expect(s.map((x) => [x.periode, x.motif])).toEqual([["2025-T1", "z"], ["2025-T2", "negatif"]]);
  });
  it("ignore les petits montants", () => {
    const s = detectSignals(quarterValues(pts([["2024-T1", 10], ["2025-T1", 90]])));
    expect(s).toEqual([]);
  });
});

describe("notation pondérée", () => {
  const values = new Map<number, Record<string, number | null>>([
    [1, { roe: 0.2, combine: 0.9 }],
    [2, { roe: 0.1, combine: 1.1 }],
    [3, { roe: 0.15, combine: null }],
  ]);
  const crit = [{ code: "roe", higherIsBetter: true }, { code: "combine", higherIsBetter: false }];
  it("classe selon les poids, critère « plus bas = mieux » compris", () => {
    const r = scoreCompanies(values, crit, { roe: 1, combine: 1 }, 1);
    expect(r[0]!.id).toBe(1);
    expect(r[0]!.score).toBe(100);
    expect(r.find((x) => x.id === 2)!.score).toBe(0);
    expect(r.find((x) => x.id === 3)!.parts.combine).toBeNull();
  });
  it("un poids nul retire le critère", () => {
    const r = scoreCompanies(values, crit, { roe: 0, combine: 1 }, 1);
    expect(r.map((x) => x.id)).toEqual([1, 2]);
  });
});

import { findPassages, queryWords } from "@/lib/report-search";

describe("recherche dans les rapports", () => {
  const reports = [
    { slug: "demo-2025", pages: ["Sommaire", "La réassurance a progressé de 5 % en 2025 (DEMO-TEST).", "Assurance vie et réassurance."] },
    { slug: "demo-2024", pages: ["Rien ici", "Les primes de réassurance (DEMO-TEST)."] },
  ];
  it("ignore accents, casse et mots vides", () => {
    expect(queryWords("La RÉASSURANCE des")).toEqual(["reassurance"]);
  });
  it("trouve chaque page qui contient tous les mots, dans l'ordre des rapports", () => {
    const { passages } = findPassages("réassurance", reports);
    expect(passages.map((p) => `${p.slug}:${p.page}`)).toEqual(["demo-2025:2", "demo-2025:3", "demo-2024:2"]);
    expect(findPassages("assurance vie", reports).passages.map((p) => p.page)).toEqual([3]);
  });
});
