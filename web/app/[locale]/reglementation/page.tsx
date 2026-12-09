import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { RegulationList } from "@/components/regulation-list";
import { Card } from "@/components/ui/card";
import { getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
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
      {!data.documents?.length ? (
        <Card><p className="text-ink-2">{d.regulation.noData}</p></Card>
      ) : (
        <RegulationList locale={locale} data={data} />
      )}
    </>
  );
}
