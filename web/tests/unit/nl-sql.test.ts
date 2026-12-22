import { describe, expect, it } from "vitest";
import { coverageOf, questionToSql, type NlContext } from "@/lib/nl-sql";

// Contexte DEMO-TEST : deux sociétés et quelques valeurs fictives, seulement pour la traduction.
const lignes: [string, string, number, number | null][] = [
  ["ftusa.primes", "c1", 2023, 100], ["ftusa.primes", "c1", 2024, 110], ["ftusa.primes", "c2", 2024, 50], ["ftusa.primes", "secteur", 2024, 160],
  ["ratio.roe", "c1", 2024, 12], ["ratio.roe", "c2", 2024, 8], ["ratio.roe", "secteur", 2024, 10],
  ["ratio.sp", "secteur", 2020, 70], ["poste.RN", "c1", 2023, 5], ["poste.CP", "c2", 2024, 40],
  ["branche.auto", "c1", 2024, 30], ["cga.indemnisations_marche.auto", "marche", 2024, 300], ["poste.PLAC", "c2", 2024, null],
];
const m = (code: string, fr: string, unite: string) => ({ code, fr, ar: `ع ${fr}`, unite });
const ctx: NlContext = {
  mesures: [m("ftusa.primes", "Primes émises (FTUSA)", "MDT"), m("ratio.roe", "ROE", "%"), m("ratio.sp", "Sinistralité", "%"), m("poste.RN", "Résultat net", "MDT"),
    m("poste.CP", "Capitaux propres", "MDT"), m("branche.auto", "CA Automobile", "MDT"), m("cga.indemnisations_marche.auto", "Indemnisations auto", "MDT"),
    m("poste.PLAC", "Placements", "MDT"), m("ratio.combine", "Ratio combiné", "%")],
  coverage: coverageOf(lignes),
  companies: [
    { id: 1, nom: "DEMO-TEST ALPHA ASSURANCES", cle: "ALPHA", keys: ["ALPHA", "ألفا"], type: null, cotee: null, site: null },
    { id: 2, nom: "DEMO-TEST BETA", cle: "BETA", keys: ["BETA"], type: null, cotee: null, site: null },
  ],
  rates: [{ code: "TAUX_DIRECTEUR", fr: "Taux directeur", unite: "%" }],
};
const ok = (q: string, l: "fr" | "ar" | "en" = "fr") => {
  const r = questionToSql(q, ctx, l);
  if (!r.ok) throw new Error(`non compris : ${q} → ${r.explain}`);
  return r;
};

describe("questions en langage courant → SQL (DEMO-TEST)", () => {
  it("couverture des mesures : entités et exercices, valeurs nulles ignorées", () => {
    expect(ctx.coverage["ftusa.primes"]).toEqual({ secteur: true, marche: false, companies: true, min: 2023, max: 2024, entites: ["c1", "c2", "secteur"] });
    expect(ctx.coverage["poste.PLAC"]).toBeUndefined();
  });

  it("série d'une société depuis une année", () => {
    const r = ok("primes de ALPHA depuis 2023");
    expect(r.sql).toContain("v.mesure = 'ftusa.primes' AND v.entite IN ('c1')");
    expect(r.sql).toContain("v.annee >= 2023");
    expect(r.explain).toContain("ALPHA");
  });

  it("classement : top N, ordre décroissant ou croissant, dernier exercice", () => {
    const top = ok("top 5 des sociétés par primes en 2024");
    expect(top.sql).toMatch(/v\.annee = 2024\nORDER BY v\.valeur DESC\nLIMIT 5;/);
    const low = ok("la société avec le ROE le plus faible");
    expect(low.sql).toContain("ORDER BY v.valeur ASC");
    expect(low.sql).toContain("SELECT max(annee)");
    expect(ok("capitaux propres en 2024").explain).toContain("de la plus haute valeur à la plus basse");
  });

  it("secteur, marché, moyenne et somme", () => {
    expect(ok("sinistralité du secteur entre 2015 et 2020").sql).toMatch(/entite = 'secteur'\n {2}AND v\.annee BETWEEN 2015 AND 2020/);
    expect(ok("indemnisations auto du marché").sql).toContain("v.entite = 'marche'");
    expect(ok("ROE moyen par année").sql).toContain("round(avg(v.valeur), 2) AS moyenne_pct");
    expect(ok("résultat net entre 2020 et 2024").sql).toContain("round(sum(v.valeur), 1) AS total_mdt");
    const both = ok("ROE de BETA comparé au secteur");
    expect(both.sql).toContain("IN ('c2', 'secteur')");
  });

  it("branche, états financiers, comparaison de deux sociétés", () => {
    expect(ok("automobile en 2024").sql).toContain("'branche.auto'");
    const cmp = ok("comparer ALPHA et BETA résultat net 2023");
    expect(cmp.sql).toContain("IN ('c1', 'c2')");
    // BETA n'a pas de résultat net : c'est dit, pas caché
    expect(cmp.explain).toContain("aucune valeur publiée pour BETA");
  });

  it("taux de la BCT", () => {
    const r = ok("taux directeur depuis 2020");
    expect(r.sql).toBe("SELECT date, valeur AS valeur_pct\nFROM taux\nWHERE code = 'TAUX_DIRECTEUR'\n  AND year(date) >= 2020\nORDER BY date;");
    expect(r.explain).toContain("depuis 2020");
  });

  it("arabe : chiffres arabes, explication isolée", () => {
    const r = ok("أقساط ألفا منذ ٢٠٢٣", "ar");
    expect(r.sql).toContain("v.annee >= 2023");
    expect(r.explain).toContain("⁦ALPHA⁩");
    expect(r.explain).toContain("؛");
  });

  it("ce qui n'est pas compris ou pas disponible est dit, rien n'est deviné", () => {
    expect(questionToSql("   ", ctx).ok).toBe(false);
    const hello = questionToSql("bonjour", ctx);
    expect(hello).toMatchObject({ ok: false, reason: "measure" });
    expect(questionToSql("ALPHA", ctx).explain).toContain("J'ai reconnu ALPHA");
    expect(questionToSql("ratio combiné de ALPHA", ctx)).toMatchObject({ ok: false, reason: "unavailable" });
    expect(questionToSql("placements de BETA", ctx)).toMatchObject({ ok: false, reason: "unavailable" });
    expect(questionToSql("inflation", ctx)).toMatchObject({ ok: false, reason: "unavailable" });
  });
  it("anglais : même requête qu'en français", () => {
    for (const [e, f] of [["ALPHA premiums since 2023", "primes de ALPHA depuis 2023"], ["compare ALPHA and BETA ROE 2024", "comparer ALPHA et BETA ROE 2024"],
      ["sector loss ratio", "sinistralité du secteur"], ["policy rate", "taux directeur"]] as const) {
      expect(ok(e, "en").sql, e).toBe(ok(f).sql);
      expect(ok(e, "en").explain, e).not.toMatch(/\b(depuis|société|primes|secteur)\b| :/i);
    }
  });
});
