import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { PageTitle } from "@/components/page-title";
import { TimeMachine } from "@/components/time-machine";
import { getCompanies, getMarket, getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { friseEvents } from "@/lib/frise";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getTempsDict } from "@/lib/i18n-temps";
import { buildSeries, leaders, yearSpan } from "@/lib/time-machine";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "time", getTempsDict(locale).title);
}

export default async function TimeMachinePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getTempsDict(locale);
  const sector = getMarket().secteur;
  const series = sector ? buildSeries(sector) : [];
  const span = yearSpan(series);
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={fill(t.intro, { a: span?.[0] ?? "", b: span?.[1] ?? "" })} />
      {!sector || !span ? <p className="text-sm text-ink-2">{getDict(locale).na}</p> : (
        <TimeMachine locale={locale} series={series} leaders={leaders(sector, names)} events={friseEvents(getReglementation().documents)} from={span[0]} to={span[1]} />
      )}
    </>
  );
}
