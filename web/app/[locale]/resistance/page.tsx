import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { StressTest } from "@/components/stress-test";
import { getBenchmark } from "@/lib/data";
import { stressBases } from "@/lib/stress";
import type { SiteLocale } from "@/lib/format";
import { getLabDict } from "@/lib/i18n-lab";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getLabDict(locale).stress;
  return sectionMeta(locale, "stress", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getLabDict(locale).stress;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <StressTest locale={locale} {...stressBases(getBenchmark())} />
    </>
  );
}
