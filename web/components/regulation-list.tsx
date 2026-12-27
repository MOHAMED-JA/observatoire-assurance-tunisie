"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, FileText, RotateCcw, Search } from "lucide-react";
import { sourceLabel } from "./source-note";
import { getRegChanges } from "@/lib/reg-changes";
import { Badge } from "./ui/badge";
import { Select } from "./ui/select";
import { fmtDate, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { PATHS } from "@/lib/nav";
import { REG_NO_FILTER, docTitle, docTitleLang, refLine, docVersionYear, docYear, filterDocs, filtersFromQuery, filtersToQuery, type RegFilters } from "@/lib/reglementation";
import type { RegDocument, Reglementation } from "@/lib/types";
import { PageTab, PageTabs } from "./page-tabs";
import { Pager } from "./ui/pager";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { cn } from "@/lib/utils";
import { trLabel } from "@/lib/data-labels";

/** Documents par page. */
const PAGE = 10;

function LangChips({ doc, locale }: { doc: RegDocument; locale: Locale }) {
  const r = getDict(locale).regulation;
  return (
    <span className="flex flex-wrap gap-1">
      {(["fr", "ar"] as const).map((l) => {
        const v = doc.versions[l];
        if (!v) return null;
        return (
          <Badge key={l} variant={v.lisible ? "outline" : "neutral"} title={v.lisible ? r.textAvailable : r.pdfOnly}>
            {l === "fr" ? "FR" : <span lang="ar">ع</span>} · {v.lisible ? r.textAvailable : r.pdfOnly}
          </Badge>
        );
      })}
    </span>
  );
}

export function RegulationList({ locale, data }: { locale: Locale; data: Reglementation }) {
  const d = getDict(locale);
  const r = d.regulation;
  const [f, setF] = useState<RegFilters>(REG_NO_FILTER);

  useEffect(() => { setF(filtersFromQuery(window.location.search)); }, []);
  useEffect(() => {
    // la partie ouverte (?onglet=…) est tenue par les onglets de la page
    const p = new URLSearchParams(filtersToQuery(f)), tab = new URLSearchParams(window.location.search).get("onglet");
    if (tab) p.set("onglet", tab);
    const q = p.toString(), url = `${window.location.pathname}${q ? `?${q}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url + window.location.hash);
  }, [f]);
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [f]);
  const sp = getSpacesDict(locale).tabs;

  const docs = data.documents;
  const codes = useMemo(() => docs.filter((x) => x.type === "code"), [docs]);
  const others = useMemo(() => docs.filter((x) => x.type !== "code"), [docs]);
  const shown = useMemo(() => filterDocs(others, f), [others, f]);
  const themes = useMemo(() => Object.keys(data.themes).filter((k) => others.some((x) => x.theme === k)), [data.themes, others]);
  const types = useMemo(() => [...new Set(others.map((x) => x.type))].sort((a, b) => (r.types[a] ?? a).localeCompare(r.types[b] ?? b, locale)), [others, r.types, locale]);
  const sources = useMemo(() => [...new Set(others.flatMap((x) => Object.values(x.versions).map((v) => v!.source_id)))].sort(), [others]);
  const set = (patch: Partial<RegFilters>) => setF((cur) => ({ ...cur, ...patch }));
  const active = JSON.stringify(f) !== JSON.stringify(REG_NO_FILTER);
  const href = (doc: RegDocument) => `/${locale}/${PATHS.regulation}${doc.slug}/`;
  const themeLabel = (k: string) => (data.themes[k] ? trLabel(data.themes[k], locale) : k);
  const second = (doc: RegDocument) => { const l = docTitleLang(doc, locale) === "fr" ? "ar" : "fr"; return doc.titres[l] ? { l, x: doc.titres[l] } : null; };

  return (
    <PageTabs locale={locale} tabs={[{ id: "textes", label: `${sp.textes} (${others.length})` }, { id: "codes", label: `${sp.codes} (${codes.length})` }]}>
      <PageTab id="textes">
      <section aria-labelledby="reg-texts" className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <h2 id="reg-texts" className="sr-only">{r.title}</h2>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label={r.searchLabel}>
          <label className="relative block">
            <span className="sr-only">{r.searchLabel}</span>
            <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
            <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder={r.search} data-testid="reg-search"
              className="h-11 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm shadow-xs outline-none transition-colors placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
          </label>
          <Select id="reg-theme" label={r.theme} value={f.theme} onChange={(e) => set({ theme: e.target.value })} data-testid="reg-theme">
            <option value="all">{r.allThemes}</option>
            {themes.map((k) => <option key={k} value={k}>{themeLabel(k)}</option>)}
          </Select>
          <Select id="reg-type" label={r.type} value={f.type} onChange={(e) => set({ type: e.target.value })} data-testid="reg-type">
            <option value="all">{r.allTypes}</option>
            {types.map((k) => <option key={k} value={k}>{r.types[k] ?? k}</option>)}
          </Select>
          <Select id="reg-source" label={r.source} value={f.source} onChange={(e) => set({ source: e.target.value })}>
            <option value="all">{r.allSources}</option>
            {sources.map((k) => <option key={k} value={k}>{sourceLabel(k, locale)}</option>)}
          </Select>
          <div role="radiogroup" aria-label={r.language} className="space-y-1.5">
            <span className="text-xs font-medium text-ink-2">{r.language}</span>
            <div className="flex flex-wrap gap-1.5">
              {(["all", "fr", "ar"] as const).map((l) => (
                <button key={l} type="button" role="radio" aria-checked={f.lang === l} onClick={() => set({ lang: l })}
                  className={cn("inline-flex h-8 items-center rounded-full border px-3 text-sm transition-colors cursor-pointer",
                    f.lang === l ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink hover:border-accent")}>
                  {l === "all" ? r.allLanguages : r[l]}
                </button>
              ))}
            </div>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={f.text} onChange={(e) => set({ text: e.target.checked })} className="size-4 accent-[var(--accent)]" />
            {r.withText}
          </label>
          {active && (
            <button type="button" onClick={() => setF(REG_NO_FILTER)} className="inline-flex items-center gap-1.5 text-sm text-accent hover:underline cursor-pointer">
              <RotateCcw size={14} aria-hidden />{r.reset}
            </button>
          )}
          {data.nb_doublons > 0 && <p className="text-xs leading-relaxed text-ink-2">{t(r.duplicatesNote, { n: data.nb_doublons })}</p>}
        </aside>

        <div id="reg-top" className="min-w-0 scroll-mt-36">
          <p className="mb-3 text-sm text-ink-2" aria-live="polite" data-testid="reg-count">
            {shown.length === 1 ? r.count1 : t(r.count, { n: shown.length })}
          </p>
          {shown.length === 0 ? <p className="text-ink-2">{r.empty}</p> : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface" data-testid="reg-list">
              {shown.map((doc, i) => {
                const y = docVersionYear(doc) ?? docYear(doc);
                const srcs = [...new Set(Object.values(doc.versions).map((v) => v!.source_id))];
                return (
                  <li key={doc.slug} hidden={Math.floor(i / PAGE) !== page}>
                    <Link href={href(doc)} className="group flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2">
                      <FileText size={18} className="mt-0.5 shrink-0 text-ink-2" aria-hidden />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium text-accent">{refLine(doc, locale)}</span>
                        <span className="mt-0.5 block font-medium leading-snug text-pretty" lang={docTitleLang(doc, locale)}>{docTitle(doc, locale)}</span>
                        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
                          <LangChips doc={doc} locale={locale} />
                          {doc.modifie_depuis && (
                            <Badge className="border-warning/60 bg-warning/20 text-ink" data-testid="reg-changed">{getRegChanges(locale).badge[doc.modifie_depuis.statut]}</Badge>
                          )}
                          <span>{themeLabel(doc.theme)}</span>
                          <span>· {srcs.map((s) => sourceLabel(s, locale)).join(", ")}</span>
                          {y && <span>· {t(r.versionOf, { y })}</span>}
                        </span>
                      </span>
                      <ChevronRight size={16} className="mt-1 shrink-0 text-ink-2 transition-transform group-hover:translate-x-0.5 rtl:rotate-180" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          <Pager locale={locale} page={page} pages={Math.ceil(shown.length / PAGE)} onPage={setPage} anchor="reg-top" />
        </div>
      </section>
      </PageTab>
      <PageTab id="codes">
      <section aria-labelledby="reg-codes">
        <h2 id="reg-codes" className="text-lg font-semibold tracking-tight">{r.codes}</h2>
        <p className="mt-1 text-sm text-ink-2">{r.codesSub}</p>
        <ul className="mt-4 grid gap-4 md:grid-cols-2" data-testid="reg-codes">
          {codes.map((doc) => {
            const y = docVersionYear(doc);
            const n = Math.max(doc.versions.fr?.nb_articles ?? 0, doc.versions.ar?.nb_articles ?? 0);
            return (
              <li key={doc.slug}>
                <Link href={href(doc)} className="group flex h-full flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-panel transition-colors hover:border-accent focus-visible:border-accent">
                  <span className="flex items-start gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-accent"><BookOpen size={20} aria-hidden /></span>
                    <span className="min-w-0">
                      <span className="block font-semibold leading-snug" lang={docTitleLang(doc, locale)}>{docTitle(doc, locale)}</span>
                      {second(doc) && (
                        <span className="mt-0.5 block text-sm text-ink-2" dir={second(doc)!.l === "ar" ? "rtl" : "ltr"} lang={second(doc)!.l}>{second(doc)!.x}</span>
                      )}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                    <LangChips doc={doc} locale={locale} />
                    {n > 0 && <span>{t(r.articles, { n })}</span>}
                    {y && <span>· {t(r.versionOf, { y })}</span>}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        {data.codes_manquants.length > 0 && (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-surface-2 p-4 text-sm text-ink-2" data-testid="reg-missing">
            <p className="font-medium text-ink">{r.missingTitle}</p>
            <ul className="mt-1 list-disc ps-5 text-ink">
              {data.codes_manquants.map((c) => <li key={c.code} lang={locale === "ar" ? "ar" : "fr"}>{locale === "ar" ? c.ar : c.fr}</li>)}
            </ul>
            <p className="mt-1 leading-relaxed">{r.missingText}</p>
          </div>
        )}
      </section>
      </PageTab>
    </PageTabs>
  );
}
