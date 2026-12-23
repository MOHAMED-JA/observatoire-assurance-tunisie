import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { PressWall } from "@/components/press-wall";
import { getPress } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getPressDict } from "@/lib/i18n-press";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getPressDict(locale);
  return sectionMeta(locale, "press", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getPressDict(locale);
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <PressWall locale={locale} items={getPress()} />
    </>
  );
}
