// Toutes les valeurs annuelles du site au format long (mesure, entité, année, valeur), pour le constructeur de
// graphiques et la requête SQL dans le navigateur. Aucune valeur n'est ajoutée : chaque ligne reprend un chiffre
// publié (ou un ratio calculé par l'observatoire, signalé par la famille « ratio »). Servi sous /donnees/valeurs.json.
import { BRANCHES } from "./branches";
import { toNumber } from "./format";
import type { Activity, Analysis, Company, Market } from "./types";

export type Family = "ftusa" | "branche" | "ratio" | "poste" | "cga" | "activite";
export interface Measure { code: string; famille: Family; fr: string; ar: string; unite: string; source: string; calcule?: boolean }
export interface Entity { id: string; nom: string; company_id: number | null }
export interface LongData {
  genere_le: string;
  colonnes: ["mesure", "entite", "annee", "valeur"];
  mesures: Measure[];
  entites: Entity[];
  lignes: [string, string, number, number][];
}

export const SECTOR_ID = "secteur";
export const MARKET_ID = "marche";
export const BRANCH_FR: Record<string, [string, string]> = {
  auto: ["Automobile", "السيارات"], sante: ["Groupe maladie (santé)", "المرض الجماعي"], vie: ["Vie", "الحياة"],
  risques_divers: ["Risques divers", "مخاطر متنوعة"], incendie: ["Incendie", "الحريق"], transport: ["Transport", "النقل"],
  credit: ["Crédit et caution", "القرض والضمان"], agricole: ["Grêle et bétail", "البرد والماشية"],
  accidents_travail: ["Accidents du travail", "حوادث الشغل"], total_directes: ["Total affaires directes", "مجموع العمليات المباشرة"],
};

