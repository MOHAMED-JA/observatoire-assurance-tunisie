import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { BookOpen, Keyboard } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { Presentation } from "@/components/presentation";
import { getAnalysis, getCompanies, getMarket } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { sectorHealth } from "@/lib/health";
import { getDict } from "@/lib/i18n";
import { getLot4Dict } from "@/lib/i18n-lot4";
import { PATHS } from "@/lib/nav";
import { buildSlides } from "@/lib/slides";
import { storyFacts } from "@/lib/story";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "presentation", getLot4Dict(locale).deck.title);
}

export default async function PresentationPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getLot4Dict(locale).deck;
  const facts = storyFacts(getMarket().secteur, getCompanies(), sectorHealth(getAnalysis().marche));
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      {facts === null ? <p className="text-sm text-ink-2">{getDict(locale).na}</p> : (
        <>
          <Presentation slides={buildSlides(facts, locale)} locale={locale} />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-2">
            <p className="inline-flex items-center gap-2"><Keyboard size={16} aria-hidden className="shrink-0" />{t.keys}</p>
            <Link href={`/${locale}/${PATHS.story}`} className="inline-flex items-center gap-1.5 font-medium text-accent hover:underline">
              <BookOpen size={16} aria-hidden />{t.story}
            </Link>
          </div>
        </>
      )}
    </>
  );
}
