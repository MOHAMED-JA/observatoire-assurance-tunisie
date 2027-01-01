import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import affiches from "@/content/cours/affiches.json";
import fiches from "@/content/cours/fiches.json";
import { DOSSIERS, lieu } from "@/content/cours/dossiers";
import { lireChapitre } from "@/content/cours/edition";
import { EPISODES } from "@/content/cours/jasmin";
import { FICHES } from "@/content/cours/modeles";
import { PARCOURS } from "@/content/cours/parcours";
import { IDS } from "@/content/cours/plan";

const existe = (c: string, s: string) => IDS.includes(c) && lireChapitre(c).sections.some((x) => x.id === s);
const dossier = (id: string) => DOSSIERS.find((d) => d.id === id)!;
/** Réponses chiffrées d'un dossier, dans l'ordre. */
const nombres = (id: string) => dossier(id).etapes.flatMap((e) => (e.reponse ? [e.reponse.valeur] : []));
const proches = (id: string, attendus: number[]) => { const x = nombres(id); expect(x.length, id).toBe(attendus.length); x.forEach((v, i) => expect(v, `${id}, calcul ${i + 1}`).toBeCloseTo(attendus[i]!, 6)); };

describe("un an chez Jasmin", () => {
  it("raconte un épisode par chapitre, appuyé sur une section du même chapitre", () => {
    expect(Object.keys(EPISODES).sort()).toEqual([...IDS].sort());
    for (const [id, e] of Object.entries(EPISODES)) {
      expect(existe(id, e.s), `${id}#${e.s}`).toBe(true);
      for (const x of [e.t, e.x, e.q, e.r]) expect(x.trim().length, id).toBeGreaterThan(5);
      expect((e.x + e.q + e.r).split("**").length % 2, id).toBe(1);
      expect(e.q.trim().endsWith("?"), `${id} : ${e.q}`).toBe(true);
    }
    expect(new Set(Object.values(EPISODES).map((e) => e.t)).size).toBe(IDS.length);
  });
  it("refait les calculs des épisodes", () => {
    const calculs: Record<string, number[]> = {
      prime: [1020 * 0.12, 1020 * 1.12, (1020 * 1.12 - 1140) * 10000], sinistre: [8000 * (30000 / 40000), 8000 * (30000 / 40000) - 500], sante: [92000 + 14000, 92000 + 14000 - 100000],
      vie: [Math.round(10000 / 1.06 ** 10)], accidentsvie: [2000 * 2], proces: [12000 * 0.4, 12000 * 0.4 + 3500], marketing: [4500 / 15, 600 / 20], reassurance: [20 - 12], actuariat: [0.2 * 3000 + 0.8 * 1000],
      comptabilite: [(1200 * 3) / 12, (1200 * 9) / 12], ratios: [58 + 45], solvabilite: [10 * 0.2 * 0.7], creercompagnie: [15 * 0.15, 15 * 0.15 - 2, (15 * 0.15 - 2) * 1e6], fusion: [15 / 20, 750 * 20],
      probabilites: [20 * 0.9, 980 * 0.05, 18 + 49, Math.round((18 / 67) * 100)], micro: [2 * 12 - 18, 24 - 4],
    };
    for (const [id, xs] of Object.entries(calculs)) for (const x of xs) {
      const n = Number(x.toFixed(2)), ecrit = Number.isInteger(n) ? String(n) : n < 100 && Number.isInteger(Number((n * 10).toFixed(4))) ? String(n).replace(".", ",") : n.toFixed(2).replace(".", ",");
      expect(EPISODES[id]!.r.replace(/[\s\u202f]/g, ""), `${id} : ${ecrit}`).toContain(ecrit);
    }
  });
});

