"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { pageUrl } from "@/lib/analysis";
import { withUnit, colon, pctSign, fmtDate, fmtNumber, type Locale } from "@/lib/format";
import { FRISE_DEFAULT, type FriseEvent } from "@/lib/frise";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getTempsDict } from "@/lib/i18n-temps";
import { PATHS } from "@/lib/nav";
import { pointAt, segmentsUpTo, yoy, type TmId, type TmLeader, type TmSeries } from "@/lib/time-machine";
import { useUrlState } from "@/lib/url-state";

const DIGITS: Record<TmId, number> = { primes: 0, penetration: 2, habitant: 0, cr3: 1, hhi: 0, societes: 0 };
const W = 320, H = 110, PAD = 8;

function Instrument({ s, year, from, to, locale }: { s: TmSeries; year: number; from: number; to: number; locale: Locale }) {
  const t = getTempsDict(locale);
  const d = getDict(locale);
  const vals = s.points.map((p) => p.valeur);
  const lo = Math.min(...vals), hi = Math.max(...vals);
  const x = (a: number) => PAD + ((a - from) / Math.max(1, to - from)) * (W - 2 * PAD);
  const y = (v: number) => H - PAD - ((v - lo) / (hi - lo || 1)) * (H - 2 * PAD - 10);
  const segs = segmentsUpTo(s, year);
  const p = pointAt(s, year);
  const g = yoy(s, year);
  const last = segs[segs.length - 1]?.at(-1);
  const unit = t.units[s.id];
  const n = (v: number | null, dg: number) => fmtNumber(v, locale, dg) ?? d.na;
  return (
    <Card className="flex flex-col gap-2 p-4" data-testid={`tm-${s.id}`}>
      <p className="text-sm font-medium text-ink-2">{t.labels[s.id]}</p>
      <p className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums" data-testid={`tm-${s.id}-value`}>{p ? withUnit(n(p.valeur, DIGITS[s.id]) ?? "", unit, locale) : d.na}</span>
        {p && s.id !== "societes" && <span className={`text-xs font-medium ${g === null ? "text-ink-2" : g >= 0 ? "text-[#1f5fd6] dark:text-[#8fb2ff]" : "text-[#c0262c] dark:text-[#ff8a8e]"}`}>
          {g === null ? t.noYoy : `${g > 0 ? "+" : ""}${n(g, 1)}${pctSign(locale)} ${t.yoy}`}</span>}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={fill(t.chart, { l: t.labels[s.id], a: from, y: year })}>
        <defs>
          <linearGradient id={`tm-g-${s.id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.28" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* la trace complète, en filigrane : le futur reste visible mais éteint */}
        {segmentsUpTo(s, to).map((sg, i) => sg.length > 1 && (
          <polyline key={`f${i}`} points={sg.map((q) => `${x(q.annee)},${y(q.valeur)}`).join(" ")} fill="none" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1.5" strokeDasharray="3 3" />
        ))}
        {segs.map((sg, i) => (
          <g key={i}>
            {sg.length > 1 && <polygon points={`${x(sg[0]!.annee)},${H - PAD} ${sg.map((q) => `${x(q.annee)},${y(q.valeur)}`).join(" ")} ${x(sg.at(-1)!.annee)},${H - PAD}`} fill={`url(#tm-g-${s.id})`} />}
            {sg.length > 1 ? <polyline points={sg.map((q) => `${x(q.annee)},${y(q.valeur)}`).join(" ")} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
              : <circle cx={x(sg[0]!.annee)} cy={y(sg[0]!.valeur)} r="2.5" fill="var(--accent)" />}
          </g>
        ))}
        <line x1={x(year)} x2={x(year)} y1={PAD} y2={H - PAD} stroke="var(--accent)" strokeOpacity="0.35" />
        {last && last.annee === year && (
          <g>
            <circle cx={x(year)} cy={y(last.valeur)} r="9" fill="var(--accent)" opacity="0.18" className="motion-safe:animate-ping [transform-box:fill-box] [transform-origin:center]" />
            <circle cx={x(year)} cy={y(last.valeur)} r="4" fill="var(--accent)" stroke="var(--surface)" strokeWidth="2" />
          </g>
        )}
      </svg>
      <div className="mt-auto text-xs">
        {p ? <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(p.url, p.page)} page={p.page}
          calculated={s.id === "cr3" || s.id === "hhi"} /> : <span className="text-ink-2">{d.na}</span>}
      </div>
    </Card>
  );
}

