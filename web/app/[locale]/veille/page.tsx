import type { Metadata } from "next";
import { NewsExplorer } from "@/components/news-explorer";
import { PageTitle } from "@/components/page-title";
import { Card } from "@/components/ui/card";
import { getNews } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).news.title };
}

export default async function NewsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  return (
    <>
      <PageTitle title={d.news.title} intro={d.news.intro} />
      <Card>
        <NewsExplorer locale={locale} items={getNews()} />
      </Card>
    </>
  );
}
