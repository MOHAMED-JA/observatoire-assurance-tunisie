import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { PageTitle } from "@/components/page-title";
import { SqlConsole } from "@/components/sql-console";
import type { Locale } from "@/lib/format";
import { getLot2Dict } from "@/lib/i18n-lot2";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "sql", getLot2Dict(locale).sql.title);
}

export default async function SqlPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getLot2Dict(locale).sql;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <SqlConsole locale={locale} />
      <p className="mt-6 max-w-3xl text-xs text-ink-2">{t.note}</p>
    </>
  );
}
