"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useUrlState } from "@/lib/url-state";
import { Chart } from "./chart";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { forecastYears, unusualGrowth, type YearPoint } from "@/lib/forecast";
import { fmtNumber, toNumber, type SiteLocale, pctSign, colon } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import type { Sector, SectorValue } from "@/lib/types";

const RACE_TOP = 12;
const ROW = 40;

function points(list: SectorValue[]): YearPoint[] {
  return list.map((v) => ({ annee: v.annee, valeur: toNumber(v.valeur) ?? NaN })).filter((p) => Number.isFinite(p.valeur));
}

/** Série publiée + estimation (avec intervalle) sur un même axe des années. */
function SeriesCard({ locale, title, sub, list, unit, digits, log, id }: {
  locale: SiteLocale; title: string; sub: string; list: SectorValue[]; unit: string; digits: number; log: boolean; id: string;
}) {
  const d = getDict(locale);
  const p = getPlusDict(locale).sector;
  const pts = points(list);
  const fc = forecastYears(pts, 3, log);
  if (!pts.length) return null;
  const first = pts[0]!.annee;
  const last = pts.at(-1)!.annee;
  const end = fc ? fc.points.at(-1)!.annee : last;
  const years = Array.from({ length: end - first + 1 }, (_, i) => first + i);
  const at = (y: number) => pts.find((x) => x.annee === y)?.valeur ?? null;
  const f = (y: number) => fc?.points.find((x) => x.annee === y) ?? null;
  const growth = unusualGrowth(pts);
  const n = (v: number | null, dg = digits) => fmtNumber(v, locale, dg) ?? d.na;
  const lastRef = list.at(-1)!;
  return (
    <Card>
      <CardHeader><div><CardTitle>{title}</CardTitle><CardDescription>{sub}</CardDescription></div></CardHeader>
      <Chart kind="line" locale={locale} categories={years.map(String)} unit={unit} digits={digits} ariaLabel={title}
        series={[
          { name: p.published, data: years.map(at), slot: 0 },
          ...(fc ? [
            { name: p.estimate, data: years.map((y) => (y === last ? at(y) : f(y)?.valeur ?? null)), slot: 1, estimate: true },
            { name: p.low, data: years.map((y) => (y === last ? at(y) : f(y)?.bas ?? null)), slot: 7, estimate: true },
            { name: p.high, data: years.map((y) => (y === last ? at(y) : f(y)?.haut ?? null)), slot: 7, estimate: true },
          ] : []),
        ]} />
      {fc && <p className="mt-2 text-xs text-ink-2">
        <Badge variant="calc">{p.estimate}</Badge>{" "}
        {fill(p.estimateNote, { from: fc.from, to: last })}
      </p>}
      <ChartTable summary={d.showTable} caption={title} exportLabel={d.exportLabel} filename={`ftusa-${id}`}
        columns={[{ label: d.year }, { label: `${title} (${unit})`, numeric: true }, { label: p.growth, numeric: true }, { label: "" }]}
        rows={[
          ...pts.map((x) => {
            const g = growth.find((r) => r.annee === x.annee);
            return [{ raw: x.annee, text: String(x.annee) }, { raw: x.valeur, text: n(x.valeur) },
              { raw: g?.variation ?? null, text: g ? n(g.variation, 1) : "" }, { raw: g?.inhabituelle ? 1 : 0, text: g?.inhabituelle ? p.unusual : "" }];
          }),
          ...(fc?.points ?? []).map((x) => [{ raw: x.annee, text: `${x.annee} (${p.estimate.toLowerCase()})` },
            { raw: x.valeur, text: `${n(x.valeur)} [${n(x.bas)} – ${n(x.haut)}]` }, { raw: null, text: "" }, { raw: null, text: "" }]),
        ]} />
      {growth.some((g) => g.inhabituelle) && <p className="mt-2 text-xs text-ink-2">{p.unusualNote}</p>}
      <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(lastRef.url, lastRef.page)} page={lastRef.page} />
    </Card>
  );
}

