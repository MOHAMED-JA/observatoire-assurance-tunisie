import { describe, expect, it } from "vitest";
import {
  comparisonRows, counterpart, countByStatut, filterRows, foldAr, followUpOf, LF_NO_FILTER, withoutFollowUp, type LfArticle, type LoisFinances,
} from "@/lib/lois-finances";
import { load } from "./load";

// DEMO-TEST : deux lois fictives (années 2098 et 2099), pour vérifier le filtrage et le rapprochement.
const art = (n: number, texte: string, assurance: string[] = [], titre = ""): LfArticle =>
  ({ n, titre, partie: "", texte, assurance, cibles: assurance.length ? [{ cle: "assurances:1", fr: "Code des assurances, art. 1" }] : [] });
const demo: LoisFinances = {
  date_export: "2099-01-01T00:00:00+00:00",
  methode: { version: 3, seuil_proche: 0.6, seuil_voisin: 0.35 },
  categories: { entreprises: { fr: "Entreprises d'assurance", ar: "مؤسسات التأمين" } },
  lois: [
    { annee: 2099, titre: "قانون المالية لسنة 2099", langue: "ar", url: "https://exemple.test/lf2099.pdf", source_id: "finances_lois",
      slug: null, pages: 3, date_collecte: "2099-01-01T00:00:00+00:00", nb_articles: 3, nb_assurance: 1,
      articles: [art(1, "يرخص في استخلاص مداخيل"), art(2, "تخضع شركات التّأمين إلى معلوم", ["entreprises"], "معلوم على شركات التأمين"), art(3, "رقمنة الخدمات")] },
    { annee: 2098, titre: "قانون المالية لسنة 2098", langue: "ar", url: "https://exemple.test/lf2098.pdf", source_id: "finances_lois",
      slug: null, pages: 3, date_collecte: "2098-01-01T00:00:00+00:00", nb_articles: 2, nb_assurance: 0,
      articles: [art(1, "يرخص في استخلاص مداخيل"), art(7, "إحداث صندوق فلاحي")] },
  ],
  comparaison: { recente: 2099, precedente: 2098, sans_suite: [7], lignes: [
    { n: 1, statut: "proche", avec: 1, score: 1, cibles_communes: [], chiffres_differents: false },
    { n: 2, statut: "nouveau", avec: null, score: null, cibles_communes: [], chiffres_differents: null },
    { n: 3, statut: "nouveau", avec: null, score: null, cibles_communes: [], chiffres_differents: null },
  ] },
};

describe("lois de finances", () => {
  it("relie chaque ligne de la comparaison à ses deux articles", () => {
    const rows = comparisonRows(demo);
    expect(rows.map((r) => [r.recent.n, r.ancien?.n ?? null])).toEqual([[1, 1], [2, null], [3, null]]);
    expect(countByStatut(rows)).toEqual({ proche: 1, voisin: 0, meme_disposition: 0, nouveau: 2 });
  });

  it("filtre par statut, par assurance et par mots (sans voyelles ni chadda)", () => {
    const rows = comparisonRows(demo);
    expect(filterRows(rows, { ...LF_NO_FILTER, statut: "nouveau" }).map((r) => r.recent.n)).toEqual([2, 3]);
    expect(filterRows(rows, { ...LF_NO_FILTER, assurance: true }).map((r) => r.recent.n)).toEqual([2]);
    expect(filterRows(rows, { ...LF_NO_FILTER, q: "التأمين" }).map((r) => r.recent.n)).toEqual([2]);
    expect(filterRows(rows, { ...LF_NO_FILTER, q: "code des assurances" }).map((r) => r.recent.n)).toEqual([2]);
    expect(foldAr("إعادة التّأمين")).toBe("اعادة التامين");
  });

  it("donne le correspondant d'un article dans l'autre loi et les articles sans suite", () => {
    expect(counterpart(demo, 2099, 1)?.ancien?.n).toBe(1);
    expect(counterpart(demo, 2099, 2)?.ancien).toBeNull();
    expect(counterpart(demo, 2098, 1)).toBeNull();
    expect(followUpOf(demo, 2098, 1)?.n).toBe(1);
    expect(followUpOf(demo, 2098, 7)).toBeNull();
    expect(withoutFollowUp(demo).map((a) => a.n)).toEqual([7]);
  });

  it("données réelles : articles numérotés de 1 à N, comparaison cohérente", () => {
    const data = load<LoisFinances>("lois_finances.json");
    for (const loi of data.lois) {
      if (loi.complet !== false) expect(loi.articles.map((a) => a.n)).toEqual(Array.from({ length: loi.nb_articles }, (_, i) => i + 1));
      else expect(loi.articles.every((a) => a.assurance.length > 0 && a.n <= loi.nb_articles)).toBe(true);
      expect(loi.nb_assurance).toBe(loi.articles.filter((a) => a.assurance.length).length);
      for (const a of loi.articles) for (const c of a.assurance) expect(data.categories).toHaveProperty(c);
    }
    if (data.comparaison) {
      const rows = comparisonRows(data);
      expect(rows).toHaveLength(data.comparaison.lignes.length);
      const used = new Set(data.comparaison.lignes.flatMap((l) => (l.avec === null ? [] : [l.avec])));
      for (const n of data.comparaison.sans_suite) expect(used.has(n)).toBe(false);
    }
  });
});
