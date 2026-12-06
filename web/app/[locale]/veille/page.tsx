import type { Metadata } from "next";
import { ExternalLink, FileText } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { sourceLabel } from "@/components/source-note";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { getNews } from "@/lib/data";
import { fmtDate, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).news.title };
}

export default async function NewsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const items = [...getNews()].sort((a, b) => b.titre.localeCompare(a.titre, "fr", { numeric: true }));
  return (
    <>
      <PageTitle title={d.news.title} intro={d.news.intro} />
      <Card>
        {items.length === 0 ? <p className="text-ink-2">{d.news.empty}</p> : (
          <ul className="divide-y divide-line" data-testid="news-list">
            {items.map((n) => (
              <li key={n.url} className="flex flex-wrap items-start gap-3 py-3">
                <FileText size={18} className="mt-0.5 shrink-0 text-ink-2" aria-hidden />
                <div className="min-w-0 flex-1">
                  <a href={n.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 font-medium text-accent hover:underline" lang={n.langue}>
                    {n.titre}<ExternalLink size={12} aria-hidden />
                  </a>
                  <p className="mt-1 text-xs text-ink-2">
                    {sourceLabel(n.source_id, locale)} · {n.date ? fmtDate(n.date, locale) : `${d.news.detected} ${fmtDate(n.date_collecte, locale)}`}
                  </p>
                </div>
                <Badge>{d.news.categories[n.categorie] ?? n.categorie}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