export function buildLongData(market: Market, analysis: Analysis, activity: Activity, companies: Company[], generated: string): LongData {
  const mesures = new Map<string, Measure>();
  const entites = new Map<string, Entity>();
  const lignes: LongData["lignes"] = [];
  const byId = new Map(companies.map((c) => [c.id, c]));
  // société sans fiche (disparue avant les listes actuelles) : repérée par sa clé, pas par le nom imprimé, qui
  // change d'un rapport à l'autre (« ASS.CREDIT » / « ASSURCREDIT »)
  const ent = (company_id: number | null, cle: string | undefined, label: string): string => {
    if (company_id !== null && byId.has(company_id)) {
      const id = `c${company_id}`;
      if (!entites.has(id)) entites.set(id, { id, nom: byId.get(company_id)!.nom, company_id });
      return id;
    }
    const key = cle || label;
    const id = `f:${key}`;
    if (!entites.has(id)) entites.set(id, { id, nom: key, company_id: null });
    return id;
  };
  entites.set(SECTOR_ID, { id: SECTOR_ID, nom: "Secteur", company_id: null });
  entites.set(MARKET_ID, { id: MARKET_ID, nom: "Marché (CGA)", company_id: null });
  const push = (m: Measure, e: string, annee: number, v: number | null) => {
    if (v === null || !Number.isFinite(v)) return;
    if (!mesures.has(m.code)) mesures.set(m.code, m);
    lignes.push([m.code, e, annee, Math.round(v * 1e6) / 1e6]);
  };

  // FTUSA : primes par société, pénétration, prime par habitant
  const sec = market.secteur;
  if (sec) {
    const primes: Measure = { code: "ftusa.primes", famille: "ftusa", fr: "Primes émises (FTUSA)", ar: "الأقساط الصادرة", unite: "MDT", source: "ftusa_secteur" };
    const part: Measure = { code: "ftusa.part", famille: "ftusa", fr: "Part de marché (primes)", ar: "الحصة في السوق", unite: "%", source: "ftusa_secteur", calcule: true };
    for (const y of sec.parts) {
      push(primes, SECTOR_ID, y.annee, (toNumber(y.total_dt) ?? NaN) / 1e6);
      for (const s of y.societes) {
        const e = ent(s.company_id, s.cle, s.libelle);
        push(primes, e, y.annee, (toNumber(s.primes_dt) ?? NaN) / 1e6);
        push(part, e, y.annee, toNumber(s.part_pct));
      }
    }
    const pen: Measure = { code: "ftusa.penetration", famille: "ftusa", fr: "Taux de pénétration (primes / PIB)", ar: "نسبة الاختراق", unite: "%", source: "ftusa_secteur" };
    for (const v of sec.penetration) push(pen, SECTOR_ID, v.annee, toNumber(v.valeur));
    const dens: Measure = { code: "ftusa.densite", famille: "ftusa", fr: "Prime par habitant", ar: "القسط لكل ساكن", unite: "DT", source: "ftusa_secteur" };
    for (const v of sec.primes_par_habitant) push(dens, SECTOR_ID, v.annee, toNumber(v.valeur));
    // chiffre d'affaires par branche
    for (const y of sec.branches?.annees ?? []) {
      for (const b of [...BRANCHES, "total_directes"]) {
        const [fr, ar] = BRANCH_FR[b]!;
        const m: Measure = { code: `branche.${b}`, famille: "branche", fr: `CA ${fr}`, ar: `رقم المعاملات – ${ar}`, unite: "MDT", source: "ftusa_secteur" };
        push(m, SECTOR_ID, y.annee, (toNumber(y.total[b] ?? null) ?? NaN) / 1e6);
        for (const s of y.societes) push(m, ent(s.company_id, s.cle, s.libelle), y.annee, (toNumber(s.valeurs[b] ?? null) ?? NaN) / 1e6);
      }
    }
  }

  // États financiers (CMF) : postes et ratios par société, ratios agrégés du secteur
  const pct = new Set(analysis.ratios.filter((r) => (r.cible ?? "").includes("%")).map((r) => r.code));
  const ratioMeasure = (code: string): Measure => {
    const r = analysis.ratios.find((x) => x.code === code)!;
    return { code: `ratio.${code}`, famille: "ratio", fr: r.fr, ar: r.ar, unite: pct.has(code) ? "%" : "x", source: "cmf_etats", calcule: true };
  };
  const ratioValue = (code: string, v: string | null | undefined) => {
    const n = toNumber(v ?? null);
    return n === null ? null : pct.has(code) ? n * 100 : n;
  };
  for (const s of analysis.societes) {
    const e = ent(s.company_id, undefined, String(s.company_id));
    for (const x of s.exercices) {
      for (const [code, v] of Object.entries(x.ratios)) if (analysis.ratios.some((r) => r.code === code)) push(ratioMeasure(code), e, x.annee, ratioValue(code, v));
      for (const [code, p] of Object.entries(x.postes)) {
        const meta = analysis.postes[code];
        if (!meta) continue;
        push({ code: `poste.${code}`, famille: "poste", fr: meta.fr, ar: meta.ar, unite: "MDT", source: "cmf_etats" }, e, x.annee, (toNumber(p.valeur) ?? NaN) / 1e6);
      }
    }
  }
  for (const m of analysis.marche) {
    for (const [code, agg] of Object.entries(m.secteur)) {
      if (analysis.ratios.some((r) => r.code === code)) push(ratioMeasure(code), SECTOR_ID, m.annee, ratioValue(code, agg?.valeur));
    }
  }

  // CGA : séries du marché par branche
  for (const s of Object.values(market.series)) {
    if (s.frequence !== "annuelle") continue;
    const m: Measure = { code: `cga.${s.code}`, famille: "cga", fr: s.libelle_fr, ar: s.libelle_ar, unite: s.unite, source: "cga_stats" };
    for (const p of s.serie) if (/^\d{4}$/.test(p.periode)) push(m, MARKET_ID, Number(p.periode), toNumber(p.valeur));
  }

  // Indicateurs d'activité publiés au CMF : valeurs annuelles (milliers de dinars → MDT)
  for (const [cid, soc] of Object.entries(activity.societes)) {
    const e = ent(Number(cid), undefined, cid);
    for (const [code, pts] of Object.entries(soc.indicateurs)) {
      const meta = activity.indicateurs[code];
      if (!meta) continue;
      const m: Measure = { code: `activite.${code}`, famille: "activite", fr: meta.libelle_fr, ar: meta.libelle_ar, unite: "MDT", source: "cmf_indic_trim" };
      for (const p of pts) if (/^\d{4}$/.test(p[0])) push(m, e, Number(p[0]), (toNumber(p[1]) ?? NaN) / 1000);
    }
  }

  return {
    genere_le: generated,
    colonnes: ["mesure", "entite", "annee", "valeur"],
    mesures: [...mesures.values()],
    entites: [...entites.values()].sort((a, b) => a.nom.localeCompare(b.nom, "fr")),
    lignes,
  };
}
