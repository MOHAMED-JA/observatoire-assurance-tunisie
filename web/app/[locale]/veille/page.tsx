import type { Metadata } from "next";
import { CmfDocsExplorer } from "@/components/cmf-docs-explorer";
import { NewsExplorer } from "@/components/news-explorer";
import { PageTitle } from "@/components/page-title";
import { ReportSearch } from "@/components/report-search";
import { VeilleTabs } from "@/components/veille-tabs";
import { getCompanies, getNews, getPublications, getRapports } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).news.title };
}

export default async function NewsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const pub = getPublications();
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  return (
    <>
      <PageTitle locale={locale} title={d.news.title} intro={d.news.intro} />
      <VeilleTabs locale={locale} panels={{
        rapports: <NewsExplorer locale={locale} items={getNews()} companies={companies} />,
        etats: <CmfDocsExplorer kind="ef" locale={locale} docs={pub.etats_financiers} companies={companies} />,
        indicateurs: <CmfDocsExplorer kind="trim" locale={locale} docs={pub.indicateurs_trimestriels} companies={companies} />,
        recherche: <ReportSearch locale={locale} rapports={getRapports()} />,
      }} />
    </>
  );
}
