"use client";

import { BarChart3, ChevronDown, CircleCheck, CircleX, ExternalLink, Gauge, GitFork, LayoutGrid, ListOrdered, Scale,
  ScatterChart, Shield, ShieldCheck, Split, TrendingUp, Users } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Coherence, DupontTree, GapAnalysis, PilotageBoard, SectorCompare, type Cession } from "./analysis-company";
import { ScatterView, SectorDashboard, TechFinView } from "./analysis-market";
import { ResultsSplit } from "./analysis-results";
import { CompanyLogo } from "./company-logo";
import { RatioCard } from "./ratio-card";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { PageTab, usePageTab } from "./page-tabs";
import { ViewPanel, ViewTabs } from "./view-tabs";
import { intIn, oneOf, useUrlState } from "@/lib/url-state";
import { Select } from "./ui/select";
import { TBody, TD, TH, THead, TR, Table } from "./ui/table";
import { GROUPS, fmtMDT, fmtRatio, meetsTarget, pageUrl } from "@/lib/analysis";
import { defaultYear } from "@/lib/analysis-tools";
import { getToolsDict } from "@/lib/i18n-analysis";
import { fmtDate, toNumber, type SiteLocale, colon, fmtTarget } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { GROUP_PLAIN, POSTE_PLAIN, tr } from "@/lib/ratio-guide";
import type { Analysis, AnalysisRatio } from "@/lib/types";
import { cn } from "@/lib/utils";
import { posteDefinition, posteLabel, ratioLabel } from "@/lib/data-labels";

export interface AnalysisCompany { id: number; nom: string; cle: string; logo: string | null }

const na = (v: string | null, locale: SiteLocale) => v ?? getDict(locale).na;

const COMPANY_VIEWS = ["ratios", "pilotage", "dupont", "secteur", "ecarts", "controles"] as const;
const MARKET_VIEWS = ["classement", "tableau", "croissance", "solvabilite", "technique", "resultats"] as const;
type CompanyView = (typeof COMPANY_VIEWS)[number];
type MarketView = (typeof MARKET_VIEWS)[number];
const COMPANY_ICONS = { ratios: LayoutGrid, pilotage: Gauge, dupont: GitFork, secteur: Users, ecarts: Scale, controles: ShieldCheck };
const MARKET_ICONS = { classement: ListOrdered, tableau: BarChart3, croissance: TrendingUp, solvabilite: Shield, technique: ScatterChart, resultats: Split };

