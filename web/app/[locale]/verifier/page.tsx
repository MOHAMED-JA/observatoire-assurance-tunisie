import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { FactChecker } from "@/components/fact-checker";
import { getPlusDict } from "@/lib/i18n-plus";
import type { SiteLocale } from "@/lib/format";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getLab2Dict(locale).factcheck;
  return sectionMeta(locale, "factcheck", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getLab2Dict(locale).factcheck;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <FactChecker locale={locale} branches={getPlusDict(locale).branches.labels} />
    </>
  );
}
