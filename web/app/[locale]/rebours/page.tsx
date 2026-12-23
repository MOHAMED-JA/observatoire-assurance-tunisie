import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { GoalSeeker } from "@/components/goal-seeker";
import { getBenchmark, getCompanies, getMarket } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getLabDict } from "@/lib/i18n-lab";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getLabDict(locale).goal;
  return sectionMeta(locale, "goal", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getLabDict(locale).goal;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <GoalSeeker locale={locale} data={getBenchmark()} parts={getMarket().secteur?.parts ?? []} names={Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]))} />
    </>
  );
}
