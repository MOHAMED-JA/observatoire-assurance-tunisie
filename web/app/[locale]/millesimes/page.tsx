import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { MillesimesExplorer } from "@/components/millesimes";
import { PageTitle } from "@/components/page-title";
import { companyName } from "@/lib/company-name";
import { getCompanies } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getMillesimesDict } from "@/lib/i18n-millesimes";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "vintage", getMillesimesDict(locale).title);
}

export default async function MillesimesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getMillesimesDict(locale);
  const noms = Object.fromEntries(getCompanies().map((c) => [c.id, companyName(c.nom)]));
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <MillesimesExplorer locale={locale} noms={noms} />
    </>
  );
}
