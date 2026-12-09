// Base de connaissances de l'assistant, construite à partir des JSON publiés (fonction pure, testée sur les
// vraies données). Publiée comme fichier statique (/donnees/assistant.json) et chargée par la page.
import type { Activity, Agents, Analysis, Company, EfDocument, Market, RapportTexte, Rate } from "./types";

export interface KbCompany { id: number; nom: string; cle: string; keys: string[]; type: string | null; cotee: boolean | null; site: string | null }
export interface KbRatio { code: string; fr: string; ar: string; cible: string | null; unit: "%" | "x"; num: string[]; moins: string[]; den: string[]; coef: string }
export interface Kb {
  companies: KbCompany[];
  postes: Record<string, { fr: string; ar: string; def: string }>;
  ratios: KbRatio[];
  /** société → exercice → postes (dinars), ratios (fractions ou multiples) et document */
  ef: Record<string, Record<string, { p: Record<string, string>; r: Record<string, string>; url: string }>>;
  /** exercice → ratios du secteur et sommes des postes (sociétés lues) */
  secteur: Record<string, { r: Record<string, string>; p: Record<string, { v: string; n: number }> }>;
  cmf: {
    docs: string[];
    ind: Record<string, { fr: string; ar: string; def: string }>;
    /** société → indicateur → [période AAAA-Tn, valeur en milliers de dinars (cumul), index du document] */
    data: Record<string, Record<string, [string, string, number][]>>;
  };
  semestres: { cid: number; annee: number; url: string; c: Record<string, string> }[];
  marche: Record<string, { fr: string; ar: string; def: string; unite: string; pts: [string, string, string][] }>;
  parts: { annee: number; url: string; nb: number; hhi: string; total: string; parts: { id: number; mdt: string; pct: string }[] }[];
  agents: { annee: number; url: string; page: number; total: number; gouv: { code: string; fr: string; ar: string; total: number }[]; societes: { id: number | null; nom: string; total: number }[] }[];
  population: { url: string; valeurs: Record<string, number> } | null;
  taux: { code: string; fr: string; ar: string; def: string; unite: string; date: string; valeur: string; url: string; serie: [string, string][] }[];
  bourse: { cid: number; isin: string | null; mnemo: string | null; marche: string | null; url: string | null; s: Record<string, Record<string, string>> }[];
  bourseItems: Record<string, { fr: string; ar: string; unite: string }>;
  rapports: { slug: string; titre: string; annee: number; url: string }[];
}

// noms arabes usuels des sociétés (translittérations courantes)
export const AR_ALIASES: Record<string, string[]> = {
  STAR: ["ستار", "الستار"], COMAR: ["كومار"], ASTREE: ["استري", "الاستري"], GAT: ["جات", "قات"], "GAT VIE": ["جات للحياه", "جات حياه"],
  CARTE: ["كارت"], "CARTE VIE": ["كارت للحياه", "كارت حياه"], MAGHREBIA: ["المغاربيه", "مغاربيه"],
  "MAGHREBIA VIE": ["المغاربيه للحياه", "مغاربيه حياه", "المغاربيه حياه"], BH: ["بي اتش", "بنك الاسكان"], BNA: ["بي ان ا", "البنك الوطني الفلاحي"],
  "LLOYD TUNISIEN": ["لويد التونسي", "لويد"], "LLOYD VIE": ["لويد للحياه", "لويد حياه"], "AL BARAKA": ["البركه"],
  "AT TAKAFULIA": ["التكافليه"], "ZITOUNA TAKAFUL": ["الزيتونه تكافل", "الزيتونه"], HAYETT: ["حياه للتامين"], COTUNACE: ["كوتوناس"],
  CTAMA: ["الصندوق التونسي للتامين التعاوني الفلاحي"], MAE: ["التعاونيه للتامين للتعليم"], "TUNIS RE": ["تونس لاعاده التامين", "تونس ري"],
  BIAT: ["بيات"], UIB: ["يو اي بي"], ATTIJARI: ["التجاري"],
};
// autres façons courantes de nommer une société
const FR_ALIASES: Record<string, string[]> = {
  STAR: ["star assurances", "star assurance"], ASTREE: ["astree assurances", "astree assurance"], COMAR: ["comar assurances"],
  "LLOYD TUNISIEN": ["lloyd", "lloyd assurances"], "TUNIS RE": ["tunisre", "tunis reassurance"], BH: ["bh assurance", "salim"],
  BNA: ["bna assurances", "ami assurances"], MAGHREBIA: ["maghrebia assurances"],
  "AT TAKAFULIA": ["takafulia", "attakafulia"], "ZITOUNA TAKAFUL": ["zitouna"], "AL BARAKA": ["baraka", "el amana takaful"],
  HAYETT: ["hayet"], ATTIJARI: ["attijari assurance"], BIAT: ["assurances biat"], UIB: ["uib assurances"],
};

const RATIO_X = new Set(["rotation_cp", "levier_plac", "productivite", "levier_fin", "pt_cp", "pt_primes", "taux_primes"]);
const CMF_PREFIXES = ["primes_emises", "primes_cedees", "sinistres_regles", "charges_sinistres", "commissions", "nb_sinistres_declares", "produits_placements", "primes_acquises"];
const LAST_YEARS = 14;