/** Pénétration recalculée (primes FTUSA / PIB INS), à côté du taux cité par la FTUSA. */
function PenetrationIns({ locale, sector }: { locale: SiteLocale; sector: Sector }) {
  const d = getDict(locale);
  const p = getPlusDict(locale).sector;
  const rows = sector.penetration_ins ?? [];
  if (!rows.length) return null;
  const years = rows.map((r) => r.annee);
  const ftusa = (y: number) => toNumber(sector.penetration.find((v) => v.annee === y)?.valeur ?? null);
  const n = (v: number | string | null, dg: number) => fmtNumber(v, locale, dg) ?? d.na;
  const last = rows.at(-1)!;
  return (
    <Card data-testid="penetration-ins">
      <CardHeader><div><CardTitle>{p.penIns}</CardTitle><CardDescription>{p.penInsSub}</CardDescription></div></CardHeader>
      <Chart kind="line" locale={locale} categories={years.map(String)} unit="%" digits={2} ariaLabel={p.penIns}
        series={[
          { name: p.penInsSeries, data: rows.map((r) => toNumber(r.valeur)), slot: 0 },
          { name: p.penFtusaSeries, data: years.map(ftusa), slot: 1 },
        ]} />
      <ChartTable summary={d.showTable} caption={p.penIns} exportLabel={d.exportLabel} filename="penetration-pib-ins"
        columns={[{ label: d.year }, { label: p.primesMd, numeric: true }, { label: p.pibMd, numeric: true }, { label: p.pibStatut },
          { label: `${p.penInsSeries} (%)`, numeric: true }, { label: `${p.penFtusaSeries} (%)`, numeric: true }]}
        rows={rows.map((r) => [{ raw: r.annee, text: String(r.annee) }, { raw: toNumber(r.primes_md), text: n(r.primes_md, 1) },
          { raw: toNumber(r.pib_md), text: n(r.pib_md, 1) }, { raw: r.pib_statut, text: p.statuts[r.pib_statut] ?? r.pib_statut },
          { raw: toNumber(r.valeur), text: n(r.valeur, 2) }, { raw: ftusa(r.annee), text: n(ftusa(r.annee), 2) }])} />
      <p className="mt-2 text-xs text-ink-2">{p.penInsNote}</p>
      <SourceLink locale={locale} sourceId="ins_pib" url={pageUrl(last.pib_url, last.pib_page)} page={last.pib_page} />
      <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(last.primes_url, last.primes_page)} page={last.primes_page} calculated />
    </Card>
  );
}

