import { describe, expect, it } from "vitest";
import { indexCours } from "@/content/cours/recherche";
import { chercher, preparer } from "@/lib/cours/recherche";
import { provisionner } from "@/lib/cours/creances";
import { versNette, versTtc } from "@/lib/cours/prime";

const brut = indexCours(), index = preparer(brut);
const premiers = (q: string, n = 3) => chercher(index, q).trouvailles.slice(0, n).map((r) => `${r.e.c}#${r.e.s}`);

describe("recherche dans le cours", () => {
  it("une entrée par section, page du PDF comprise, sans marque de mise en forme", () => {
    expect(new Set(brut.map((e) => `${e.c}#${e.s}`)).size).toBe(brut.length);
    for (const e of brut) {
      expect(e.x.length, `${e.c}#${e.s}`).toBeGreaterThan(0);
      if (e.sn) expect(e.p, `${e.c}#${e.s}`).toBeGreaterThan(3);
      expect(`${e.t} ${e.x.join(" ")}`).not.toMatch(/\*\*|\[\[|\]\]/);
    }
  });
  it("trouve la bonne section, avec ou sans accents, en sigle, au pluriel, en arabe et en anglais", () => {
    for (const q of ["prime TTC", "TUA", "exonérées TUA", "comment calculer la prime TTC", "taux de TUA pour chaque branche"]) expect(premiers(q), q).toContain("prime#ttc");
    for (const q of ["arriérés", "arrieres", "ARRIÉRÉ", "provisions sur créances", "مستحقات", "premium arrears"]) expect(premiers(q), q).toContain("comptabilite#arrieres");
    expect(premiers("franchise")).toContain("prime#franchise");
    expect(premiers("blanchiment")[0]).toMatch(/^conformite#/);
    expect(premiers("IBNR")[0]).toMatch(/^provisions#/);
  });
  it("mots absents : le plus proche ou rien, jamais d'erreur", () => {
    expect(chercher(index, "zzzzqq").trouvailles).toEqual([]);
    expect(chercher(index, "de la").trouvailles).toEqual([]);
    expect(chercher(index, "(*").trouvailles).toEqual([]);
    const r = chercher(index, "franchise zzzzqq");
    expect(r.proches).toBe(true);
    expect(r.trouvailles.length).toBeGreaterThan(0);
  });
});

describe("TTC et provisions sur créances", () => {
  it("l'aller et le retour donnent la même prime", () => {
    for (const o of [{ taux: 0.12 }, { taux: 0.06, accessoires: 10 }, { taux: 0 }, { taux: 0.12, victimes: 0.02, fixes: 3.8 }]) expect(versNette(versTtc(847.5, o), o)).toBeCloseTo(847.5, 9);
    expect(versTtc(250, { taux: 0.12, accessoires: 10 })).toBeCloseTo(291.2, 9);
  });
  it("taux de la décision du CGA n° 1 de 2021", () => {
    const r = provisionner({ annee: 100, precedente: 100, ancienne: 100, contentieux: 100, intermediaires: 100 });
    expect(r.lignes).toEqual({ annee: 0, precedente: 20, ancienne: 100, contentieux: 100, intermediaires: 100 });
    expect(r.total).toBe(320);
  });
});
