import type { Metadata } from "next";
import { BarePage } from "@/components/bare-page";
import { ChartBuilder } from "@/components/chart-builder";
import type { Locale } from "@/lib/format";
import { getLot4Dict } from "@/lib/i18n-lot4";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return { title: getLot4Dict(locale).embed.title, robots: { index: false, follow: true } };
}

export default async function EmbedPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return (
    <>
      <BarePage />
      <ChartBuilder locale={locale} embed />
    </>
  );
}
