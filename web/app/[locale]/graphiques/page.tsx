import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { ChartBuilder } from "@/components/chart-builder";
import { PageTitle } from "@/components/page-title";
import type { Locale } from "@/lib/format";
import { getLot2Dict } from "@/lib/i18n-lot2";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "builder", getLot2Dict(locale).builder.title);
}

export default async function BuilderPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getLot2Dict(locale).builder;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <ChartBuilder locale={locale} />
    </>
  );
}
