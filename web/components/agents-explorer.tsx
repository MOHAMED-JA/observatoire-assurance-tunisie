"use client";

import Link from "next/link";
import { ArrowLeft, ExternalLink, MapPin, X } from "lucide-react";
import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useUrlState } from "@/lib/url-state";
import { AgentsMap3D } from "./agents-map-3d";
import { CompanyLogo } from "./company-logo";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Select } from "./ui/select";
import { GRAND_TUNIS, classBreaks, classFill, classLabels, classOf, density, valuesFor } from "@/lib/agents";
import { governorateLabel } from "@/lib/data-labels";
import { colon, fmtNumber, pctSign, type SiteLocale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getLot4Dict } from "@/lib/i18n-lot4";
import geo from "@/lib/tunisia-map.json";
import type { Agents, AgentsCompany } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface AgentsCompanyRef { id: number; nom: string; cle: string; logo: string | null }

interface Projection { width: number; height: number; shapes: { code: string; d: string; x: number; y: number }[] }
type Tip = { code: string; left: number; top: number };

// Décalage (unités de la carte) des étiquettes de petits gouvernorats côtiers, pour qu'elles ne se chevauchent pas.
const LABEL_SHIFT: Record<string, [number, number]> = { "TN-52": [14, -4], "TN-53": [10, 6], "TN-51": [-6, 0] };

const num = (v: number, locale: SiteLocale) => fmtNumber(v, locale, 0) ?? String(v);

export type AgentsMeasure = "count" | "density";

