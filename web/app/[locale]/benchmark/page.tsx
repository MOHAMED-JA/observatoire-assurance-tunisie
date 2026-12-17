import type { Metadata } from "next";
import { BenchmarkExplorer } from "@/components/benchmark-explorer";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { getBenchmark, getSources } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getBenchDict } from "@/lib/i18n-benchmark";
import { shareMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const t = getBenchDict(locale);
  return { title: t.title, ...shareMeta(locale, `${t.title} · ${getDict(locale).site}`, t.intro, "benchmark/", getDict(locale).site) };
}

export default async function BenchmarkPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getBenchDict(locale);
  const data = getBenchmark();
  const src = getSources();
  const cmf = src.find((s) => s.id === "cmf_etats");
  const ftusa = src.find((s) => s.id === "ftusa_secteur");
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <BenchmarkExplorer locale={locale} data={data} />
      <SourceNote locale={locale} sourceId="cmf_etats" url={cmf?.url} collected={cmf?.dernier_succes} calculated />
      <SourceNote locale={locale} sourceId="ftusa_secteur" url={ftusa?.url} collected={ftusa?.dernier_succes} />
    </>
  );
}
