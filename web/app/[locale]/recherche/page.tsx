import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { PageTitle } from "@/components/page-title";
import { SemanticSearch, type SemDocInfo } from "@/components/semantic-search";
import { getRapports, getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getPlusDict } from "@/lib/i18n-plus";
import { PATHS } from "@/lib/nav";
import { docTitle } from "@/lib/reglementation";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "search", getPlusDict(locale).semantic.title);
}

export default async function SemanticPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getPlusDict(locale).semantic;
  const d = getDict(locale);
  const regTitles = Object.fromEntries(getReglementation().documents.map((doc) => [doc.slug, docTitle(doc, locale)]));
  const reports: Record<string, SemDocInfo> = Object.fromEntries(
    getRapports().filter((r) => r.fichier).map((r) => [r.slug, { titre: r.titre, url: r.url }]));
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <SemanticSearch locale={locale} regTitles={regTitles} reports={reports} />
      <p className="mt-6 text-sm text-ink-2">
        {t.keywordLinks}{" "}
        <Link href={`/${locale}/${PATHS.regulation}`} className="text-accent hover:underline">{d.nav.regulation}</Link>
        {" · "}
        <Link href={`/${locale}/${PATHS.news}#recherche-rapports`} className="text-accent hover:underline">{getPlusDict(locale).search.title}</Link>
      </p>
    </>
  );
}
