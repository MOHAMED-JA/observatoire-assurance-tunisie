import type { Metadata } from "next";
import { DuelSheet } from "@/components/duel-sheet";
import { getBenchmark, getMeta } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getDuelDict } from "@/lib/i18n-duel";
import { SITE_URL, sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getDuelDict(locale).duel;
  return { ...sectionMeta(locale, "duel", `${t.title} – PDF`, t.intro, "fiche/"), robots: { index: false, follow: true } };
}

export default async function DuelSheetPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  return <DuelSheet locale={locale} data={getBenchmark()} site={SITE_URL} generated={getMeta().genere_le} />;
}
