import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { quittance } from "@/lib/cours/prime";
import { avecCharge, avecPuissance, classeNouveau, echelle, tarifRc, TRACTEURS, type Vehicule } from "@/lib/prime-rc";

const v = (x: Partial<Vehicule>): Vehicule => ({ usage: "prive", puissance: 2, poids: 3, charge: 0, tracteur: "I-roues", gros: false, ...x });
const texte = (l: string) => (JSON.parse(readFileSync(join(__dirname, "..", "..", "public", "textes", `circulaire-2017-1.${l}.json`), "utf-8")) as { blocs: { x?: unknown }[] }).blocs.map((b) => (typeof b.x === "string" ? b.x : "")).join("\n");

it("les montants sont ceux de la circulaire publiée", () => {
  const fr = texte("fr"), agricole = fr.slice(fr.indexOf("4- Les usages agricoles"), fr.indexOf("5- Machines"));
  expect([...agricole.matchAll(/(?:chevaux|plus) : (\d+)/g)].map((m) => Number(m[1]))).toEqual([0, 1, 2, 3, 4, 5].map((puissance) => tarifRc(v({ usage: "agricole", puissance })).base));
  const machines = fr.slice(fr.indexOf("5- Machines"), fr.indexOf("6- Les 02"));
  expect([...machines.matchAll(/^Type [IV]+.*: (\d+)$/gm)].map((m) => Number(m[1]))).toEqual(Object.values(TRACTEURS));
  expect(fr).toContain("Inférieur ou égal à 125 CC : 62");
  expect(texte("ar")).toContain("4 عن كلّ قنطار إضافي في الحمولة النافعة");
});
it("chaque usage : tarif de base", () => {
  expect(tarifRc(v({})).base).toBe(140);
  expect(tarifRc(v({ usage: "propre", puissance: 3, poids: 3.5 })).base).toBe(262);
  expect(tarifRc(v({ usage: "propre", poids: 10 })).base).toBe(393.5);
  expect(tarifRc(v({ usage: "tiers", poids: 19, charge: 10 }))).toMatchObject({ base: 510, autre: 276 });
  expect(tarifRc(v({ usage: "tiers", poids: 5, charge: 2.5 })).base).toBe(250);
  expect(tarifRc(v({ usage: "agricole", puissance: 4, poids: 7.5, charge: 4.5 }))).toMatchObject({ base: 245, autre: 206 });
  expect(tarifRc(v({ usage: "tracteur", tracteur: "IV" })).base).toBe(177);
  expect([false, true].map((gros) => tarifRc(v({ usage: "deuxroues", gros })).base)).toEqual([62, 168]);
});
it("bonus-malus et quittance", () => {
  expect(echelle("deuxroues")).toBeNull();
  expect([echelle("prive")![classeNouveau("prive") - 1], echelle("tiers")![classeNouveau("tiers") - 1]]).toEqual([2, 1.5]);
  // 393 + 12 % + 2 % + 0,800 + 3
  expect(quittance(tarifRc(v({ usage: "propre", puissance: 3 })).base, 1.5, 2027).total).toBeCloseTo(451.82, 6);
});
it("les questions suivent l'usage et le poids", () => {
  expect(avecPuissance({ usage: "propre", poids: 3.5 })).toBe(true);
  expect(avecPuissance({ usage: "propre", poids: 3.6 })).toBe(false);
  expect(avecPuissance({ usage: "agricole", poids: 9 })).toBe(true);
  expect(avecCharge({ usage: "tiers", poids: 3.5 })).toBe(false);
});
