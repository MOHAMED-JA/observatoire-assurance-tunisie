import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import { Exercices, Glossaire, type Exemple } from "@/components/apprendre";
import { OngletCours } from "@/components/cours/onglet";
import { PageTitle } from "@/components/page-title";
import { GLOSSAIRE, poolExercices } from "@/lib/apprendre";
import { companyName } from "@/lib/company-name";
import { getAnalysis, getBenchmark, getCompanies, getMarket } from "@/lib/data";
import { pctSign, numberFormat, toNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getApprendreDict, remplir } from "@/lib/i18n-apprendre";
import { EtudeGuidee } from "@/components/etude";
import { etudes } from "@/lib/etude";
import { PATHS } from "@/lib/nav";
import type { SectorValue } from "@/lib/types";
import { unitLabel } from "@/lib/data-labels";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "learn", getApprendreDict(locale).title);
}

const last = (xs: SectorValue[]) => [...xs].sort((a, b) => b.annee - a.annee)[0];

/** Exemples réels du glossaire : chacun ne paraît que si sa valeur est publiée, avec sa source. */
function exemples(locale: Locale): Record<string, Exemple> {
  const t = getApprendreDict(locale);
  const nav = getDict(locale).nav;
  const nf = (v: number, d: number) => numberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
  const pct = (v: number, d = 1) => `${nf(v, d)}${pctSign(locale)}`;
  const out: Record<string, Exemple> = {};
  const noms = new Map(getCompanies().map((c) => [c.id, companyName(c.nom)]));

  const s = getMarket().secteur;
  const parts = [...(s?.parts ?? [])].sort((a, b) => b.annee - a.annee)[0];
  if (parts) {
    const src = { url: parts.url, page: parts.page };
    const total = toNumber(parts.total_dt);
    if (total) out["prime-emise"] = { texte: remplir(t.ex["prime-emise"], { a: parts.annee, v: `${nf(total / 1e6, 1)} ${unitLabel("MDT", locale)}` }), src };
    const lead = [...parts.societes].sort((a, b) => a.rang - b.rang)[0];
    const lp = toNumber(lead?.part_pct);
    if (lead && lp !== null) {
      out["part-marche"] = { texte: remplir(t.ex["part-marche"], { a: parts.annee, nom: (lead.company_id && noms.get(lead.company_id)) || lead.libelle, v: pct(lp, 2) }), src };
    }
    const hhi = toNumber(parts.hhi);
    if (hhi !== null) out.hhi = { texte: remplir(t.ex.hhi, { a: parts.annee, v: nf(hhi, 0), lecture: hhi < 1500 ? t.peuConcentre : "" }), src };
  }
  const pen = last(s?.penetration ?? []), dens = last(s?.primes_par_habitant ?? []);
  if (pen && toNumber(pen.valeur) !== null) out.penetration = { texte: remplir(t.ex.penetration, { a: pen.annee, v: pct(toNumber(pen.valeur)!, 2) }), src: { url: pen.url, page: pen.page } };
  if (dens && toNumber(dens.valeur) !== null) out.densite = { texte: remplir(t.ex.densite, { a: dens.annee, v: `${nf(toNumber(dens.valeur)!, 1)} ${unitLabel("DT", locale)}` }), src: { url: dens.url, page: dens.page } };

  // Agrégats du secteur calculés sur les états financiers publiés (page Analyse financière).
  const m = [...getAnalysis().marche].sort((a, b) => b.annee - a.annee)[0];
  if (m) {
    for (const [id, code] of [["sp", "sp"], ["ratio-combine", "combine"], ["roe", "roe"]] as const) {
      const r = m.secteur[code];
      const v = toNumber(r?.valeur ?? null);
      if (r && v !== null) {
        out[id] = { texte: remplir(t.ex[id], { a: m.annee, v: pct(v * 100) }), src: null,
          interne: { href: `/${locale}/${PATHS.analysis}`, label: `${nav.analysis} — ${remplir(t.exSecteur, { n: r.societes.length })}` } };
      }
    }
  }
  return out;
}

export default async function ApprendrePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getApprendreDict(locale);
  const noms = new Map(getCompanies().map((c) => [c.id, companyName(c.nom)]));
  const b = getBenchmark();
  const pool = poolExercices(b, getMarket().secteur?.parts ?? [], (id, libelle) => (id && noms.get(id)) || libelle);
  const sp = getSpacesDict(locale).tabs;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <PageTabs locale={locale} tabs={[{ id: "cours", label: sp.cours! }, { id: "glossaire", label: sp.glossaire! }, { id: "exercices", label: sp.exercices! }]}>
        <PageTab id="cours"><OngletCours locale={locale} /></PageTab>
        <PageTab id="glossaire"><Glossaire termes={GLOSSAIRE} exemples={exemples(locale)} nav={getDict(locale).nav as Record<string, string>} locale={locale} /></PageTab>
        <PageTab id="exercices"><EtudeGuidee {...etudes(b, locale)} locale={locale} /><Exercices pool={pool} locale={locale} /></PageTab>
      </PageTabs>
    </>
  );
}
