import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { CmfDocsExplorer } from "@/components/cmf-docs-explorer";
import { EtatsPanel } from "@/components/etats-panel";
import { NewsExplorer } from "@/components/news-explorer";
import { PageTitle } from "@/components/page-title";
import { ReportSearch } from "@/components/report-search";
import { reportSummaries } from "@/lib/resumes";
import { VeilleTabs } from "@/components/veille-tabs";
import { getCompanies, getNews, getPublications, getRapports } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { SECTOR_SOURCES } from "@/lib/news";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "news", getDict(locale).news.title);
}

export default async function NewsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const pub = getPublications();
  // Rapports annuels : seulement le secteur (CGA, FTUSA) ; les documents des sociétés vont sous « États financiers ».
  const news = getNews();
  const sector = news.filter((n) => (SECTOR_SOURCES as readonly string[]).includes(n.source_id));
  const ofCompanies = news.filter((n) => !(SECTOR_SOURCES as readonly string[]).includes(n.source_id));
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  return (
    <>
      <PageTitle locale={locale} title={d.news.title} intro={d.news.intro} />
      <VeilleTabs locale={locale} panels={{
        rapports: <NewsExplorer locale={locale} items={sector} companies={companies} />,
        etats: <EtatsPanel locale={locale}
          cmf={<CmfDocsExplorer kind="ef" locale={locale} docs={pub.etats_financiers} companies={companies} />}
          societes={<NewsExplorer locale={locale} items={ofCompanies} companies={companies} />} />,
        indicateurs: <CmfDocsExplorer kind="trim" locale={locale} docs={pub.indicateurs_trimestriels} companies={companies} />,
        recherche: <ReportSearch locale={locale} rapports={getRapports()} summaries={reportSummaries()} />,
      }} />
    </>
  );
}