describe("dossiers à résoudre", () => {
  it("renvoient à des sections qui existent, avec une seule bonne réponse", () => {
    expect(new Set(DOSSIERS.map((d) => d.id)).size).toBe(DOSSIERS.length);
    for (const d of DOSSIERS) for (const e of d.etapes) {
      const { c, s } = lieu(e.ou);
      expect(existe(c, s), e.ou).toBe(true);
      expect(!!e.choix, e.q).toBe(!e.reponse);
      if (e.choix) { expect(new Set(e.choix).size).toBe(3); expect(e.choix[e.bonne!], e.q).toBeTruthy(); }
    }
    // la bonne réponse n'est pas toujours à la même place
    const places = DOSSIERS.flatMap((d) => d.etapes.filter((e) => e.choix).map((e) => e.bonne!));
    for (const p of [0, 1, 2]) expect(places.filter((x) => x === p).length / places.length).toBeLessThan(0.5);
  });
  it("refait tous les calculs depuis les pièces", () => {
    const du = 42000 * (120 / 160);
    proches("atelier", [60000 * 0.7, du, du - Math.max(500, du * 0.1)]);
    proches("carrefour", [5500 - 1200]);
    const rendu = (1460 * 120) / 365;
    proches("boutique", [rendu, rendu * 1.12, rendu * 0.2, 2000 * 1.12 - 400 + 40]);
    proches("usine-sante", [(190000 / (250 * 800)) * 100, (190000 * 1.1) / 0.8]);
    proches("pret", [90000 * 0.6, 90000 * 0.4]);
    const f1 = (1200 + 1500) / (800 + 1000), f2 = 1260 / 1200, reste = 1500 * f2 - 1500 + (1100 * f1 * f2 - 1100);
    proches("triangle", [f1, f2, 1100 * f1 * f2, reste, reste - 500]);
    proches("vingt-quatre-millions", [2 + 9 * 2, 24 - 20, (6 * 2) / 24]);
    proches("trois-billets", [2400 + 1500 + 1300]);
    proches("facture", [(2200 + 900 + 1400) * 0.3 - 600, 2200 + 900 - 300]);
    proches("impaye", []);
    proches("biscuits", [5000 + 1000 / 4, 4200 + 3000 / 4]);
    proches("direction", [((33 + 14) / 50) * 100, Math.max(0.2 * 52 * 0.65, 0.25 * 36 * 0.7), 0.2 * (52 + 10) * 0.65]);
    // la fin de chaque explication donne le nombre attendu
    for (const d of DOSSIERS) for (const e of d.etapes) if (e.reponse) expect(e.pourquoi.replace(/[\s\u202f]/g, ""), e.q).toContain(String(Number(e.reponse.valeur.toFixed(2))).replace(".", ","));
  });
  it("compte les jours comme la loi", () => {
    // mardi 3 mars 2026 : les jours ouvrés jusqu'au lundi 9
    const ouvres = [4, 5, 6, 7, 8, 9].filter((j) => ![0, 6].includes(new Date(Date.UTC(2026, 2, j)).getUTCDay()));
    expect(ouvres.length).toBe(4);
    expect(new Date(Date.UTC(2026, 2, 3)).getUTCDay()).toBe(2);
    expect(new Date(Date.UTC(2026, 2, 2 + 20)).toISOString().slice(0, 10)).toBe("2026-03-22");
    // les trois versements du dossier de conformité tombent le même mois
    expect([5, 14, 23].map((j) => new Date(Date.UTC(2026, 0, j)).getUTCDay())).toEqual([1, 3, 5]);
  });
});

describe("parcours et affiches", () => {
  it("proposent des chapitres, dossiers et fiches qui existent", () => {
    for (const p of PARCOURS) {
      expect(new Set(p.etapes.map(([c]) => c)).size, p.id).toBe(p.etapes.length);
      for (const [c] of p.etapes) expect(IDS, p.id).toContain(c);
      for (const d of p.dossiers) expect(DOSSIERS.map((x) => x.id), p.id).toContain(d);
      for (const f of p.fiches) expect(FICHES.map((x) => x.id), p.id).toContain(f);
      expect(p.dossiers.length && p.fiches.length, p.id).toBeTruthy();
    }
    // chaque dossier est conseillé dans au moins un parcours
    expect(DOSSIERS.filter((d) => !PARCOURS.some((p) => p.dossiers.includes(d.id))).map((d) => d.id)).toEqual([]);
  });
  it("une affiche par chapitre, dans l'ordre du livre", () => {
    expect(affiches).toEqual([...IDS]);
    expect(existsSync("public/documents/affiches-grand-livre.pdf")).toBe(true);
    expect((readFileSync("public/documents/affiches-grand-livre.pdf", "latin1").match(/\/Type\s*\/Page\b/g) ?? []).length).toBe(IDS.length);
  });
  it("une fiche de révision par chapitre, sauf l'examen", () => {
    expect(fiches).toEqual(IDS.filter((id) => id !== "examen"));
    expect((readFileSync("public/documents/fiches-grand-livre.pdf", "latin1").match(/\/Type\s*\/Page\b/g) ?? []).length).toBe(fiches.length);
  });
});
