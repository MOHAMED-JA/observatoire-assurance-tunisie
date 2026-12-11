import type { Metadata } from "next";
import { MarketExplorer } from "@/components/market-explorer";
import { CompanyProfiles } from "@/components/company-profiles";
import { SectorBranchesView } from "@/components/sector-branches";
import { SectorLongRun } from "@/components/sector-long-run";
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
  const market = getMarket();
  return (
    <>
      <PageTitle locale={locale} title={d.market.title} intro={d.market.intro} />
      <MarketExplorer locale={locale} market={market} names={names} />
      {market.secteur && market.secteur.parts.length + market.secteur.penetration.length > 0 && (
        <div className="mt-10"><SectorLongRun locale={locale} sector={market.secteur} names={names} /></div>
      )}
      {market.secteur?.branches && market.secteur.branches.annees.length > 0 && (
        <>
          <div className="mt-10"><SectorBranchesView locale={locale} data={market.secteur.branches} names={names} /></div>
          <div className="mt-10"><CompanyProfiles locale={locale} data={market.secteur.branches} names={names} /></div>
        </>
      )}
    </>
  );
}
