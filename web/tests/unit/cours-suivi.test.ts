import { describe, expect, it } from "vitest";
import { THEMES } from "@/content/cours/questions";
import { arret } from "@/lib/cours/lecture";
import { ATTENTE, avancer, cleDe, compter, jourDe, noter, seance, type Carte, type Cartes } from "@/lib/cours/revision";
import { typo } from "@/lib/cours/typo";

const cles = THEMES.flatMap((t) => t.questions).map((q) => cleDe(typo(q.q)));

describe("cartes de révision", () => {
  it("chaque question a sa propre clé", () => expect(new Set(cles).size).toBe(cles.length));
  it("une carte sue s'éloigne, une carte ratée revient le jour même", () => {
    let c: Carte | undefined, jour = 100;
    const jours: number[] = [];
    for (let i = 0; i < 6; i++) { c = noter(c, true, jour); jours.push(c[1] - jour); jour = c[1]; }
    expect(jours).toEqual([1, 3, 7, 16, 35, 35]);
    expect(noter(c, false, jour)).toEqual([0, jour]);
    expect(ATTENTE[0]).toBe(0);
  });
  it("une séance prend d'abord les cartes attendues, puis dix nouvelles au plus, vingt en tout", () => {
    const [a, b] = [cles[30]!, cles[40]!], cartes: Cartes = { [a]: [1, 100], [b]: [2, 90], [cles[0]!]: [1, 101] };
    const f = seance(cles, cartes, 100);
    expect(f.slice(0, 3)).toEqual([b, a, cles[1]]);
    expect(f).toHaveLength(12);
    const toutes: Cartes = Object.fromEntries(cles.slice(0, 50).map((k) => [k, [1, 50] as const]));
    expect(seance(cles, toutes, 100)).toHaveLength(20);
    expect(seance(cles.slice(0, 2), { [cles[0]!]: [1, 101], [cles[1]!]: [1, 101] }, 100)).toEqual([]);
    expect(compter(cles, cartes, 100)).toEqual({ dues: 2, vues: 3, retenues: 0 });
  });
  it("la carte ratée revient trois cartes plus loin et la séance finit", () => {
    expect(avancer(["a", "b", "c", "d", "e"], false)).toEqual(["b", "c", "d", "a", "e"]);
    expect(avancer(["a"], false)).toEqual(["a"]);
    expect(avancer(["a"], true)).toEqual([]);
  });
  it("le jour change à minuit, à l'heure de l'appareil", () => expect(jourDe(new Date(2026, 11, 31, 0, 1)) - jourDe(new Date(2026, 11, 30, 23, 59))).toBe(1));
});

describe("reprise de lecture", () => {
  const ici = { c: "prime", s: "ttc", t: "La prime TTC" };
  it("rouvrir le même chapitre garde la section", () => expect(arret(ici, "prime", "", "")).toBe(ici));
  it("un autre chapitre ou une autre section la remplace", () => {
    expect(arret(ici, "contrat", "", "")).toEqual({ c: "contrat", s: "", t: "" });
    expect(arret(ici, "prime", "bonus", "Le bonus")).toEqual({ c: "prime", s: "bonus", t: "Le bonus" });
  });
});
