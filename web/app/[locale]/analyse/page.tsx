import type { Metadata } from "next";
import { AnalysisExplorer } from "@/components/analysis-explorer";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { getActivity, getAnalysis, getCompanies, getSources } from "@/lib/data";
import { cessionRates } from "@/lib/analysis-tools";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { shareMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const d = getDict(locale);
  return { title: d.analysis.title, ...shareMeta(locale, `${d.analysis.title} · ${d.site}`, d.analysis.shareDescription, "analyse/", d.site) };
}

export default async function AnalysisPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const data = getAnalysis();
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  const src = getSources().find((s) => s.id === "cmf_etats");
  return (
    <>
      <PageTitle locale={locale} title={d.analysis.title} intro={d.analysis.intro} />
      <AnalysisExplorer locale={locale} data={data} companies={companies} cession={cessionRates(getActivity())} />
      <SourceNote locale={locale} sourceId="cmf_etats" url={src?.url} collected={src?.dernier_succes} calculated />
    </>
  );
}
