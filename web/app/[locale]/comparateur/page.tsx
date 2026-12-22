import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { Comparator, type CompareData } from "@/components/comparator";
import { PageTitle } from "@/components/page-title";
import { getActivity, getCompanies, getMarket } from "@/lib/data";
import { toNumber, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { CMF_BASES } from "@/lib/series";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "compare", getDict(locale).compare.title);
}

export default async function ComparePage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const activity = getActivity();
  const market = getMarket();
  const companies = [...getCompanies()].sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const values: CompareData["values"] = { primes_nettes_cga: {}, part_marche_cga: {} };
  // CGA : primes nettes et parts de marché, toutes les sociétés d'assurance directe, chaque exercice publié
  for (const y of market.concentration.annees) {
    for (const p of y.parts) {
      (values.primes_nettes_cga![p.company_id] ??= []).push([String(y.annee), p.valeur_mdt]);
      (values.part_marche_cga![p.company_id] ??= []).push([String(y.annee), p.part_pct]);
    }
  }
  // CMF : indicateurs trimestriels des sociétés qui les publient
  for (const b of CMF_BASES) {
    for (const [id, s] of Object.entries(activity.societes)) {
      const pts = s.indicateurs[`${b}.total`];
      if (pts) (values[b] ??= {})[id] = pts.map(([p, v]) => [p, v]);
    }
  }
  const last = market.concentration.annees.at(-1);
  const defaults = [...(last?.parts ?? [])].sort((a, b) => (toNumber(b.valeur_mdt) ?? 0) - (toNumber(a.valeur_mdt) ?? 0))
    .slice(0, 3).map((p) => p.company_id);
  const data: CompareData = {
    companies: companies.map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null })),
    bases: CMF_BASES.filter((b) => values[b]),
    values,
    defaults,
    cgaUrl: market.concentration.url_document,
  };
  return (
    <>
      <PageTitle locale={locale} title={d.compare.title} intro={d.compare.intro} />
      <Comparator locale={locale} data={data} />
    </>
  );
}
