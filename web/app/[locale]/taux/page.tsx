import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { PageTitle } from "@/components/page-title";
import { RatesExplorer } from "@/components/rates-explorer";
import { getRates, getSources } from "@/lib/data";
import { RatesOutage } from "@/components/rates-outage";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "rates", getDict(locale).rates.title);
}

export default async function RatesPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  return (
    <>
      <PageTitle locale={locale} title={d.rates.title} intro={d.rates.intro} />
      <RatesOutage locale={locale} rates={getRates()} sources={getSources()} />
      <RatesExplorer locale={locale} rates={getRates()} />
    </>
  );
}
