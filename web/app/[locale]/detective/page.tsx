import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { MarketDetective } from "@/components/market-detective";
import { getAnalysis, getBenchmark, getCompanies, getMarket } from "@/lib/data";
import { posteLabel, ratioLabel } from "@/lib/data-labels";
import { investigate } from "@/lib/detective";
import { getPlusDict } from "@/lib/i18n-plus";
import type { SiteLocale } from "@/lib/format";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getLab2Dict(locale).detective;
  return sectionMeta(locale, "detective", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getLab2Dict(locale).detective;
  const a = getAnalysis(), cases = investigate(a, getMarket(), getBenchmark());
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  const used = new Set(cases.flatMap((c) => c.clues.map((k) => k.label)));
  const labels = Object.fromEntries([...used].flatMap((k) => { const r = k.startsWith("r:") ? a.ratios.find((x) => x.code === k.slice(2)) : undefined; return r ? [[k, ratioLabel(r, locale)]] : a.postes[k] ? [[k, posteLabel(k, a.postes[k], locale)]] : []; }));
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <MarketDetective locale={locale} cases={cases} names={names} labels={labels} branches={getPlusDict(locale).branches.labels} />
    </>
  );
}