export function TimeMachine({ locale, series, leaders, events, from, to }:
  { locale: Locale; series: TmSeries[]; leaders: TmLeader[]; events: FriseEvent[]; from: number; to: number }) {
  const t = getTempsDict(locale);
  const d = getDict(locale);
  const [param, setParam] = useUrlState("annee", String(to), (r) => (/^\d{4}$/.test(r) && +r >= from && +r <= to ? r : undefined));
  const year = Number(param);
  const setYear = (y: number) => setParam(String(Math.min(to, Math.max(from, y))));
  const [playing, setPlaying] = useState(false);

  const yearRef = useRef(year);
  yearRef.current = year;
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      if (yearRef.current >= to) { setPlaying(false); return; }
      setParam(String(yearRef.current + 1));
    }, 1100);
    return () => window.clearInterval(id);
    // setParam change à chaque rendu ; l'année courante passe par yearRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, to]);

  const shown = useMemo(() => events.filter((e) => FRISE_DEFAULT.includes(e.group) && e.annee >= from && e.annee <= to), [events, from, to]);
  const byYear = useMemo(() => {
    const m = new Map<number, FriseEvent[]>();
    for (const e of shown) m.set(e.annee, [...(m.get(e.annee) ?? []), e]);
    return m;
  }, [shown]);
  const maxN = Math.max(1, ...[...byYear.values()].map((v) => v.length));
  const now = byYear.get(year) ?? [];
  const total = shown.filter((e) => e.annee <= year).length;
  const leader = leaders.find((l) => l.annee === year);
  const years = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const n = (v: number | null, dg: number) => fmtNumber(v, locale, dg) ?? d.na;

  return (
    <div className="space-y-6" data-testid="time-machine">
      {/* le cadran : l'année en très grand, les commandes, le premier du marché */}
      <Card className="relative overflow-hidden p-0">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_120%_at_15%_0%,color-mix(in_oklab,var(--accent)_22%,transparent),transparent_70%)]" />
        <div className="relative flex flex-wrap items-center gap-x-8 gap-y-4 p-5 sm:p-6">
          <p className="font-display text-6xl font-bold tabular-nums tracking-tight sm:text-7xl" aria-live="polite" data-testid="tm-year">{year}</p>
          <div className="min-w-64 flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => { if (!playing && year >= to) setYear(from); setPlaying(!playing); }} data-testid="tm-play"
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:opacity-90">
                {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{playing ? t.pause : t.play}
              </button>
              <button type="button" onClick={() => { setPlaying(false); setYear(year - 1); }} disabled={year <= from} aria-label={t.prev}
                className="rounded-full border border-line p-2 hover:bg-surface-2 disabled:opacity-40" data-testid="tm-prev"><ChevronLeft size={16} className="rtl:rotate-180" aria-hidden /></button>
              <button type="button" onClick={() => { setPlaying(false); setYear(year + 1); }} disabled={year >= to} aria-label={t.next}
                className="rounded-full border border-line p-2 hover:bg-surface-2 disabled:opacity-40" data-testid="tm-next"><ChevronRight size={16} className="rtl:rotate-180" aria-hidden /></button>
              {leader && <p className="ms-auto text-sm"><span className="text-ink-2">{t.leader}{colon(locale)}{" "}</span><span className="font-semibold">{leader.nom}</span>
                <span className="text-ink-2"> ({t.share} {n(leader.part, 1)}{pctSign(locale)})</span></p>}
            </div>
            <label className="flex items-center gap-3 text-sm">
              <span className="sr-only">{t.year}</span>
              <span className="tabular-nums text-ink-2">{from}</span>
              <input type="range" min={from} max={to} step={1} value={year} data-testid="tm-slider" aria-valuetext={String(year)}
                onChange={(e) => { setPlaying(false); setYear(Number(e.target.value)); }} className="flex-1 accent-[var(--accent)]" />
              <span className="tabular-nums text-ink-2">{to}</span>
            </label>
          </div>
        </div>
        {/* la constellation des textes : une colonne de points par année, allumée quand le curseur l'a dépassée */}
        <div className="relative border-t border-line px-5 pb-4 pt-3 sm:px-6">
          <p className="mb-2 text-xs font-medium text-ink-2">{t.texts} · <span data-testid="tm-total">{fill(t.textsTotal, { n: total, a: from, y: year })}</span></p>
          <div className="flex h-16 items-end gap-[3px]" aria-hidden>
            {years.map((y) => {
              const k = byYear.get(y)?.length ?? 0;
              const on = y <= year, cur = y === year;
              return (
                <button key={y} type="button" tabIndex={-1} onClick={() => { setPlaying(false); setYear(y); }} title={`${y}${colon(locale)} ${k}`}
                  className="group flex h-full flex-1 flex-col-reverse items-center gap-[2px]">
                  <span className={`h-1 w-full rounded-full ${cur ? "bg-accent" : on ? "bg-accent/40" : "bg-line"}`} />
                  {Array.from({ length: Math.ceil((k / maxN) * 10) }, (_, i) => (
                    <span key={i} className={`size-1.5 rounded-full transition-all duration-500 ${cur ? "bg-accent shadow-[0_0_8px_var(--accent)]" : on ? "bg-accent/60" : "bg-ink-2/20"}`} />
                  ))}
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {series.filter((s) => s.points.length > 1).map((s) => <Instrument key={s.id} s={s} year={year} from={from} to={to} locale={locale} />)}
      </div>

      <Card className="p-5" data-testid="tm-texts">
        <h2 className="mb-3 text-lg font-semibold">{fill(t.textsYear, { y: year })}</h2>
        {!now.length ? <p className="text-sm text-ink-2">{fill(t.textsNone, { y: year })}</p> : (
          <ul className="space-y-2">
            {now.map((e) => (
              <li key={e.slug} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm motion-safe:animate-[tile-in_.5s_ease-out]">
                <Badge variant="outline">{t.types[e.group === "lf" ? "lf" : e.type] ?? e.type}</Badge>
                <Link href={`/${locale}/${PATHS.regulation}${e.slug}/`} className="text-accent hover:underline"
                  lang={/[؀-ۿ]/.test(e.titre[locale === "ar" ? "ar" : "fr"]) ? "ar" : "fr"}>{e.titre[locale === "ar" ? "ar" : "fr"]}</Link>
                {e.date && <span className="text-xs text-ink-2">{fmtDate(e.date, locale)}</span>}
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-ink-2">{t.textsNote}</p>
      </Card>

      <ChartTable summary={t.table} caption={fill(t.tableCaption, { y: year })} exportLabel={d.exportLabel} filename={`secteur-${year}`}
        columns={[{ label: t.indicator }, { label: t.value, numeric: true }, { label: t.yoy, numeric: true }]}
        rows={series.map((s) => {
          const p = pointAt(s, year), g = yoy(s, year), unit = t.units[s.id];
          return [{ raw: t.labels[s.id], text: `${t.labels[s.id]}${unit ? ` (${unit})` : ""}` },
            { raw: p?.valeur ?? null, text: p ? n(p.valeur, DIGITS[s.id]) : d.na }, { raw: g, text: g === null ? "" : `${n(g, 1)}${pctSign(locale)}` }];
        })} />
      <p className="text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge> {t.calc}</p>
    </div>
  );
}
