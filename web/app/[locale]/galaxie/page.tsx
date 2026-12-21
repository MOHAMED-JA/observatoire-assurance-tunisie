import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { MarketGalaxy } from "@/components/market-galaxy";
import { PageTitle } from "@/components/page-title";
import { getCompanies, getMarket } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { buildGalaxy } from "@/lib/galaxy";
import { getDict } from "@/lib/i18n";
import { getGalaxyDict } from "@/lib/i18n-galaxie";
import { fill } from "@/lib/i18n-plus";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "galaxy", getGalaxyDict(locale).title);
}

export default async function GalaxyPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getGalaxyDict(locale);
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  const years = buildGalaxy(getMarket().secteur?.parts ?? [], names);
  const first = years[0]?.annee, last = years[years.length - 1]?.annee;
  const have = new Set(years.map((y) => y.annee));
  const missing: number[] = [];
  if (first !== undefined && last !== undefined) for (let y = first; y <= last; y++) if (!have.has(y)) missing.push(y);
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={fill(t.intro, { a: first ?? "", b: last ?? "" })} />
      {years.length === 0 ? <p className="text-sm text-ink-2">{getDict(locale).na}</p> : <MarketGalaxy locale={locale} years={years} missing={missing} />}
    </>
  );
}