export function SectorLongRun({ locale, sector, names, part }: { locale: SiteLocale; sector: Sector; names: Record<number, string>;
  /** taille : primes, pénétration, primes par habitant ; parts : concentration et parts des compagnies */ part: "taille" | "parts" }) {
  const d = getDict(locale);
  const p = getPlusDict(locale).sector;
  const parts = sector.parts;
  const [idx, setIdx] = useState(Math.max(parts.length - 1, 0));
  const [playing, setPlaying] = useState(false);
  const [focus, setFocus] = useUrlState("parts-societe", "", (r) => (parts.some((y) => y.societes.some((s) => s.cle === r)) ? r : undefined));
  const name = (s: { company_id: number | null; libelle: string }) => (s.company_id !== null ? names[s.company_id] : null) ?? s.libelle;

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setIdx((i) => {
        if (i >= parts.length - 1) { setPlaying(false); return i; }
        return i + 1;
      });
    }, 1300);
    return () => window.clearInterval(id);
  }, [playing, parts.length]);

  const scale = useMemo(() => Math.max(1, ...parts.flatMap((y) => y.societes.map((s) => toNumber(s.part_pct) ?? 0))), [parts]);
  const everyone = useMemo(() => {
    const m = new Map<string, string>();
    for (const y of parts) for (const s of y.societes) m.set(s.cle, name(s));
    return [...m.entries()].sort((a, b) => a[1].localeCompare(b[1], locale));
  }, [parts, locale]);

  const firstYear = Math.min(...[sector.primes_totales_md, sector.penetration].flat().map((v) => v.annee));
  const year = parts[idx];
  const shown = year ? year.societes.slice(0, RACE_TOP) : [];
  const rest = year ? year.societes.slice(RACE_TOP) : [];
  const restPct = rest.reduce((a, s) => a + (toNumber(s.part_pct) ?? 0), 0);
  // la société mise en avant reste visible même hors des premières
  const focused = year?.societes.find((s) => s.cle === focus);
  const rows = focused && !shown.includes(focused) ? [...shown, focused] : shown;
  const conc = parts.map((y) => ({ annee: y.annee, hhi: toNumber(y.hhi), cr3: toNumber(y.cr3_pct) }));
  const c0 = conc[0];
  const concYears = c0 ? Array.from({ length: conc.at(-1)!.annee - c0.annee + 1 }, (_, i) => c0.annee + i) : [];
  const n = (v: number | null, dg = 1) => fmtNumber(v, locale, dg) ?? d.na;

  return (
    <section className="space-y-6" aria-labelledby={`secteur-${part}`}>
      <div>
        <h2 id={`secteur-${part}`} className="text-xl font-semibold tracking-tight">{p.title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">{fill(p.intro, { a: Number.isFinite(firstYear) ? firstYear : "" })}</p>
        <p className="mt-1 max-w-3xl text-xs text-ink-2">{p.revised}</p>
      </div>
      {part === "taille" && <div className="grid gap-6 lg:grid-cols-2">
        <SeriesCard locale={locale} id="primes" title={p.premiums} sub={p.premiumsSub} list={sector.primes_totales_md} unit={d.unitMDT} digits={1} log />
        <SeriesCard locale={locale} id="penetration" title={p.penetration} sub={p.penetrationSub} list={sector.penetration} unit="%" digits={2} log={false} />
        <PenetrationIns locale={locale} sector={sector} />
        <SeriesCard locale={locale} id="densite" title={p.density} sub={p.densitySub} list={sector.primes_par_habitant} unit={locale === "en" ? "TND" : "DT"} digits={1} log />
      </div>}
        {part === "parts" && conc.length > 0 && (
          <Card>
            <CardHeader><div><CardTitle>{p.concentration}</CardTitle><CardDescription>{p.concentrationSub}</CardDescription></div></CardHeader>
            <Chart kind="line" locale={locale} categories={concYears.map(String)} digits={0} ariaLabel={p.concentration}
              series={[{ name: p.hhi, data: concYears.map((y) => conc.find((c) => c.annee === y)?.hhi ?? null), slot: 0 }]} />
            <ChartTable summary={d.showTable} caption={p.concentration} exportLabel={d.exportLabel} filename="ftusa-concentration"
              columns={[{ label: d.year }, { label: p.hhi, numeric: true }, { label: p.cr3, numeric: true }]}
              rows={conc.map((c) => [{ raw: c.annee, text: String(c.annee) }, { raw: c.hhi, text: n(c.hhi, 0) }, { raw: c.cr3, text: n(c.cr3, 2) }])} />
            <p className="mt-2 text-xs text-ink-2">{p.control}{sector.annees_non_controlees.length ? ` ${fill(p.notControlled, { y: sector.annees_non_controlees.join(", ") })}` : ""}</p>
            <SourceLink locale={locale} sourceId="ftusa_secteur" url={parts.at(-1) ? pageUrl(parts.at(-1)!.url, parts.at(-1)!.page) : null} page={parts.at(-1)?.page} calculated />
          </Card>
        )}

      {part === "parts" && year && (
        <Card>
          <CardHeader><div><CardTitle>{p.race}</CardTitle><CardDescription>{fill(p.raceSub, { y: year.annee })}</CardDescription></div></CardHeader>
          <div className="flex flex-wrap items-end gap-4 no-print">
            <button type="button" onClick={() => { if (idx >= parts.length - 1) setIdx(0); setPlaying((v) => !v); }}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm font-medium hover:bg-surface-2"
              data-testid="race-play" aria-pressed={playing}>
              {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{playing ? p.pause : p.play}
            </button>
            <label className="flex min-w-48 flex-1 flex-col gap-1 text-sm">
              <span className="text-ink-2">{p.yearLabel}{colon(locale)} <strong className="text-ink tabular-nums">{year.annee}</strong></span>
              <input type="range" min={0} max={parts.length - 1} step={1} value={idx} data-testid="race-year"
                aria-valuetext={String(year.annee)} onChange={(e) => { setPlaying(false); setIdx(Number(e.target.value)); }}
                className="accent-[var(--accent)]" />
            </label>
            <Select id="race-focus" label={p.highlight} value={focus} onChange={(e) => setFocus(e.target.value)}>
              <option value="">{p.none}</option>
              {everyone.map(([cle, label]) => <option key={cle} value={cle}>{label}</option>)}
            </Select>
          </div>
          <p className="sr-only" aria-live="polite">{fill(p.raceSub, { y: year.annee })}</p>
          <ol className="relative mt-4" style={{ height: rows.length * ROW }} data-testid="race">
            {rows.map((s, i) => {
              const share = toNumber(s.part_pct) ?? 0;
              const on = s.cle === focus;
              return (
                <li key={s.cle} className="absolute inset-x-0 flex items-center gap-2 transition-transform duration-700 ease-out motion-reduce:transition-none"
                  style={{ transform: `translateY(${i * ROW}px)`, height: ROW - 4 }}>
                  <span className="w-7 shrink-0 text-end text-xs tabular-nums text-ink-2">{s.rang}</span>
                  <div className="flex h-full min-w-0 flex-1 flex-col justify-center gap-1">
                    <span className={`flex items-baseline gap-2 text-sm leading-tight ${on ? "font-semibold" : ""}`}>
                      <span className="truncate">{name(s)}</span>
                      <span className="tabular-nums text-ink-2">{n(share, 2)}{pctSign(locale)}</span>
                      {s.nom_lu_par_ocr && <span className="text-[11px] text-ink-2">({p.ocrName})</span>}
                    </span>
                    <div className="h-2 rounded-e-[4px] transition-[width] duration-700 ease-out motion-reduce:transition-none"
                      style={{ width: `${(share / scale) * 100}%`, background: "var(--series-1)", opacity: on ? 1 : focus ? 0.3 : 0.6 }}
                      aria-hidden />
                  </div>
                </li>
              );
            })}
          </ol>
          {rest.length > 0 && <p className="mt-2 text-xs text-ink-2">{fill(p.others, { n: rest.length, p: n(restPct, 2) })}</p>}
          <ChartTable summary={d.showTable} caption={fill(p.raceSub, { y: year.annee })} exportLabel={d.exportLabel} filename={`parts-ftusa-${year.annee}`}
            columns={[{ label: p.rank, numeric: true }, { label: p.company }, { label: p.premiumsDT, numeric: true }, { label: p.share, numeric: true }]}
            rows={year.societes.map((s) => [{ raw: s.rang, text: String(s.rang) }, { raw: name(s), text: name(s) },
              { raw: toNumber(s.primes_dt), text: n(toNumber(s.primes_dt), 0) }, { raw: toNumber(s.part_pct), text: n(toNumber(s.part_pct), 2) }])} />
          <p className="mt-2 text-xs text-ink-2">{p.control}{sector.annees_non_controlees.length ? ` ${fill(p.notControlled, { y: sector.annees_non_controlees.join(", ") })}` : ""}</p>
          <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(year.url, year.page)} page={year.page} calculated />
        </Card>
      )}
    </section>
  );
}
