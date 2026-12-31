import { expect, it } from "vitest";
import { CALCULS } from "@/components/cours/ateliers/calculs";

const f = CALCULS.indemnite!, verse = (x: Record<string, number> = {}) => f.calcul({ ...f.depart, ...x }).lignes.at(-1)!.montant.replace(/\s/g, " ");
it("calcul d'indemnité : le dossier du chapitre 6, puis ses variantes", () => {
  expect(verse()).toBe("4 860 DT");
  expect(verse({ assure: 60_000, vneuf: 1 })).toBe("10 800 DT");
  expect(verse({ assure: 60_000, vneuf: 1, plafond: 5_000 })).toBe("5 000 DT");
  expect(verse({ age: 12 })).toBe("0 DT");
  expect(verse({ assure: 90_000, franchise: 0, minimum: 0 })).toBe("7 200 DT");
});
it("chaque ligne porte son explication et les barres s'additionnent au prix du neuf", () => {
  for (const x of [{} as Record<string, number>, { plafond: 1_000 }, { age: 30 }, { vneuf: 1 }]) {
    const v: Record<string, number> = { ...f.depart, ...x }, r = f.calcul(v);
    expect(r.lignes.slice(0, -1).every((l) => l.dit)).toBe(true);
    expect(r.barres!.items.reduce((s, b) => s + b.v, 0)).toBe(v.neuf);
  }
});
