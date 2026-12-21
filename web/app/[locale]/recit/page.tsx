import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { Presentation as PresentationIcon } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { Story } from "@/components/story";
import { getAnalysis, getCompanies, getMarket } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { sectorHealth } from "@/lib/health";
import { getDict } from "@/lib/i18n";
import { getLot4Dict } from "@/lib/i18n-lot4";
import { fill } from "@/lib/i18n-plus";
import { PATHS } from "@/lib/nav";
import { buildSlides } from "@/lib/slides";
import { storyFacts } from "@/lib/story";

function facts() {
  return storyFacts(getMarket().secteur, getCompanies(), sectorHealth(getAnalysis().marche));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const f = facts();
  const { locale } = await params;
  return sectionMeta(locale, "story", fill(getLot4Dict(locale).story.title, { y: f?.annee ?? "" }));
}

export default async function StoryPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getLot4Dict(locale).story;
  const f = facts();
  return (
    <>
      <PageTitle locale={locale} title={fill(t.title, { y: f?.annee ?? "" })} intro={t.intro} />
      {f === null ? <p className="text-sm text-ink-2">{getDict(locale).na}</p> : (
        <>
          <p className="mb-6">
            <Link href={`/${locale}/${PATHS.presentation}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-accent hover:underline" data-testid="story-deck">
              <PresentationIcon size={16} aria-hidden />{t.deck}
            </Link>
          </p>
          {/* La couverture de la présentation sert de titre ici : le récit commence aux chiffres. */}
          <Story slides={buildSlides(f, locale).slice(1)} locale={locale} />
        </>
      )}
    </>
  );
}
