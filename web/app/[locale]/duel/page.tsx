import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { ComparatorSection } from "@/components/comparator-section";
import { getDict } from "@/lib/i18n";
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
  const sp = getSpacesDict(locale);
  return (
    <>
      <PageTitle locale={locale} title={sp.pages.duel} />
      <PageTabs locale={locale} tabs={[{ id: "duel", label: sp.tabs.duel! }, { id: "evolution", label: sp.tabs.evolution!, params: ["societes"] }]}>
        <PageTab id="duel">
          <p className="mb-4 max-w-[68ch] text-sm text-ink-2">{t.intro}</p>
          <DuelBoard locale={locale} data={getBenchmark()} />
        </PageTab>
        <PageTab id="evolution">
          <p className="mb-4 max-w-[68ch] text-sm text-ink-2">{getDict(locale).compare.intro}</p>
          <ComparatorSection locale={locale} />
        </PageTab>
      </PageTabs>
    </>
  );
}
