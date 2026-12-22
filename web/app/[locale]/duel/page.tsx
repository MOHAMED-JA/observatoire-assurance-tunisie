import type { Metadata } from "next";
import { DuelBoard } from "@/components/duel-board";
import { PageTitle } from "@/components/page-title";
import { getBenchmark } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getDuelDict } from "@/lib/i18n-duel";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getDuelDict(locale).duel;
  return sectionMeta(locale, "duel", t.title, t.intro);
}

export default async function DuelPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getDuelDict(locale).duel;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <DuelBoard locale={locale} data={getBenchmark()} />
    </>
  );
}
