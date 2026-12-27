import { describe, expect, it } from "vitest";
import { bornhuetter, credible, duree, emprunteur, gordon, lancer, mack, plafonds, PRODUIT, resister } from "@/lib/cours/metier";

describe("calculs des chapitres métier", () => {
  it("Mack retrouve les valeurs publiées sur le triangle de Taylor et Ashe", () => {
    const x = mack([
      [357848, 1124788, 1735330, 2218270, 2745596, 3319994, 3466336, 3606286, 3833515, 3901463],
      [352118, 1236139, 2170033, 3353322, 3799067, 4120063, 4647867, 4914039, 5339085],
      [290507, 1292306, 2218525, 3235179, 3985995, 4132918, 4628910, 4909315],
      [310608, 1418858, 2195047, 3757447, 4029929, 4381982, 4588268],
      [443160, 1136350, 2128333, 2897821, 3402672, 3873311],
      [396132, 1333217, 2180715, 2985752, 3691712],
      [440832, 1288463, 2419861, 3483130],
      [359480, 1421128, 2864498],
      [376686, 1363294],
      [344014],
    ]);
    expect(Math.round(x.reste / 1000)).toBe(18681);
    expect(Math.round(x.erreur / 1000)).toBe(2447);
  });
  it("le prêt s'éteint à la dernière année et la prime suit l'âge", () => {
    const x = emprunteur({ pret: 120_000, taux: 0.1, ans: 20, age: 35 });
    expect(Math.abs(x.soldes[20] ?? 0)).toBeLessThan(0.01);
    expect(x.annuite).toBeCloseTo(14_095.15, 1);
    expect(emprunteur({ pret: 120_000, taux: 0.1, ans: 20, age: 50 }).unique).toBeGreaterThan(x.unique);
  });
  it("plafond par sinistre, puis plafond par an", () => {
    expect(plafonds([350, 120, 150], 300, 500)).toEqual({ paye: [300, 120, 80], total: 500, reste: 120 });
    expect(plafonds([0], 300, 500)).toEqual({ paye: [0], total: 0, reste: 0 });
  });
  it("produit, crédibilité, provision, durée, dividende, résistance", () => {
    expect(lancer(PRODUIT)).toMatchObject({ marge: 15, seuil: 3_000, resultat: -15_000 });
    expect(credible(0.6, 0.75, 1_100)).toMatchObject({ z: 1, retenu: 0.6 });
    expect(credible(0.6, 0.75, 0).retenu).toBe(0.75);
    expect(bornhuetter(3_000, 2)).toBe(1_500);
    expect(duree([0, 0, 100], 0.05).duree).toBeCloseTo(3);
    expect(gordon(5, 0.13, 0.05)).toBeCloseTo(62.5);
    expect(resister({ fp: 60, exige: 35, actions: 40, baisse: 0.25, provisions: 120, derive: 0.05, crue: 30, retention: 4 }).apres).toBeCloseTo(40);
  });
});