export function AgentsExplorer({ locale, data, companies, years = [], onYear, measure = "count", onMeasure, population, toolbar }: {
  locale: SiteLocale; data: Required<Agents> & { annee: number }; companies: AgentsCompanyRef[];
  /** exercices disponibles (sélecteur affiché s'il y en a plusieurs) */
  years?: number[]; onYear?: (year: number) => void;
  /** couleurs de la carte et classement : nombre d'agents, ou agents pour 100 000 habitants */
  measure?: AgentsMeasure; onMeasure?: (m: AgentsMeasure) => void;
  population?: Record<string, number>;
  toolbar?: React.ReactNode;
}) {
  const d = getDict(locale);
  const a = d.agents;
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const govName = useMemo(() => new Map(data.gouvernorats.map((g) => [g.code, governorateLabel(g, locale)])),
    [data.gouvernorats, locale]);
  // société et gouvernorat gardés dans l'adresse (lien partagé)
  const [societe, setSociete] = useUrlState<string | null>("agents-societe", null,
    (r) => (data.societes.some((s) => s.nom_publie === r) ? r : undefined), (v) => v ?? "");
  const [gov, setGov] = useUrlState<string | null>("gouvernorat", null,
    (r) => (data.gouvernorats.some((g) => g.code === r) ? r : undefined), (v) => v ?? "");
  const [vue, setVue] = useUrlState<"2d" | "3d">("vue", "2d", (r) => (r === "3d" || r === "2d" ? r : undefined));
  const t3 = getLot4Dict(locale).map3d;
  const [tip, setTip] = useState<Tip | null>(null);
  const box = useRef<HTMLDivElement>(null);

  const values = useMemo(() => valuesFor(data.societes, societe), [data.societes, societe]);
  const total = Object.values(values).reduce((x, y) => x + y, 0);
  const dens = measure === "density" && population !== undefined;
  // valeur représentée (couleur, classement) : nombre, ou densité pour 100 000 habitants
  const metric = (code: string) => (dens ? density(values[code] ?? 0, population[code]) ?? 0 : values[code] ?? 0);
  const fmtMetric = (v: number) => (dens ? fmtNumber(v, locale, 1) ?? String(v) : num(v, locale));
  const breaks = classBreaks(data.gouvernorats.map((g) => metric(g.code)));
  const labels = classLabels(breaks, dens ? 0.1 : 1, fmtMetric);
  const ranked = data.gouvernorats.map((g) => ({ code: g.code, n: metric(g.code) })).sort((x, y) => y.n - x.n);
  const covered = ranked.filter((g) => g.n > 0).length;
  const gt = GRAND_TUNIS.reduce((s, c) => s + (values[c] ?? 0), 0);
  const top = ranked[0];
  const current = data.societes.find((s) => s.nom_publie === societe);
  const prev = data.historique.filter((h) => h.annee < data.annee).at(-1);

  const name = (s: AgentsCompany) => (s.company_id !== null ? byId.get(s.company_id)?.nom : undefined) ?? s.nom_publie;
  const agentsText = (n: number) => (n === 1 ? a.agent1 : t(a.agentsN, { n: num(n, locale) }));
  const share = (n: number) => t(a.shareOf, { p: fmtNumber(total ? (100 * n) / total : 0, locale, 1) ?? "0" });

  const showTip = (code: string, el: Element) => {
    const host = box.current?.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (host) setTip({ code, left: r.left + r.width / 2 - host.left, top: r.top - host.top });
  };
  const select = (code: string) => setGov((g) => (g === code ? null : code));

  const renderMap = (p: Projection, hide: string[], font: number) => (
    <>
      {p.shapes.map((s) => {
        const n = metric(s.code);
        const label = `${govName.get(s.code)}${colon(locale)} ${agentsText(values[s.code] ?? 0)}${dens ? ` (${t(a.perPop, { v: fmtMetric(n) })})` : ""}`;
        return (
          <path key={s.code} d={s.d} data-code={s.code} data-value={n} role="button" tabIndex={0} aria-label={label}
            aria-pressed={gov === s.code}
            fill={classFill(classOf(n, breaks), breaks.length)} stroke="var(--surface)" strokeWidth={0.7}
            strokeLinejoin="round"
            className="cursor-pointer outline-none transition-[fill,opacity] duration-300 hover:opacity-85 focus-visible:opacity-85"
            onClick={() => select(s.code)}
            onKeyDown={(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(s.code); } }}
            onMouseEnter={(e) => showTip(s.code, e.currentTarget)} onMouseLeave={() => setTip(null)}
            onFocus={(e) => showTip(s.code, e.currentTarget)} onBlur={() => setTip(null)} />
        );
      })}
      {p.shapes.filter((s) => s.code === gov || s.code === tip?.code).map((s) => (
        <path key={`o-${s.code}`} d={s.d} fill="none" stroke="var(--ink)" strokeWidth={s.code === gov ? 1.8 : 1.1}
          strokeLinejoin="round" pointerEvents="none" />
      ))}
      {p.shapes.filter((s) => !hide.includes(s.code)).map((s) => (
        <text key={`t-${s.code}`} x={s.x + (LABEL_SHIFT[s.code]?.[0] ?? 0)} y={s.y + (LABEL_SHIFT[s.code]?.[1] ?? 0)}
          textAnchor="middle" pointerEvents="none" aria-hidden data-label={s.code}
          style={{ fill: "var(--ink)", stroke: "var(--surface)", strokeWidth: font / 3.4, paintOrder: "stroke" }}>
          <tspan x={s.x + (LABEL_SHIFT[s.code]?.[0] ?? 0)} dy={-font * 0.15} fontSize={font * 0.72} className="font-medium">{govName.get(s.code)}</tspan>
          <tspan x={s.x + (LABEL_SHIFT[s.code]?.[0] ?? 0)} dy={font * 1.05} fontSize={font} className="tabular font-semibold">
            {num(values[s.code] ?? 0, locale)}
          </tspan>
        </text>
      ))}
    </>
  );

  const main = geo.pays as Projection;
  const inset = geo.grand_tunis as Projection;
  const insetScale = 0.9;
  const insetY = main.height - inset.height * insetScale - 26;

  const govCompanies = gov
    ? data.societes.map((s) => ({ s, n: s.valeurs[gov] ?? 0 })).filter((x) => x.n > 0 && (societe === null || x.s.nom_publie === societe))
      .sort((x, y) => y.n - x.n)
    : [];
  const maxRank = Math.max(ranked[0]?.n ?? 1, 1);
  const maxGov = Math.max(govCompanies[0]?.n ?? 1, 1);
  const tableGovs = [...data.gouvernorats].sort((x, y) => y.total - x.total);

  return (
    <div className="space-y-6">
      <div className={cn("grid gap-3 sm:items-end", years.length > 1 ? "sm:grid-cols-[minmax(0,1fr)_10rem_auto]" : "sm:grid-cols-[minmax(0,1fr)_auto]")}>
        <Select id="agents-company" label={a.company} value={societe ?? ""} data-testid="agents-company"
          onChange={(e) => { setSociete(e.target.value || null); setGov(null); }}>
          <option value="">{a.all} ({num(data.total, locale)})</option>
          {data.societes.map((s) => <option key={s.nom_publie} value={s.nom_publie}>{name(s)} ({num(s.total, locale)})</option>)}
        </Select>
        {years.length > 1 && onYear && (
          <Select id="agents-year" label={a.year} value={String(data.annee)} data-testid="agents-year"
            onChange={(e) => onYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        )}
        <p className="text-sm text-ink-2 sm:pb-2.5">{t(a.reportYear, { year: String(data.annee) })}</p>
      </div>

      {(
        <div className="flex flex-wrap items-center gap-3">
          <div role="radiogroup" aria-label={t3.view} className="inline-flex rounded-xl border border-line bg-surface p-1" data-testid="agents-view">
            {(["2d", "3d"] as const).map((m) => (
              <button key={m} type="button" role="radio" aria-checked={vue === m} onClick={() => { setTip(null); setVue(m); }} data-testid={`agents-view-${m}`}
                className={cn("h-8 rounded-lg px-3 text-sm transition-colors cursor-pointer", vue === m ? "bg-accent text-accent-ink font-medium" : "text-ink-2 hover:text-ink")}>
                {m === "2d" ? t3.flat : t3.relief}
              </button>
            ))}
          </div>
          {population && onMeasure && (
            <div role="radiogroup" aria-label={a.measure} className="inline-flex rounded-xl border border-line bg-surface p-1" data-testid="agents-measure">
              {(["count", "density"] as const).map((m) => (
                <button key={m} type="button" role="radio" aria-checked={measure === m} onClick={() => onMeasure(m)}
                  className={cn("h-8 rounded-lg px-3 text-sm transition-colors cursor-pointer", measure === m ? "bg-accent text-accent-ink font-medium" : "text-ink-2 hover:text-ink")}>
                  {m === "count" ? a.measureCount : a.measureDensity}
                </button>
              ))}
            </div>
          )}
          {toolbar}
        </div>
      )}

      {current && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-panel">
          {current.company_id !== null && byId.get(current.company_id) && (
            <CompanyLogo nom={name(current)} cle={byId.get(current.company_id)!.cle} logo={byId.get(current.company_id)!.logo} size="sm" />
          )}
          <div className="min-w-0 flex-1">
            {current.company_id !== null ? (
              <Link href={`/${locale}/compagnies/${current.company_id}/`} className="font-medium text-accent underline underline-offset-2">{name(current)}</Link>
            ) : <span className="font-medium">{name(current)}</span>}
            {name(current).toUpperCase() !== current.nom_publie.toUpperCase() && (
              <span className="ms-2 text-xs text-ink-2">{t(a.publishedAs, { name: current.nom_publie })}</span>
            )}
          </div>
          <button type="button" onClick={() => { setSociete(null); setGov(null); }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm text-ink-2 hover:border-accent hover:text-ink cursor-pointer">
            <X size={14} aria-hidden />{a.reset}
          </button>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4" data-testid="agents-kpis">
        {[
          { k: a.kpiAgents, v: num(total, locale), h: !societe && prev ? `${total - prev.total >= 0 ? "+" : ""}${num(total - prev.total, locale)} / ${prev.annee}` : undefined, id: "total" },
          { k: a.kpiCovered, v: `${covered} / 24`, id: "covered" },
          { k: a.kpiGrandTunis, v: `${fmtNumber(total ? (100 * gt) / total : 0, locale, 1)}${pctSign(locale)}`, h: a.kpiGrandTunisHint, id: "gt" },
          { k: a.kpiTop, v: top && top.n > 0 ? govName.get(top.code) ?? "" : d.na, h: top && top.n > 0 ? agentsText(top.n) : undefined, id: "top" },
        ].map((x) => (
          <div key={x.id} className="rounded-2xl border border-line bg-surface p-4 shadow-panel" data-testid={`agents-kpi-${x.id}`}>
            <dt className="text-xs text-ink-2">{x.k}</dt>
            <dd className="tabular mt-1.5 truncate font-display text-xl font-medium leading-tight md:text-2xl">{x.v}</dd>
            {x.h && <dd className="mt-1 text-xs text-ink-2">{x.h}</dd>}
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>{a.mapTitle}</CardTitle>
            <CardDescription>{a.mapHint}</CardDescription>
          </CardHeader>
          <div ref={box} className="relative">
            {vue === "3d" ? (
              <AgentsMap3D locale={locale} shapes={main.shapes} width={main.width} height={main.height} metric={metric}
                fill={(c) => classFill(classOf(metric(c), breaks), breaks.length)} name={(c) => govName.get(c) ?? c}
                label={(c) => `${govName.get(c)}${colon(locale)} ${agentsText(values[c] ?? 0)}${dens ? ` (${t(a.perPop, { v: fmtMetric(metric(c)) })})` : ""}`}
                selected={gov} onSelect={select} ariaLabel={`${a.mapTitle} (${t3.relief})`}
                onTip={(c, el) => (c && el ? showTip(c, el) : setTip(null))} />
            ) : (
            <svg viewBox={`0 0 ${main.width} ${main.height}`} className="mx-auto block h-auto w-full max-w-[320px] sm:max-w-[360px] lg:max-w-[400px]"
              role="group" aria-label={a.mapTitle} data-testid="agents-map">
              {renderMap(main, GRAND_TUNIS, 13)}
              <g transform={`translate(2 ${insetY}) scale(${insetScale})`} data-testid="agents-inset">
                <rect x={-6} y={-24} width={inset.width + 12} height={inset.height + 30} rx={10}
                  fill="var(--surface)" stroke="var(--line)" />
                <text x={locale === "ar" ? inset.width : 0} y={-10} fontSize={10} style={{ fill: "var(--ink-2)" }} aria-hidden>{a.inset}</text>
                {renderMap(inset, [], 13)}
              </g>
            </svg>
            )}
            {tip && (
              <div role="status" className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-panel"
                style={{ left: tip.left, top: tip.top - 6 }} data-testid="agents-tip">
                <p className="font-semibold text-ink">{govName.get(tip.code)}</p>
                <p className="tabular text-ink-2">{agentsText(values[tip.code] ?? 0)} · {share(values[tip.code] ?? 0)}</p>
                {dens && <p className="tabular text-ink-2">{t(a.perPop, { v: fmtMetric(metric(tip.code)) })}</p>}
              </div>
            )}
          </div>
          <div className="mt-4" aria-label={a.legend} role="group">
            <p className="mb-2 text-xs font-medium text-ink-2">{dens ? a.legendDensity : a.legend}</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink-2" data-testid="agents-legend">
              <li className="flex items-center gap-1.5">
                <span aria-hidden className="size-3.5 rounded ring-1 ring-line" style={{ background: classFill(0, breaks.length) }} />{a.none}
              </li>
              {labels.map((l, i) => (
                <li key={l} className="tabular flex items-center gap-1.5">
                  <span aria-hidden className="size-3.5 rounded" style={{ background: classFill(i + 1, breaks.length) }} />{l}
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card>
          {gov ? (
            <div data-testid="agents-gov">
              <button type="button" onClick={() => setGov(null)}
                className="mb-3 inline-flex items-center gap-1 text-sm text-accent hover:underline cursor-pointer">
                <ArrowLeft size={14} aria-hidden className="rtl:rotate-180" />{a.back}
              </button>
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <MapPin size={18} aria-hidden className="text-accent" />{govName.get(gov)}
              </h2>
              <p className="tabular mt-1 text-sm text-ink-2">{agentsText(values[gov] ?? 0)} · {share(values[gov] ?? 0)}</p>
              {population?.[gov] !== undefined && (
                <p className="tabular mt-0.5 text-sm text-ink-2">{t(a.perPop, { v: fmtNumber(density(values[gov] ?? 0, population[gov]) ?? 0, locale, 1) ?? "" })} · {t(a.inhabitants, { n: num(population[gov]!, locale) })}</p>
              )}
              <h3 className="mt-5 text-sm font-medium text-ink-2">{t(a.byCompany, { gov: govName.get(gov) ?? "" })}</h3>
              {govCompanies.length ? (
                <ol className="mt-2 space-y-1.5">
                  {govCompanies.map(({ s, n }) => {
                    const ref = s.company_id !== null ? byId.get(s.company_id) : undefined;
                    return (
                      <li key={s.nom_publie} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-surface-2">
                        {ref ? <CompanyLogo nom={ref.nom} cle={ref.cle} logo={ref.logo} size="sm" /> : <span className="w-12" />}
                        <div className="min-w-0">
                          <p className="break-words text-sm leading-tight">{name(s)}</p>
                          <span aria-hidden className="mt-1 block h-1.5 rounded-full bg-accent/80" style={{ width: `${(100 * n) / maxGov}%` }} />
                        </div>
                        <span className="tabular text-sm font-semibold">{num(n, locale)}</span>
                      </li>
                    );
                  })}
                </ol>
              ) : <p className="mt-2 text-sm text-ink-2">{a.noneHere}</p>}
            </div>
          ) : (
            <div>
              <h2 className="text-lg font-semibold">{dens ? a.rankingDensity : a.ranking}</h2>
              <ol className="mt-3 space-y-0.5" data-testid="agents-ranking">
                {ranked.map((g, i) => (
                  <li key={g.code}>
                    <button type="button" onClick={() => select(g.code)}
                      className="grid w-full grid-cols-[1.75rem_minmax(0,7rem)_minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2 py-1 text-start text-sm hover:bg-surface-2 cursor-pointer">
                      <span className="tabular text-xs text-ink-2">{i + 1}</span>
                      <span className="truncate">{govName.get(g.code)}</span>
                      <span aria-hidden className="h-2 rounded-full" style={{ width: `${(100 * g.n) / maxRank}%`, background: classFill(classOf(g.n, breaks), breaks.length) }} />
                      <span className="tabular font-medium">{fmtMetric(g.n)}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </Card>
      </div>

      <details className="group rounded-2xl border border-line bg-surface shadow-panel">
        <summary className="cursor-pointer list-none p-5 font-semibold">{a.tableTitle}</summary>
        <div className="relative overflow-x-auto px-2 pb-4" data-testid="agents-table" tabIndex={0} role="region" aria-label={a.tableTitle}>
          <table className="tbl tabular w-full min-w-[1100px] border-collapse text-sm">
            <caption className="sr-only">{t(a.tableCaption, { year: String(data.annee) })}</caption>
            <thead>
              <tr className="border-b border-line text-xs text-ink-2">
                <th scope="col" className="sticky start-0 bg-surface px-3 py-2 text-start">{a.company}</th>
                <th scope="col" className="px-2 py-2 text-end">{a.total}</th>
                {tableGovs.map((g) => <th key={g.code} scope="col" className="px-2 py-2 text-end font-medium">{governorateLabel(g, locale)}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.societes.map((s) => (
                <tr key={s.nom_publie} className="border-b border-line/60">
                  <th scope="row" className="sticky start-0 bg-surface px-3 py-1.5 text-start font-normal">{name(s)}</th>
                  <td className="px-2 py-1.5 text-end font-semibold">{num(s.total, locale)}</td>
                  {tableGovs.map((g) => <td key={g.code} className="px-2 py-1.5 text-end">{num(s.valeurs[g.code] ?? 0, locale)}</td>)}
                </tr>
              ))}
              <tr className="font-semibold" data-total="">
                <th scope="row" className="sticky start-0 bg-surface px-3 py-2 text-start">{a.total}</th>
                <td className="px-2 py-2 text-end">{num(data.total, locale)}</td>
                {tableGovs.map((g) => <td key={g.code} className="px-2 py-2 text-end">{num(g.total, locale)}</td>)}
              </tr>
            </tbody>
          </table>
        </div>
      </details>

      <div className="space-y-1 text-xs text-ink-2">
        <p>{a.checks}</p>
        <p>{a.mapCredit}</p>
        {data.rapports_non_lus.length > 0 && (
          <p data-testid="agents-newer">
            {t(a.newer, { years: data.rapports_non_lus.map((r) => r.annee).join(", "), year: String(data.annee) })}{" "}
            {data.rapports_non_lus.map((r) => (
              <a key={r.annee} href={r.url} target="_blank" rel="noopener" className="me-2 inline-flex items-center gap-1 text-accent underline underline-offset-2">
                {t(a.newerLink, { year: String(r.annee) })}<ExternalLink size={11} aria-hidden />
              </a>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}
