import type { Metadata } from "next";
import { FilialeVie } from "@/components/filiale-vie";
import { FusionSimulator } from "@/components/fusion-simulator";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { PageTitle } from "@/components/page-title";
import { getBenchmark, getCompanies, getMarket } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getDuelDict } from "@/lib/i18n-duel";
import { FILIALE_TXT } from "@/lib/i18n-filiale";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getDuelDict(locale).fusion;
  return sectionMeta(locale, "merger", t.title, t.intro);
}

export default async function FusionPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getDuelDict(locale).fusion;
  const data = getBenchmark();
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <PageTabs locale={locale} tabs={[{ id: "fusion", label: FILIALE_TXT[locale].tabs.fusion, params: ["a", "b"] }, { id: "filiale", label: FILIALE_TXT[locale].tabs.filiale, params: ["soc"] }]}>
      <PageTab id="fusion"><FusionSimulator locale={locale} data={data} parts={(getMarket().secteur?.parts ?? []).filter((p) => data.annees.includes(p.annee))}
        names={Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]))} /></PageTab>
      <PageTab id="filiale"><FilialeVie locale={locale} data={data} /></PageTab>
      </PageTabs>
    </>
  );
}
