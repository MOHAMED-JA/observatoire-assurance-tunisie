import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { MarketExplorer } from "@/components/market-explorer";
import { CompanyProfiles } from "@/components/company-profiles";
import { SectorBranchesView } from "@/components/sector-branches";
import { SectorLongRun } from "@/components/sector-long-run";
import { PageTitle } from "@/components/page-title";
import { FriseList, FriseProvider, FriseToggle } from "@/components/frise";
import { getCompanies, getMarket, getReglementation } from "@/lib/data";
import { friseEvents } from "@/lib/frise";
import { marketYears } from "@/lib/series";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "market", getDict(locale).market.title);
}

export default async function MarketPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  const market = getMarket();
  const events = friseEvents(getReglementation().documents);
  // Intervalle couvert par les graphiques de la page : la liste de la frise s'y limite.
  const years = [
    ...marketYears(market).map(Number),
    ...(market.secteur?.penetration ?? []).map((p) => p.annee),
    ...(market.secteur?.branches?.annees ?? []).map((a) => a.annee),
  ].filter((y) => Number.isFinite(y));
  return (
    <FriseProvider events={events}>
      <PageTitle locale={locale} title={d.market.title} intro={d.market.intro} />
      <div className="mb-6"><FriseToggle locale={locale} /></div>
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
      {years.length > 0 && <div className="mt-10"><FriseList locale={locale} from={Math.min(...years)} to={Math.max(...years)} /></div>}
    </FriseProvider>
  );
}
