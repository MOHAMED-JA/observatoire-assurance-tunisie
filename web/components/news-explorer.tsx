"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Check, FileText, Link2, RotateCcw, Search } from "lucide-react";
import { CompanyLogo } from "./company-logo";
import { sourceLabel } from "./source-note";
import { Select } from "./ui/select";
import { fmtDate, newsYear, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { NO_FILTER, ORG_LOGOS, filterNews, filtersFromQuery, filtersToQuery, newsYears, orgOf, type NewsFilters } from "@/lib/news";
import type { NewsItem } from "@/lib/types";
import { Pager } from "./ui/pager";
import { cn } from "@/lib/utils";

export interface NewsCompany { id: number; nom: string; cle: string; logo: string | null }

const ORG_TONE: Record<string, string> = {
  CMF: "bg-[color-mix(in_oklab,var(--series-1)_14%,transparent)] text-ink",
  CGA: "bg-[color-mix(in_oklab,var(--series-3)_16%,transparent)] text-ink",
  FTUSA: "bg-[color-mix(in_oklab,var(--series-2)_16%,transparent)] text-ink",
  SITES: "bg-[color-mix(in_oklab,var(--series-4)_16%,transparent)] text-ink",
};

/** Publications par page. */
const PAGE = 10;

export function NewsExplorer({ locale, items, companies }: { locale: Locale; items: NewsItem[]; companies: NewsCompany[] }) {
  const d = getDict(locale);
  const [f, setF] = useState<NewsFilters>(NO_FILTER);
  const [copied, setCopied] = useState(false);

  // Filtres initiaux lus dans l'adresse (lien partagé), puis tenus à jour dans l'adresse.
  useEffect(() => { setF(filtersFromQuery(window.location.search)); }, []);
  useEffect(() => {
    const url = `${window.location.pathname}${filtersToQuery(f)}${window.location.hash}`;
    if (url !== `${window.location.pathname}${window.location.search}${window.location.hash}`) window.history.replaceState(null, "", url);
  }, [f]);

  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const orgs = useMemo(() => [...new Set(items.map((n) => orgOf(n.source_id)))].sort(), [items]);
  const years = useMemo(() => newsYears(items), [items]);
  const withNews = useMemo(() => companies.filter((c) => items.some((n) => n.company_id === c.id))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr")), [companies, items]);
  const shown = useMemo(() => filterNews(items, f), [items, f]);
  const [num, setNum] = useState(0);
  useEffect(() => setNum(0), [f]);
  const groups = useMemo(() => {
    const g = new Map<number, NewsItem[]>();
    for (const n of shown.slice(num * PAGE, (num + 1) * PAGE)) { const y = newsYear(n.titre); g.set(y, [...(g.get(y) ?? []), n]); }
    return [...g.entries()];
  }, [shown, num]);
  const active = f.q !== "" || f.org !== "all" || f.year !== "all" || f.company !== "all";
  const set = (patch: Partial<NewsFilters>) => setF((cur) => ({ ...cur, ...patch }));
  const orgLabel = (o: string) => {
    const any = items.find((n) => orgOf(n.source_id) === o);
    return any ? sourceLabel(any.source_id, locale) : o;
  };

  if (items.length === 0) return <p className="text-ink-2">{d.news.empty}</p>;

  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start" aria-label={d.news.filter}>
        <label className="relative block">
          <span className="sr-only">{d.ui.searchNews}</span>
          <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
          <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder={d.ui.searchNews}
            data-testid="news-search"
            className="h-11 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm shadow-xs outline-none transition-colors placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
        </label>

        <div role="radiogroup" aria-label={d.news.filter} className="space-y-1.5">
          <span className="text-xs font-medium text-ink-2">{d.news.filter}</span>
          <div className="flex flex-wrap gap-1.5">
            {["all", ...orgs].map((o) => {
              const on = f.org === o;
              const n = o === "all" ? items.length : items.filter((x) => orgOf(x.source_id) === o).length;
              return (
                <button key={o} type="button" role="radio" aria-checked={on} onClick={() => set({ org: o })}
                  className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors cursor-pointer",
                    on ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink hover:border-accent")}>
                  {o === "all" ? d.news.all : orgLabel(o)}
                  <span className={cn("tabular text-xs", on ? "opacity-80" : "text-ink-2")}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Select id="news-year" label={d.ui.exercise} value={f.year} onChange={(e) => set({ year: e.target.value })} className="w-full">
          <option value="all">{d.ui.allYears}</option>
          {years.map((y) => <option key={y} value={String(y)}>{y}</option>)}
        </Select>
        <Select id="news-company" label={d.company} value={f.company} onChange={(e) => set({ company: e.target.value })} className="w-full">
          <option value="all">{d.ui.allCompanies}</option>
          {withNews.map((c) => <option key={c.id} value={String(c.id)}>{c.nom}</option>)}
        </Select>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setF(NO_FILTER)} disabled={!active} data-testid="news-reset"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-sm transition-colors hover:border-accent disabled:opacity-40 cursor-pointer disabled:cursor-default">
            <RotateCcw size={14} aria-hidden />{d.ui.reset}
          </button>
          <button type="button" title={d.ui.copyLink}
            onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* presse-papiers refusé */ } }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-sm transition-colors hover:border-accent cursor-pointer">
            {copied ? <Check size={14} aria-hidden /> : <Link2 size={14} aria-hidden />}{copied ? d.ui.copied : d.ui.shareLink}
          </button>
        </div>
      </aside>

      <div id="news-top" className="min-w-0 scroll-mt-20">
        <p className="mb-3 text-sm text-ink-2" aria-live="polite" data-testid="news-count">{t(d.news.count, { n: shown.length })}</p>
        {shown.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-2" data-testid="news-empty">{d.ui.noMatch}</p>
        ) : (
          <div data-testid="news-list" key={filtersToQuery(f)} className="fade-in space-y-6">
            {groups.map(([year, list]) => (
              <section key={year} aria-label={year ? `${d.ui.exercise} ${year}` : d.na}>
                <h2 className="mb-2 flex items-center gap-3 font-display text-sm font-medium text-ink-2">
                  <span className="tabular">{year || "—"}</span><span className="h-px flex-1 bg-line" aria-hidden />
                </h2>
                <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                  {list.map((n) => {
                    const c = n.company_id ? byId.get(n.company_id) : undefined;
                    const org = orgOf(n.source_id);
                    return (
                      <li key={n.url} className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-surface-2">
                        {c ? <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="sm" />
                          : ORG_LOGOS[orgOf(n.source_id)] ? <CompanyLogo nom={ORG_LOGOS[orgOf(n.source_id)]!.nom} cle={orgOf(n.source_id)} logo={ORG_LOGOS[orgOf(n.source_id)]!.logo} size="sm" />
                          : <span className="grid h-8 w-12 shrink-0 place-items-center rounded-md bg-surface-2 text-ink-2"><FileText size={15} aria-hidden /></span>}
                        <div className="min-w-0 flex-1">
                          <a href={n.url} target="_blank" rel="noopener" lang={n.langue}
                            className="inline-flex items-start gap-1 font-medium hover:text-accent">
                            <span>{n.titre}</span>
                            <ArrowUpRight size={14} className="mt-1 shrink-0 opacity-40 transition-opacity group-hover:opacity-100" aria-hidden />
                          </a>
                          <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-2">
                            <span className={cn("rounded-full px-2 py-0.5 font-medium", ORG_TONE[org])}>{sourceLabel(n.source_id, locale)}</span>
                            <span>{n.date ? fmtDate(n.date, locale) : `${d.news.detected} ${fmtDate(n.date_collecte, locale)}`}</span>
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
            <Pager locale={locale} page={num} pages={Math.ceil(shown.length / PAGE)} onPage={setNum} anchor="news-top" />
          </div>
        )}
      </div>
    </div>
  );
}
