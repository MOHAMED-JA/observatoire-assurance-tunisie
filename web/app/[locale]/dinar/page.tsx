import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { DinarJourney } from "@/components/dinar-journey";
import { getAnalysis, getCompanies } from "@/lib/data";
import { buildDinars } from "@/lib/dinar";
import type { SiteLocale } from "@/lib/format";
import { getLabDict } from "@/lib/i18n-lab";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getLabDict(locale).dinar;
  return sectionMeta(locale, "dinar", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getLabDict(locale).dinar;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <DinarJourney locale={locale} data={buildDinars(getAnalysis())} names={Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]))} />
    </>
  );
}
