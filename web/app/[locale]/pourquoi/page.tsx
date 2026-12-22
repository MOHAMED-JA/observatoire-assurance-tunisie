import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { WhyExplorer } from "@/components/why-explorer";
import { getCompanies, getMarket } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getDuelDict } from "@/lib/i18n-duel";
import { sectionMeta } from "@/lib/seo";
import { buildWhyData } from "@/lib/why";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getDuelDict(locale).why;
  return sectionMeta(locale, "why", t.title, t.intro);
}

export default async function WhyPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getDuelDict(locale).why;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <WhyExplorer locale={locale} data={buildWhyData(getMarket(), Object.fromEntries(getCompanies().map((c) => [c.id, c.nom])))} />
    </>
  );
}