export function buildKb(input: {
  companies: Company[]; analysis: Analysis; market: Market; agents: Agents; rates: Record<string, Rate>; activity: Activity;
  etats: EfDocument[]; rapports: RapportTexte[];
}): Kb {
  const { companies, analysis, market, agents, rates, activity } = input;
  const maxYear = Math.max(...analysis.societes.flatMap((s) => s.exercices.map((e) => e.annee)));
  const ef: Kb["ef"] = {};
  for (const s of analysis.societes) {
    for (const e of s.exercices) {
      if (e.annee < maxYear - LAST_YEARS) continue;
      const p: Record<string, string> = {};
      for (const [k, v] of Object.entries(e.postes)) if (v?.valeur != null && k !== "CA_1") p[k] = v.valeur;
      const r: Record<string, string> = {};
      for (const [k, v] of Object.entries(e.ratios)) if (v != null) r[k] = v;
      if (Object.keys(p).length) (ef[String(s.company_id)] ??= {})[String(e.annee)] = { p, r, url: e.url_document };
    }
  }
  const secteur: Kb["secteur"] = {};
  for (const m of analysis.marche) {
    if (m.annee < maxYear - LAST_YEARS) continue;
    const r: Record<string, string> = {};
    for (const [k, v] of Object.entries(m.secteur)) if (v.valeur != null) r[k] = v.valeur;
    const p: Record<string, { v: string; n: number }> = {};
    for (const [k, v] of Object.entries(m.postes_secteur ?? {})) p[k] = { v: v.valeur, n: v.societes.length };
    secteur[String(m.annee)] = { r, p };
  }
  const keep = (code: string) => CMF_PREFIXES.includes(code.split(".")[0]!);
  const cmfData: Kb["cmf"]["data"] = {};
  for (const [cid, s] of Object.entries(activity.societes)) {
    for (const [code, pts] of Object.entries(s.indicateurs)) {
      if (keep(code) && pts.length) (cmfData[cid] ??= {})[code] = pts.map((p) => [p[0], p[1], p[2]]);
    }
  }
  const conc = market.concentration;
  return {
    companies: companies.map((c) => ({
      id: c.id, nom: c.nom, cle: c.cle, type: c.type, cotee: c.cotee, site: c.site_web ?? null,
      keys: [...new Set([c.cle, c.nom, ...c.alias, ...(FR_ALIASES[c.cle] ?? []), ...(AR_ALIASES[c.cle] ?? [])])],
    })),
    postes: Object.fromEntries(Object.entries(analysis.postes).filter(([k]) => k !== "CA_1").map(([k, v]) => [k, { fr: v.fr, ar: v.ar, def: v.definition }])),
    ratios: analysis.ratios.map((r) => ({ code: r.code, fr: r.fr, ar: r.ar, cible: r.cible, unit: RATIO_X.has(r.code) ? "x" : "%",
      num: r.numerateur, moins: r.moins, den: r.denominateur, coef: r.coef })),
    ef, secteur,
    cmf: {
      docs: activity.documents.map((d) => d.url),
      ind: Object.fromEntries(Object.entries(activity.indicateurs).filter(([c]) => keep(c)).map(([c, m]) => [c, { fr: m.libelle_fr, ar: m.libelle_ar, def: m.definition ?? "" }])),
      data: cmfData,
    },
    semestres: input.etats.filter((x) => x.nature === "intermediaire" && x.periode === "30/06" && x.company_id != null && x.annee != null && Object.keys(x.chiffres).length)
      .map((x) => ({ cid: x.company_id!, annee: x.annee!, url: x.url, c: x.chiffres as Record<string, string> })),
    marche: Object.fromEntries(Object.entries(market.series).map(([k, s]) => [k, {
      fr: s.libelle_fr, ar: s.libelle_ar, def: s.definition ?? "", unite: s.unite,
      pts: s.serie.map((p) => [p.periode, p.valeur, p.url_document ?? ""] as [string, string, string]) }])),
    parts: [...conc.annees].sort((a, b) => b.annee - a.annee).map((a) => ({
      annee: a.annee, url: conc.url_document ?? "", nb: a.nb_societes, hhi: a.hhi, total: a.somme_primes_mdt,
      parts: [...a.parts].filter((p) => p.part_pct != null).sort((x, y) => Number(y.part_pct) - Number(x.part_pct))
        .map((p) => ({ id: p.company_id, mdt: p.valeur_mdt, pct: p.part_pct })),
    })),
    agents: [...(agents.exercices ?? [])].sort((a, b) => b.annee - a.annee).map((e) => ({
      annee: e.annee, url: e.url_document, page: e.page, total: e.total,
      gouv: e.gouvernorats.map((g) => ({ code: g.code, fr: g.nom_fr, ar: g.nom_ar, total: g.total })),
      societes: e.societes.map((s) => ({ id: s.company_id, nom: s.nom_publie, total: s.total })),
    })),
    population: agents.population ? { url: agents.population.url, valeurs: agents.population.valeurs } : null,
    taux: Object.values(rates).filter((r) => r.derniere).map((r) => ({
      code: r.code, fr: r.libelle_fr, ar: r.libelle_ar, def: r.definition, unite: r.unite, date: r.derniere!.date,
      valeur: r.derniere!.valeur, url: r.derniere!.url_document ?? "",
      serie: r.serie.slice(-24).map((p) => [p.date, p.valeur] as [string, string]),
    })),
    bourse: analysis.bourse.map((b) => ({ cid: b.company_id, isin: b.isin, mnemo: b.mnemonique, marche: b.marche, url: b.url, s: b.series })),
    bourseItems: analysis.bourse_items,
    rapports: input.rapports.filter((r) => r.lisible && r.fichier).sort((a, b) => b.annee - a.annee)
      .map((r) => ({ slug: r.slug, titre: r.titre, annee: r.annee, url: r.url })),
  };
}
