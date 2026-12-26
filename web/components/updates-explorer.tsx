"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, Bell, BellRing, History, ListChecks, Star } from "lucide-react";
import { AlertsGuide } from "./alerts-guide";
import { CompanyLogo } from "./company-logo";
import { Thresholds } from "./thresholds";
import { DataTable, type Column } from "./data-table";
import { Select } from "./ui/select";
import { ViewPanel, ViewTabs } from "./view-tabs";
import { eventDay, eventLang, eventTitle, isNewSince, readFollowed, writeFollowed } from "@/lib/changes";
import { takeVisit } from "@/lib/visit";
import { colon, pctSign, fmtDate, fmtDateTime, fmtNumber, fmtPeriod, pctChange, toNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import type { Changes } from "@/lib/types";
import { oneOf, useUrlState } from "@/lib/url-state";
import { Pager } from "./ui/pager";
import { cn } from "@/lib/utils";
import { trLabel } from "@/lib/data-labels";

export interface UpdatesCompany { id: number; nom: string; cle: string; logo: string | null }

const TABS = ["journal", "revisions", "suivi"] as const;
type Tab = (typeof TABS)[number];
const ICONS = { journal: History, revisions: ListChecks, suivi: Star };
const PAGE = 8;

export function UpdatesExplorer({ locale, data, companies }: { locale: Locale; data: Changes; companies: UpdatesCompany[] }) {
  const d = getDict(locale);
  const t = getPlusDict(locale).updates;
  const a = getPlusDict(locale).alerts;
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const [tab, setTab] = useUrlState<Tab>("vue", "journal", oneOf(TABS));
  const [type, setType] = useUrlState("type", "all", (r) => (r in t.type ? r : undefined));
  const [followed, setFollowed] = useState<number[]>([]);
  const [onlyMine, setOnlyMine] = useState(false);
  const [lastVisit, setLastVisit] = useState<string | null | undefined>(undefined);
  const [num, setNum] = useState(0);

  useEffect(() => {
    setFollowed(readFollowed());
    setLastVisit(takeVisit()?.at ?? null);
  }, []);

  const toggle = (id: number) => setFollowed((cur) => {
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    writeFollowed(next);
    return next;
  });

  const name = (id: number | null) => (id != null ? byId.get(id)?.nom : undefined);
  const events = data.evenements.filter((e) => (type === "all" || e.type === type)
    && (!onlyMine || (e.company_id != null && followed.includes(e.company_id))));
  // les sociétés suivies d'abord parmi les nouveautés du jour, l'ordre chronologique est conservé sinon
  const newCount = lastVisit ? data.evenements.filter((e) => isNewSince(e, lastVisit)).length : 0;
  const types = [...new Set(data.evenements.map((e) => e.type))];
  const withEvents = companies.filter((c) => data.evenements.some((e) => e.company_id === c.id))
    .sort((a, b) => a.nom.localeCompare(b.nom, "fr"));

  const banner = lastVisit === undefined ? null : !lastVisit ? t.firstVisit
    : newCount ? fill(t.sinceLast, { n: newCount, d: fmtDateTime(lastVisit, locale) ?? "" })
    : fill(t.sinceLastNone, { d: fmtDateTime(lastVisit, locale) ?? "" });

  const fmtVal = (v: string, unit: string) => {
    const n = toNumber(v);
    if (n === null) return d.na;
    return unit === "kTND" ? `${fmtNumber(n / 1000, locale, 2)} ${getDict(locale).unitMDT}` : fmtNumber(n, locale, 0) ?? d.na;
  };
  const revCols: Column[] = [
    { label: t.revCols.societe }, { label: t.revCols.indicateur }, { label: t.revCols.periode },
    { label: t.revCols.avant, numeric: true }, { label: t.revCols.apres, numeric: true }, { label: t.revCols.ecart, numeric: true },
    { label: t.revCols.date }, { label: t.revCols.doc },
  ];
  const revisions = data.revisions.filter((r) => !onlyMine || followed.includes(r.company_id));
  const revRows = revisions.map((r) => {
    const a = toNumber(r.ancienne_valeur), b = toNumber(r.nouvelle_valeur);
    const pct = pctChange(b, a);
    return [
      { text: name(r.company_id) ?? String(r.company_id), raw: name(r.company_id) ?? "" },
      { text: trLabel({ fr: r.libelle_fr, ar: r.libelle_ar }, locale).replace(/ – (Total|المجموع)$/, ""), raw: r.libelle_fr },
      { text: fmtPeriod(r.periode, locale), raw: r.periode },
      { text: fmtVal(r.ancienne_valeur, r.unite), raw: a },
      { text: fmtVal(r.nouvelle_valeur, r.unite), raw: b },
      { text: pct === null ? d.na : `${pct > 0 ? "+" : ""}${fmtNumber(pct, locale, 1)}${pctSign(locale)}`, raw: pct },
      { text: fmtDate(r.date, locale) ?? d.na, raw: r.date ?? "" },
      r.document ? { text: t.newer, href: r.document, raw: r.document } : { text: d.na, raw: "" },
    ];
  });

  return (
    <div>
      {banner && (
        <p className={cn("mb-5 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm",
          newCount ? "border-accent bg-accent/8 text-ink" : "border-line bg-surface text-ink-2")} data-testid="updates-banner" role="status">
          {newCount ? <BellRing size={16} className="shrink-0 text-accent" aria-hidden /> : <Bell size={16} className="shrink-0" aria-hidden />}
          {banner}
        </p>
      )}
      {tab !== "suivi" && (
        <a href="?vue=suivi#alertes" onClick={(e) => { e.preventDefault(); setTab("suivi"); setTimeout(() => document.getElementById("alertes")?.scrollIntoView({ behavior: "smooth" }), 50); }}
          className="mb-5 flex items-center gap-3 rounded-2xl border border-accent bg-accent/8 px-4 py-3 text-sm text-ink hover:bg-accent/12" data-testid="alerts-cta">
          <BellRing size={18} className="shrink-0 text-accent" aria-hidden />
          <span><span className="font-medium">{a.cta}</span> <span className="text-ink-2">— {a.ctaHint}</span></span>
        </a>
      )}
      <ViewTabs id="maj" bleed="-mx-4 px-4" label={t.tabsLabel} value={tab} locale={locale} onChange={setTab}
        options={TABS.map((v) => ({ value: v, label: t.tabs[v], icon: ICONS[v] }))} />

      {tab === "journal" && (
        <ViewPanel id="maj" value="journal">
          <div id="maj-top" className="mb-4 flex scroll-mt-20 flex-wrap items-end gap-3">
            <Select id="maj-type" label={t.filterType} value={type} onChange={(e) => { setType(e.target.value); setNum(0); }} className="w-60">
              <option value="all">{t.all}</option>
              {types.map((k) => <option key={k} value={k}>{t.type[k]}</option>)}
            </Select>
            <label className="inline-flex h-10 items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyMine} onChange={(e) => { setOnlyMine(e.target.checked); setNum(0); }} className="size-4 accent-[var(--accent)]" data-testid="maj-mine" />
              {t.followedOnly} ({followed.length})
            </label>
            <p className="ms-auto text-sm text-ink-2" aria-live="polite" data-testid="maj-count">{fill(t.count, { n: events.length })}</p>
          </div>
          {events.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line p-8 text-center text-sm text-ink-2">{onlyMine ? t.noFollowed : d.na}</p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface" data-testid="maj-list">
              {events.slice(num * PAGE, (num + 1) * PAGE).map((e) => {
                const c = e.company_id != null ? byId.get(e.company_id) : undefined;
                const fresh = isNewSince(e, lastVisit ?? null);
                const mine = c ? followed.includes(c.id) : false;
                return (
                  <li key={`${e.type}-${e.url}`} className={cn("flex items-start gap-3 px-4 py-3", fresh && "bg-accent/5")} data-testid="maj-item">
                    {c ? <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="sm" />
                      : <span className="inline-grid h-8 w-12 shrink-0 place-items-center rounded-md bg-surface-2 text-[10px] font-semibold text-ink-2">{e.source_id.split("_")[0]!.toUpperCase()}</span>}
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                        <span className="tabular">{fmtDate(eventDay(e), locale)}</span>
                        <span>· {t.type[e.type]}</span>
                        {fresh && <span className="rounded-full bg-accent px-2 py-0.5 font-medium text-accent-ink">{t.newBadge}</span>}
                        {mine && <Star size={12} className="fill-current text-[var(--series-3)]" aria-label={t.following} />}
                      </p>
                      <a href={e.url} target="_blank" rel="noopener" className="group mt-0.5 inline-flex items-start gap-1 font-medium leading-snug text-ink hover:text-accent hover:underline">
                        <span lang={eventLang(e)}>{eventTitle(e, c?.nom, locale)}</span>
                        <span className="sr-only"> — {t.open}</span>
                        <ArrowUpRight size={14} className="mt-0.5 shrink-0 opacity-60 group-hover:opacity-100" aria-hidden />
                      </a>
                      {e.lu !== undefined && (
                        <p className="mt-0.5 text-xs text-ink-2">{e.lu ? `✓ ${t.read}` : `– ${t.notRead}`}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <Pager locale={locale} page={num} pages={Math.ceil(events.length / PAGE)} onPage={setNum} anchor="maj-top" />
        </ViewPanel>
      )}

      {tab === "revisions" && (
        <ViewPanel id="maj" value="revisions" hint={t.revIntro}>
          <DataTable columns={revCols} rows={revRows} filename="chiffres-corriges" caption={t.tabs.revisions} exportLabel={d.exportLabel} maxHeight={640} />
        </ViewPanel>
      )}

      {tab === "suivi" && (
        <ViewPanel id="maj" value="suivi">
          <Thresholds locale={locale} />
          <p className="mb-3 max-w-[80ch] text-sm text-ink-2">{t.followHint}</p>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" data-testid="follow-list">
            {withEvents.map((c) => {
              const on = followed.includes(c.id);
              return (
                <li key={c.id}>
                  <button type="button" aria-pressed={on} onClick={() => toggle(c.id)} data-testid="follow-toggle"
                    className={cn("flex w-full items-center gap-3 rounded-xl border px-3 py-2 text-start text-sm transition-colors cursor-pointer",
                      on ? "border-accent bg-accent/8" : "border-line bg-surface hover:border-accent")}>
                    <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="xs" />
                    <span className="min-w-0 flex-1 truncate">{c.nom}</span>
                    <span className={cn("inline-flex items-center gap-1 text-xs", on ? "font-medium text-accent" : "text-ink-2")}>
                      <Star size={13} className={on ? "fill-current" : ""} aria-hidden />{on ? t.following : t.follow}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <AlertsGuide locale={locale} companies={withEvents.map((c) => ({ id: c.id, nom: c.nom }))} followed={followed} />
        </ViewPanel>
      )}
    </div>
  );
}
