import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { ArMarket, type ArYear } from "@/components/ar-market";
import { PageTitle } from "@/components/page-title";
import { arBars, arYears } from "@/lib/ar-data";
import { layoutBars } from "@/lib/ar-model";
import { getMarket } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getRaDict } from "@/lib/i18n-ra";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "ar3d", getRaDict(locale).title);
}

export default async function RealiteAugmenteePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getRaDict(locale);
  // même disposition que la maquette GLB servie par /modeles/marche-AAAA.glb (étiquettes alignées)
  const years: ArYear[] = arYears().flatMap((annee) => {
    const d = arBars(annee);
    return d && d.bars.length ? [{ annee, bars: layoutBars(d.bars).bars, url: d.url, page: d.page, total: d.total }] : [];
  });
  const sourceId = getMarket().secteur?.source_id ?? "ftusa_secteur";
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      {years.length ? <ArMarket locale={locale} years={years} sourceId={sourceId} /> : <p className="text-sm text-ink-2">{getDict(locale).na}</p>}
    </>
  );
}
