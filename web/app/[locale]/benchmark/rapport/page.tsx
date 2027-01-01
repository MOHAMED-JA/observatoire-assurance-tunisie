import type { Metadata } from "next";
import { RapportFeuille } from "@/components/rapport-feuille";
import { getBenchmark } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getRapportDict } from "@/lib/rapport-textes";
import { SITE_URL, sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getRapportDict(locale);
  return { ...sectionMeta(locale, "benchmark", `${t.rapport} – PDF`, t.avertissement, "rapport/"), robots: { index: false, follow: true } };
}

/** Rapport d'analyse à imprimer : ?e=<compagnie>&y=<exercice>&m=<comparaison> ; sans « e », toutes les compagnies. */
export default async function RapportPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  return <RapportFeuille locale={locale} data={getBenchmark()} site={SITE_URL} />;
}
