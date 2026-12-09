import type { Metadata } from "next";
import { MarketExplorer } from "@/components/market-explorer";
import { PageTitle } from "@/components/page-title";
import { getCompanies, getMarket } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).market.title };
}

export default async function MarketPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  return (
    <>
      <PageTitle locale={locale} title={d.market.title} intro={d.market.intro} />
      <MarketExplorer locale={locale} market={getMarket()} names={names} />
    </>
  );
}
