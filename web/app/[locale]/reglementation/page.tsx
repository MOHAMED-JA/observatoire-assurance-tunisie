import type { Metadata } from "next";
import Link from "next/link";
import { Brain, Landmark } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { RegulationList } from "@/components/regulation-list";
import { Card } from "@/components/ui/card";
import { getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getLfDict } from "@/lib/i18n-lf";
import { getPlusDict } from "@/lib/i18n-plus";
import { PATHS } from "@/lib/nav";
import { shareMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const d = getDict(locale);
  return { title: d.regulation.title, ...shareMeta(locale, `${d.regulation.title} · ${d.site}`, d.regulation.shareDescription, "reglementation/", d.site) };
}

export default async function RegulationPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const data = getReglementation();
  return (
    <>
      <PageTitle locale={locale} title={d.regulation.title} intro={d.regulation.intro} />
      <p className="-mt-2 mb-5 text-sm">
        <Link href={`/${locale}/${PATHS.search}`} className="inline-flex items-center gap-1.5 text-accent hover:underline" data-testid="semantic-link">
          <Brain size={15} aria-hidden />{getPlusDict(locale).semantic.title}
        </Link>
      </p>
      <Link href={`/${locale}/${PATHS.regulation}lois-de-finances/`} data-testid="lf-link"
        className="mb-8 flex items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-panel transition-colors hover:border-accent">
        <Landmark size={20} className="mt-0.5 shrink-0 text-accent" aria-hidden />
        <span>
          <span className="block font-medium">{getLfDict(locale).link}</span>
          <span className="block text-sm text-ink-2">{getLfDict(locale).linkSub}</span>
        </span>
      </Link>
      {!data.documents?.length ? (
        <Card><p className="text-ink-2">{d.regulation.noData}</p></Card>
      ) : (
        <RegulationList locale={locale} data={data} />
      )}
    </>
  );
}
