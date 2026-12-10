import type { Metadata } from "next";
import Link from "next/link";
import { Brain } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { RegulationList } from "@/components/regulation-list";
import { Card } from "@/components/ui/card";
import { getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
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
      {!data.documents?.length ? (
        <Card><p className="text-ink-2">{d.regulation.noData}</p></Card>
      ) : (
        <RegulationList locale={locale} data={data} />
      )}
    </>
  );
}
