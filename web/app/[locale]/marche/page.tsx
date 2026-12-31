import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import { MarketExplorer } from "@/components/market-explorer";
import { CompanyProfiles } from "@/components/company-profiles";
import { SectorBranchesView } from "@/components/sector-branches";
import { SectorLongRun } from "@/components/sector-long-run";
import { RecordsSecteur } from "@/components/records-secteur";
import { recordsSecteur } from "@/lib/records";
import { PageTitle } from "@/components/page-title";
import { FriseList, FriseProvider, FriseToggle } from "@/components/frise";
import { getAnalysis, getCompanies, getMarket, getReglementation } from "@/lib/data";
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
  const sp = getSpacesDict(locale).tabs;
  const longRun = market.secteur && market.secteur.parts.length + market.secteur.penetration.length > 0 ? market.secteur : null;
  const branches = market.secteur?.branches?.annees.length ? market.secteur.branches : null;
  const records = recordsSecteur(market, getAnalysis());
  return (
    <FriseProvider events={events}>
      <PageTitle locale={locale} title={d.market.title} intro={d.market.intro} />
      <div className="mb-4"><FriseToggle locale={locale} /></div>
      <PageTabs locale={locale} tabs={[
        { id: "apercu", label: sp.apercu! },
        ...(longRun ? [{ id: "long", label: sp.long!.replace("{y}", String(Math.min(...years))) }, { id: "parts", label: sp.parts!, params: ["parts-societe"] }] : []),
        ...(branches ? [{ id: "branches", label: sp.branches!, params: ["branches-societe", "branches-annee", "branches-vue"] },
          { id: "profils", label: sp.profils!, params: ["profil-annee", "profil-vue"] }] : []),
        ...(records.length ? [{ id: "records", label: sp.records! }] : []),
      ]}>
        <PageTab id="apercu"><MarketExplorer locale={locale} market={market} names={names} /></PageTab>
        {longRun && <PageTab id="long"><SectorLongRun part="taille" locale={locale} sector={longRun} names={names} /></PageTab>}
        {longRun && <PageTab id="parts"><SectorLongRun part="parts" locale={locale} sector={longRun} names={names} /></PageTab>}
        {branches && <PageTab id="branches"><SectorBranchesView locale={locale} data={branches} names={names} /></PageTab>}
        {branches && <PageTab id="profils"><CompanyProfiles locale={locale} data={branches} names={names} /></PageTab>}
        {records.length > 0 && <PageTab id="records"><RecordsSecteur locale={locale} records={records} names={names} /></PageTab>}
      </PageTabs>
      {years.length > 0 && <div className="mt-10"><FriseList locale={locale} from={Math.min(...years)} to={Math.max(...years)} /></div>}
    </FriseProvider>
  );
}
