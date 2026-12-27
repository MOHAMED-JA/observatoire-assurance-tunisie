import { describe, expect, it } from "vitest";
import { indexCours } from "@/content/cours/recherche";
import { chercher, preparer } from "@/lib/cours/recherche";
import { avenant, deduireVie, fractionner, impot, reverser } from "@/lib/cours/agence";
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
    for (const [q, s] of [["ristourne", "prime#avenant"], ["paiement fractionné", "prime#fractionner"], ["bordereau", "distribution#feuille"], ["retenue à la source", "distribution#feuille"], ["mise en demeure lettre", "distribution#recouvrement"], ["coassurance", "reassurance#coassurance"], ["PV de carence", "comptabilite#arrieres"], ["procès-verbal de carence", "comptabilite#arrieres"], ["apériteur", "reassurance#coassurance"], ["impôt assurance vie", "vie#fiscalite"], ["التأمين المشترك", "reassurance#coassurance"], ["escroquerie", "fraude#loi"], ["flotte", "auto#flotte"], ["honoraires expert", "auto#expertise"], ["note d'honoraires", "auto#expertise"], ["expertise auto", "auto#expertise"], ["décennale", "incendie#construction"], ["réclamation client", "sinistre#reclamation"], ["IFRS 17", "comptabilite#ifrs17"], ["piratage", "numerique#cyber"], ["crue de cent ans", "climat#cent-ans"], ["calamités agricoles", "climat#fonds"]] as const) expect(premiers(q), q).toContain(s);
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

describe("vie d'une agence et impôt du souscripteur", () => {
  it("avenant et ristourne sont symétriques", () => {
    const plus = avenant(1_200, 1_565, 100, 0.2), moins = avenant(1_565, 1_200, 100, 0.2);
    expect(plus.ttc).toBeCloseTo(112, 9);
    expect(moins.ttc + plus.ttc).toBeCloseTo(0, 9);
    expect(moins.commission).toBeCloseTo(-20, 9);
  });
  it("les échéances redonnent le total de l'année", () => {
    for (const n of [1, 2, 4]) { const f = fractionner(1_200, n, 0.05); expect(f.echeance * n).toBeCloseTo(f.ttc, 9); }
    expect(fractionner(1_200, 1, 0.05).surcout).toBe(0);
  });
  it("versement : la compagnie, l'agent et le Trésor se partagent tout l'encaissement", () => {
    const r = reverser(11_200, 1_500);
    expect(r).toEqual({ retenue: 150, net: 1_350, versement: 9_850 });
    expect(r.versement + r.net).toBe(11_200);
  });
  it("barème : taux effectifs publiés à l'article 44 du code", () => {
    for (const [revenu, taux] of [[5_000, 0], [10_000, 7.5], [20_000, 16.25], [30_000, 20.83], [40_000, 23.88], [50_000, 26.3], [70_000, 29.64]] as const) expect((impot(revenu) / revenu) * 100).toBeCloseTo(taux, 1);
  });
  it("déduction vie : plafond de 100 000 DT et impôt minimum de 45 %", () => {
    expect(deduireVie(40_000, 3_000)).toMatchObject({ gain: 990, limite: false });
    expect(deduireVie(40_000, 25_000)).toMatchObject({ avec: 4_297.5, limite: true });
    expect(deduireVie(500_000, 150_000).deduit).toBe(100_000);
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
