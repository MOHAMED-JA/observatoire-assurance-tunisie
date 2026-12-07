"use client";

import { useMemo, useState } from "react";
import { ExternalLink, FileText } from "lucide-react";
import { sourceLabel } from "./source-note";
import { Badge } from "./ui/badge";
import { Segmented } from "./ui/select";
import { fmtDate, newsYear, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import type { NewsItem } from "@/lib/types";

export function NewsExplorer({ locale, items }: { locale: Locale; items: NewsItem[] }) {
  const d = getDict(locale);
  const orgs = useMemo(() => [...new Set(items.map((n) => sourceLabel(n.source_id, "fr")))].sort(), [items]);
  const [org, setOrg] = useState<string>("all");
  const shown = useMemo(() => items
    .filter((n) => org === "all" || sourceLabel(n.source_id, "fr") === org)
    .sort((a, b) => newsYear(b.titre) - newsYear(a.titre) || a.titre.localeCompare(b.titre, "fr", { numeric: true })),
  [items, org]);
  if (items.length === 0) return <p className="text-ink-2">{d.news.empty}</p>;
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Segmented label={d.news.filter} value={org} onChange={setOrg}
          options={[{ value: "all", label: d.news.all }, ...orgs.map((o) => ({ value: o, label: sourceLabel(
            items.find((n) => sourceLabel(n.source_id, "fr") === o)!.source_id, locale) }))]} />
        <p className="text-sm text-ink-2" aria-live="polite" data-testid="news-count">{t(d.news.count, { n: shown.length })}</p>
      </div>
      <ul className="divide-y divide-line" data-testid="news-list">
        {shown.map((n) => (
          <li key={n.url} className="flex flex-wrap items-start gap-3 py-3">
            <FileText size={18} className="mt-0.5 shrink-0 text-ink-2" aria-hidden />
            <div className="min-w-0 flex-1">
              <a href={n.url} target="_blank" rel="noopener" lang={n.langue}
                className="inline-flex items-center gap-1 font-medium text-accent hover:underline">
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
    </>
  );
}
