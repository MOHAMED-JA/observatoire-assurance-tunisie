import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { UpdatesExplorer } from "@/components/updates-explorer";
import { getChanges, getCompanies } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return {
    title: getPlusDict(locale).updates.title,
    alternates: { types: { "application/atom+xml": `/flux/${locale}.xml` } },
  };
}

export default async function UpdatesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getPlusDict(locale).updates;
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <UpdatesExplorer locale={locale} data={getChanges()} companies={companies} />
    </>
  );
}
