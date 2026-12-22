import type { Metadata } from "next";
import { MarketCity } from "@/components/market-city";
import { PageTitle } from "@/components/page-title";
import { getBenchmark, getCompanies, getMarket } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { buildMarketYears } from "@/lib/market-years";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getCityDict } from "@/lib/i18n-ville";
import { sectionMeta } from "@/lib/seo";

const cityYears = () => buildMarketYears(getMarket().secteur?.parts ?? [], Object.fromEntries(getCompanies().map((c) => [c.id, c.nom])));
const intro = (locale: SiteLocale) => { const y = cityYears(); return fill(getCityDict(locale).intro, { a: y[0]?.annee ?? "", b: y.at(-1)?.annee ?? "" }); };

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "city", getCityDict(locale).title, intro(locale));
}

export default async function CityPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const years = cityYears();
  const have = new Set(years.map((y) => y.annee));
  const missing: number[] = [];
  if (years.length) for (let y = years[0]!.annee; y <= years.at(-1)!.annee; y++) if (!have.has(y)) missing.push(y);
  const colors = Object.fromEntries(getBenchmark().entites.filter((e) => e.type === "societe").map((e) => [`c${e.membres[0]}`, { clair: e.couleur.clair, sombre: e.couleur.sombre }]));
  return (
    <>
      <PageTitle locale={locale} title={getCityDict(locale).title} intro={intro(locale)} />
      {years.length === 0 ? <p className="text-sm text-ink-2">{getDict(locale).na}</p> : <MarketCity locale={locale} years={years} missing={missing} colors={colors} />}
    </>
  );
}