export function AnalysisExplorer({ locale, data, companies, cession }: {
  locale: SiteLocale; data: Analysis; companies: AnalysisCompany[]; cession: Cession;
}) {
  const d = getDict(locale);
  const a = d.analysis;
  const tt = getToolsDict(locale);
  const companyRef = useRef<HTMLElement>(null);
  const [view, setView] = useUrlState<CompanyView>("vue", "ratios", oneOf(COMPANY_VIEWS));
  const [mView, setMView] = useUrlState<MarketView>("marche", "classement", oneOf(MARKET_VIEWS));
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const withData = data.societes.filter((s) => s.exercices.length && byId.has(s.company_id))
    .sort((x, y) => byId.get(x.company_id)!.nom.localeCompare(byId.get(y.company_id)!.nom, "fr"));
  const defaultId = withData.find((s) => byId.get(s.company_id)?.cle === "STAR")?.company_id ?? withData[0]?.company_id;
  const [cid, setCid] = useUrlState<number | undefined>("societe", defaultId, intIn(withData.map((x) => x.company_id)), (v) => (v === undefined ? "" : String(v)));
  const societe = withData.find((s) => s.company_id === cid);
  const years = societe ? societe.exercices.map((e) => e.annee).sort((x, y) => y - x) : [];
  const [year, setYear] = useUrlState<number | undefined>("exercice", years[0], (r) => (/^\d{4}$/.test(r) ? Number(r) : undefined), (v) => (v === undefined ? "" : String(v)));
  const ex = societe?.exercices.find((e) => e.annee === year) ?? societe?.exercices.at(-1);
  const prev = ex ? societe?.exercices.find((e) => e.annee === ex.annee - 1) : undefined;
  const marketYear = data.marche.find((m) => m.annee === ex?.annee);

  const marketYears = data.marche.map((m) => m.annee).sort((x, y) => y - x);
  const [group, setGroup] = useUrlState<(typeof GROUPS)[number]>("groupe", "roe", oneOf(GROUPS));
  const [ratioCode, setRatioCode] = useUrlState("ratio", "roe", (r) => (data.ratios.some((x) => x.code === r) ? r : undefined));
  const [rankYear, setRankYear] = useUrlState<number | undefined>("classement-annee",
    defaultYear(data.marche.map((m) => ({ annee: m.annee, n: data.societes.filter((s) => s.exercices.some((e) => e.annee === m.annee)).length }))) ?? marketYears[0], intIn(marketYears), (v) => (v === undefined ? "" : String(v)));
  const marketCompanies = useMemo(() => new Map(companies.map((c) => [c.id, { id: c.id, nom: c.nom, cle: c.cle }])), [companies]);
  const openTab = usePageTab();
  const openCompany = (id: number, y = rankYear) => {
    openTab?.("societe", false);
    setCid(id);
    const ys = withData.find((s) => s.company_id === id)?.exercices.map((x) => x.annee) ?? [];
    setYear(y !== undefined && ys.includes(y) ? y : Math.max(...ys));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // la partie « Une compagnie » doit être affichée avant d'y descendre
    window.requestAnimationFrame(() => companyRef.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }));
  };
  const ratio = data.ratios.find((r) => r.code === ratioCode) ?? data.ratios[0]!;
  const ranking = withData
    .map((s) => ({ s, v: toNumber(s.exercices.find((e) => e.annee === rankYear)?.ratios[ratio.code]) }))
    .filter((x): x is { s: typeof x.s; v: number } => x.v !== null)
    .sort((x, y) => y.v - x.v);
  const maxAbs = Math.max(...ranking.map((x) => Math.abs(x.v)), 1e-9);
  const label = (r: AnalysisRatio) => ratioLabel(r, locale);

  if (!withData.length) return <Card><p className="text-ink-2">{a.noData}</p></Card>;

  return (
    <>
      <PageTab id="societe" className="space-y-4">
      <details className="rounded-2xl border border-line bg-accent-soft px-5 py-3">
        <summary className="cursor-pointer font-semibold">{a.howTitle}</summary>
        <ol className="mt-3 grid gap-3 md:grid-cols-3">
          {a.how.map((step, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-ink">{i + 1}</span>
              <span className="text-ink">{step}</span>
            </li>
          ))}
        </ol>
      </details>
      <Card data-testid="analysis-company" ref={companyRef} className="scroll-mt-24">
        <CardHeader>
          <CardTitle>{a.byCompany}</CardTitle>
        </CardHeader>
        <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:flex sm:flex-wrap sm:gap-4">
          <Select id="an-company" label={a.company} value={cid}
            onChange={(e) => {
              const id = Number(e.target.value);
              setCid(id);
              const ys = withData.find((s) => s.company_id === id)?.exercices.map((x) => x.annee) ?? [];
              if (!ys.includes(year ?? -1)) setYear(Math.max(...ys));
            }}>
            {withData.map((s) => <option key={s.company_id} value={s.company_id}>{byId.get(s.company_id)!.nom}</option>)}
          </Select>
          <Select id="an-year" label={a.exercise} value={ex?.annee} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
          {societe && (
            <div className="col-span-2 flex flex-wrap items-center gap-3 pb-1">
              <CompanyLogo nom={byId.get(societe.company_id)!.nom} cle={byId.get(societe.company_id)!.cle}
                logo={byId.get(societe.company_id)!.logo} />
              {ex && (
                <a href={ex.url_document} target="_blank" rel="noopener" data-testid="analysis-pdf"
                  className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                  {t(a.document, { annee: ex.annee })}<ExternalLink size={13} aria-hidden />
                </a>
              )}
              {ex?.date_publication && <span className="text-xs text-ink-2">{d.published} {fmtDate(ex.date_publication, locale)}</span>}
            </div>
          )}
        </div>

        {ex && societe && (
          <div className="mt-6">
            <ViewTabs id="cv" label={tt.companyViews} value={view} locale={locale} onChange={setView}
              options={COMPANY_VIEWS.map((v) => ({ value: v, label: tt.views[v], icon: COMPANY_ICONS[v] }))} />
          </div>
        )}
        {ex && societe && view !== "ratios" && (
          <ViewPanel id="cv" value={view} hint={tt.viewHints[view]}>
            {view === "pilotage" && <PilotageBoard locale={locale} data={data} ex={ex} prev={prev} cid={societe.company_id} cession={cession} />}
            {view === "dupont" && <DupontTree locale={locale} data={data} ex={ex} prev={prev} cid={societe.company_id} cession={cession} />}
            {view === "secteur" && <SectorCompare locale={locale} data={data} ex={ex} prev={prev} cid={societe.company_id} cession={cession} />}
            {view === "controles" && <Coherence locale={locale} data={data} ex={ex} prev={prev} cid={societe.company_id} cession={cession} />}
            {view === "ecarts" && <GapAnalysis locale={locale} data={data} ex={ex} prev={prev} cid={societe.company_id} cession={cession} />}
          </ViewPanel>
        )}
        {ex && societe && view === "ratios" && (
          <ViewPanel id="cv" value="ratios" hint={tt.viewHints.ratios}>
            <div role="tablist" aria-label={a.families}
              className="-mx-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden"
              onKeyDown={(e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                const i = GROUPS.indexOf(group);
                const step = (e.key === "ArrowRight") === (locale !== "ar") ? 1 : -1;
                const next = GROUPS[(i + step + GROUPS.length) % GROUPS.length]!;
                setGroup(next);
                document.getElementById(`tab-${next}`)?.focus();
              }}>
              {GROUPS.map((g) => (
                <button key={g} id={`tab-${g}`} type="button" role="tab" aria-selected={group === g}
                  aria-controls={`panel-${g}`} tabIndex={group === g ? 0 : -1} onClick={() => setGroup(g)}
                  className={cn("shrink-0 snap-start rounded-full border px-3.5 py-2 text-sm transition-[color,background-color,border-color,transform,box-shadow] duration-200 active:scale-[0.96] motion-reduce:transition-none cursor-pointer",
                    group === g ? "border-accent bg-accent text-accent-ink font-semibold shadow-[0_2px_8px_-2px_color-mix(in_srgb,var(--accent)_60%,transparent)]" : "border-line bg-surface text-ink-2 hover:border-accent/50 hover:bg-accent-soft hover:text-ink")}>
                  {a.groups[g]}
                </button>
              ))}
            </div>
            <div id={`panel-${group}`} role="tabpanel" aria-labelledby={`tab-${group}`} className="mt-4">
              <p className="mb-4 text-sm text-ink-2">{tr(GROUP_PLAIN[group], locale)}</p>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {data.ratios.filter((r) => r.groupe === group).map((r) => (
                  <RatioCard key={r.code} r={r} ex={ex} sector={marketYear?.secteur[r.code]?.valeur}
                    postes={data.postes} company={byId.get(societe.company_id)!.nom} locale={locale} />
                ))}
              </div>
            </div>
            {Object.values(ex.ratios).some((v) => v === null) && <p className="mt-4 text-xs text-ink-2">{a.missing}</p>}
            <p className="mt-2 text-xs text-ink-2">{a.simplified}</p>
          </ViewPanel>
        )}

        {ex && (
          <details className="group mt-6 rounded-xl border border-line">
            <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-accent">
              {a.lexicon}
              <ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
            </summary>
            <div className="border-t border-line px-4 py-3">
              <p className="mb-3 text-xs text-ink-2">{a.lexiconNote}</p>
              <ul className="grid gap-2 sm:grid-cols-2" data-testid="analysis-postes">
                {Object.entries(data.postes).map(([k, p]) => {
                  const v = ex.postes[k];
                  const def = posteDefinition(k, p.definition, locale);
                  return (
                    <li key={k} className="flex items-start justify-between gap-3 rounded-lg bg-surface-2 px-3 py-2">
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{tr(POSTE_PLAIN[k], locale) || posteLabel(k, p, locale)}</span>
                        <span className="block text-xs text-ink-2">{posteLabel(k, p, locale)} · <span lang={def.lang}>{def.text}</span></span>
                      </span>
                      <span className="shrink-0 text-end">
                        <span className="block text-sm tabular whitespace-nowrap">
                          {v ? `${fmtMDT(v.valeur, locale)} ${d.unitMDT}` : d.na}
                        </span>
                        {v && k === "CA_1" && <span className="text-xs text-ink-2">{ex.annee - 1}</span>}
                        {v && k !== "CA_1" && (
                          <a href={pageUrl(ex.url_document, v.page)} target="_blank" rel="noopener"
                            className="inline-flex min-h-6 items-center text-xs text-accent hover:underline">
                            {d.page} {v.page ?? "?"}
                          </a>
                        )}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </details>
        )}
      </Card>
      </PageTab>

      <PageTab id="marche">
      <Card data-testid="analysis-market">
        <CardHeader>
          <CardTitle>{a.market}</CardTitle>
          <CardDescription>{a.marketNote}</CardDescription>
        </CardHeader>
        <ViewTabs id="mv" label={tt.marketViews} value={mView} locale={locale} onChange={setMView}
          options={MARKET_VIEWS.map((v) => ({ value: v, label: tt.mviews[v], icon: MARKET_ICONS[v] }))} />
        <div className="mt-4 flex flex-wrap items-end gap-4">
          <Select id="an-rank-year" label={a.exercise} value={rankYear} onChange={(e) => setRankYear(Number(e.target.value))}>
            {marketYears.map((y) => <option key={y} value={y}>{y} · {t(a.coverage, { n: data.societes.filter((s) => s.exercices.some((e) => e.annee === y)).length })}</option>)}
          </Select>
          {mView === "classement" && (
            <>
              <Select id="an-ratio" label={a.ratio} value={ratio.code} onChange={(e) => setRatioCode(e.target.value)}>
                {data.ratios.map((r) => <option key={r.code} value={r.code}>{label(r)}</option>)}
              </Select>
              {ratio.cible && <span className="pb-2 text-sm text-ink-2">{a.target}{colon(locale)} <span className="tabular">{fmtTarget(ratio.cible, locale)}</span></span>}
            </>
          )}
        </div>
        {rankYear !== undefined && mView !== "classement" && (
          <ViewPanel id="mv" value={mView} hint={tt.mviewHints[mView]}>
            {mView === "tableau" && <SectorDashboard locale={locale} data={data} year={rankYear} companies={marketCompanies} onOpen={(id) => openCompany(id)} />}
            {(mView === "croissance" || mView === "solvabilite") && (
              <ScatterView kind={mView} locale={locale} data={data} year={rankYear} companies={marketCompanies} onOpen={(id) => openCompany(id)} />
            )}
            {mView === "technique" && <TechFinView locale={locale} data={data} year={rankYear} companies={marketCompanies} onOpen={(id) => openCompany(id)} />}
            {mView === "resultats" && <ResultsSplit locale={locale} data={data} year={rankYear} companies={marketCompanies} onOpen={(id) => openCompany(id)} />}
          </ViewPanel>
        )}
        {mView === "classement" && (
        <ViewPanel id="mv" value="classement" hint={tt.mviewHints.classement}>
        <h3 className="text-sm font-semibold">{t(a.ranking, { annee: rankYear ?? "" })}</h3>
        <ol className="mt-3 space-y-1.5" data-testid="analysis-ranking">
          {ranking.map(({ s, v }, i) => {
            const c = byId.get(s.company_id)!;
            const ok = meetsTarget(ratio.cible, String(v));
            return (
              <li key={s.company_id} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[1.5rem_minmax(8rem,14rem)_1fr_6.5rem]">
                <span className="tabular text-ink-2">{i + 1}</span>
                <button type="button" className="min-h-6 break-words text-start font-medium leading-tight hover:text-accent cursor-pointer"
                  onClick={() => openCompany(s.company_id)}>{c.nom}</button>
                <span className="order-last col-span-3 col-start-1 h-2.5 rounded-full bg-surface-2 sm:order-none sm:col-span-1 sm:col-start-auto" aria-hidden>
                  <span className="block h-2.5 rounded-full bg-accent" style={{ width: `${Math.max(2, (Math.abs(v) / maxAbs) * 100)}%`, opacity: v < 0 ? 0.45 : 1 }} />
                </span>
                <span className="flex items-center justify-end gap-2 tabular whitespace-nowrap">
                  {fmtRatio(ratio.code, String(v), locale)}
                  {ok !== null && (ok
                    ? <CircleCheck size={14} className="text-good-ink" aria-label={a.reached} />
                    : <CircleX size={14} className="text-critical-ink" aria-label={a.missed} />)}
                </span>
              </li>
            );
          })}
        </ol>

        <h3 className="mt-8 text-sm font-semibold" data-testid="analysis-history-title">{t(a.historyTitle, { r: label(ratio) })}</h3>
        <p className="mt-1 mb-3 max-w-3xl text-sm text-ink-2">{a.historyNote}</p>
        <Table>
          <THead>
            <TR>
              <TH scope="col">{d.year}</TH>
              <TH scope="col" className="text-end">{a.sector}</TH>
              <TH scope="col" className="text-end">{a.listed}</TH>
            </TR>
          </THead>
          <TBody>
            {[...data.marche].sort((x, y) => y.annee - x.annee).map((m) => {
              const s = m.secteur[ratio.code];
              const c = m.cotees[ratio.code];
              return (
                <TR key={m.annee}>
                  <TD>{m.annee}</TD>
                  <TD className="text-end tabular whitespace-nowrap">
                    {na(fmtRatio(ratio.code, s?.valeur, locale), locale)}
                    <span className="block text-xs text-ink-2 sm:ms-2 sm:inline">{t(a.coverage, { n: s?.societes.length ?? 0 })}</span>
                  </TD>
                  <TD className="text-end tabular whitespace-nowrap">
                    {na(fmtRatio(ratio.code, c?.valeur, locale), locale)}
                    <span className="block text-xs text-ink-2 sm:ms-2 sm:inline">{t(a.coverage, { n: c?.societes.length ?? 0 })}</span>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
        </ViewPanel>
        )}
      </Card>
      </PageTab>
    </>
  );
}
