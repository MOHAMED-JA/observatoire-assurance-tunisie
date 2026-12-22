import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { Card } from "@/components/ui/card";
import { VersionsExplorer, type ComparisonItem } from "@/components/versions-explorer";
import { getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getVersionsDict } from "@/lib/i18n-versions";
import { PATHS } from "@/lib/nav";
import { blockAnchors, docTitle, docTitleLang, textLangFor } from "@/lib/reglementation";
import { sectionMeta } from "@/lib/seo";
import type { RegBlock } from "@/lib/types";
import type { ComparedArticle } from "@/lib/versions";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  const v = getVersionsDict(locale);
  return sectionMeta(locale, "regulation", v.title, v.shareDescription, "comparer/");
}

function readJson<T>(file: string | null | undefined): T | null {
  const path = file ? join(process.cwd(), "public", file) : null;
  return path && existsSync(path) ? (JSON.parse(readFileSync(path, "utf-8")) as T) : null;
}

/** Repère, dans le lecteur du site, de chaque article comparé (calculé comme le lecteur). */
function articleAnchors(text: string | null | undefined, comparison: string): Record<number, string> {
  const anchors = blockAnchors(readJson<{ blocs: RegBlock[] }>(text)?.blocs ?? []);
  const articles = readJson<{ articles: ComparedArticle[] }>(comparison)?.articles ?? [];
  return Object.fromEntries(articles.flatMap(({ bloc }) => (bloc !== null && anchors[bloc] ? [[bloc, anchors[bloc]] as const] : [])));
}

export default async function ComparePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const v = getVersionsDict(locale);
  const first = textLangFor(locale);
  const items: ComparisonItem[] = getReglementation().documents.flatMap((doc) =>
    (doc.comparaisons ?? []).map((comparison) => ({
      comparison, title: docTitle(doc, locale), titleLang: docTitleLang(doc, locale), anchors: articleAnchors(doc.versions[comparison.langue]?.fichier, comparison.fichier),
      reader: `/${locale}/${PATHS.regulation}${doc.slug}/?langue=${comparison.langue}`,
    })))
    // d'abord les textes dans la langue de la page, le plus long en tête
    .sort((a, b) => Number(b.comparison.langue === first) - Number(a.comparison.langue === first) || b.comparison.nb_articles - a.comparison.nb_articles);

  return (
    <div data-testid="versions-page">
      <Link href={`/${locale}/${PATHS.regulation}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-accent">
        <ArrowLeft size={15} className="rtl:rotate-180" aria-hidden />{getDict(locale).regulation.back}
      </Link>
      <PageTitle locale={locale} title={v.title} intro={v.intro} />
      <details className="mb-6 rounded-2xl border border-line bg-surface p-4 text-sm leading-relaxed" data-testid="versions-notice" open>
        <summary className="flex cursor-pointer items-center gap-2 font-semibold"><Info size={18} className="shrink-0 text-accent" aria-hidden />{v.noticeTitle}</summary>
        <ul className="mt-2 max-w-[85ch] list-disc space-y-1 ps-5">{v.notice.map((x) => <li key={x}>{x}</li>)}</ul>
      </details>
      {items.length ? <VersionsExplorer items={items} locale={locale} /> : <Card><p>{v.noData}</p></Card>}
    </div>
  );
}
