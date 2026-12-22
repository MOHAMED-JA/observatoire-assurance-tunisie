"use client";

import { useMemo, useState } from "react";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { pageUrl } from "@/lib/analysis";
import { cagr, type Fan } from "@/lib/fan";
import { colon, fmtNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getProjectionsDict, type FanSeriesId } from "@/lib/i18n-projections";
import { useUrlState } from "@/lib/url-state";

export interface FanSeries {
  id: FanSeriesId; sourceId: string; digits: number;
  points: { annee: number; valeur: number; url: string; page: number | null }[];
  fan: Fan;
}

const W = 900, H = 420, L = 72, R = 24, T = 28, B = 40;
const SHOWN = 10; // années publiées affichées avant l'éventail

export function FanExplorer({ locale, series, maxH }: { locale: Locale; series: FanSeries[]; maxH: number }) {
  const t = getProjectionsDict(locale);
  const d = getDict(locale);
  const ids = series.map((s) => s.id);
  const [sid, setSid] = useUrlState<FanSeriesId>("s", series[0]!.id, (raw) => (ids.includes(raw as FanSeriesId) ? (raw as FanSeriesId) : undefined));
  const [h, setH] = useUrlState<number>("h", maxH, (raw) => { const v = Number(raw); return Number.isInteger(v) && v >= 1 && v <= maxH ? v : undefined; });
  const [hover, setHover] = useState<number | null>(null);
  const s = series.find((x) => x.id === sid) ?? series[0]!;
  const unit = t.units[s.id];
  const n = (v: number | null | undefined, dg = s.digits) => (v === null || v === undefined ? d.na : fmtNumber(v, locale, dg) ?? d.na);
  const last = s.points.at(-1)!;
  const steps = s.fan.steps.slice(0, h);
  const shown = s.points.filter((p) => p.annee > last.annee - SHOWN);
  const x0 = shown[0]!.annee, x1 = last.annee + h;

  const geo = useMemo(() => {
    const vals = [...shown.map((p) => p.valeur), ...steps.flatMap((st) => [st.q[0]!, st.q[6]!])];
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const pad = (hi - lo) * 0.08 || hi * 0.1;
    lo = Math.max(0, lo - pad); hi += pad;
    const x = (a: number) => L + ((a - x0) / Math.max(1, x1 - x0)) * (W - L - R);
    const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
    const ticks = Array.from({ length: 5 }, (_, i) => lo + ((hi - lo) * i) / 4);
    return { x, y, ticks };
  }, [shown, steps, x0, x1]);
  const { x, y } = geo;
  // une bande : du point publié (incertitude nulle) jusqu'à l'horizon, par le quantile bas puis retour par le haut
  const band = (a: number, b: number) => {
    const top = [[last.annee, last.valeur], ...steps.map((st) => [st.annee, st.q[b]!])];
    const bot = [[last.annee, last.valeur], ...steps.map((st) => [st.annee, st.q[a]!])].reverse();
    return [...top, ...bot].map(([yr, v]) => `${x(yr!)},${y(v!)}`).join(" ");
  };
  const line = (pts: [number, number][]) => pts.map(([yr, v], i) => `${i ? "L" : "M"}${x(yr)},${y(v)}`).join(" ");
  // une année non publiée coupe la courbe : rien n'est tracé à travers le trou
  const pubPath = shown.map((p, i) => `${i && shown[i - 1]!.annee === p.annee - 1 ? "L" : "M"}${x(p.annee)},${y(p.valeur)}`).join(" ");
  const medPath = line([[last.annee, last.valeur], ...steps.map((st) => [st.annee, st.q[3]!] as [number, number])]);
  const hy = hover ?? null;
  const hp = hy !== null ? s.points.find((p) => p.annee === hy) : undefined;
  const hs = hy !== null ? steps.find((st) => st.annee === hy) : undefined;
  const end = steps.at(-1)!;
  const scen = [
    { key: "low", v: end.q[1]!, label: t.low, sub: t.lowSub },
    { key: "central", v: end.q[3]!, label: t.central, sub: t.centralSub },
    { key: "high", v: end.q[5]!, label: t.high, sub: t.highSub },
  ];
  const bt = s.fan.backtest;
  const years = Array.from({ length: x1 - x0 + 1 }, (_, i) => x0 + i);
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - box.left) / box.width) * W;
    const yr = Math.round(x0 + ((vx - L) / (W - L - R)) * (x1 - x0));
    setHover(yr >= x0 && yr <= x1 ? yr : null);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const dir = (e.key === "ArrowRight") !== (locale === "ar") ? 1 : -1;
    setHover((v) => Math.min(x1, Math.max(x0, (v ?? last.annee) + dir)));
  };

  return (
    <div className="space-y-5" data-testid="fan-explorer">
      <div className="flex flex-wrap gap-2" role="group" aria-label={t.series}>
        {series.map((x) => (
          <button key={x.id} type="button" aria-pressed={x.id === s.id} onClick={() => { setSid(x.id); setHover(null); }} data-testid={`fan-s-${x.id}`}
            className={`rounded-full border px-3 py-1.5 text-sm ${x.id === s.id ? "border-accent bg-accent text-accent-ink" : "border-line hover:bg-surface-2"}`}>
            {t.labels[x.id]}
          </button>
        ))}
      </div>

      <Card className="relative overflow-hidden p-0">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_85%_40%,color-mix(in_oklab,var(--accent)_16%,transparent),transparent_70%)]" />
        <div className="relative flex flex-wrap items-center gap-x-6 gap-y-3 px-5 pt-5 sm:px-6">
          <h2 className="text-lg font-semibold">{t.labels[s.id]}{unit ? <span className="text-ink-2"> ({unit})</span> : null}</h2>
          <Badge variant="calc">{t.estimate}</Badge>
          <label className="ms-auto flex min-w-60 items-center gap-3 text-sm">
            <span className="text-ink-2">{t.horizon}</span>
            <input type="range" min={1} max={maxH} value={h} onChange={(e) => setH(Number(e.target.value))} className="flex-1 accent-[var(--accent)]"
              aria-valuetext={fill(t.horizonValue, { n: h, y: last.annee + h })} data-testid="fan-h" />
            <span className="whitespace-nowrap tabular-nums" data-testid="fan-h-label">{fill(t.horizonValue, { n: h, y: last.annee + h })}</span>
          </label>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} className="relative block h-auto w-full touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-accent" role="img" tabIndex={0}
          aria-label={fill(t.chart, { l: t.labels[s.id], a: shown[0]!.annee, b: last.annee, y: last.annee + h })} data-testid="fan-svg"
          onPointerMove={onMove} onPointerLeave={() => setHover(null)} onKeyDown={onKey} onBlur={() => setHover(null)}>
          <defs>
            <linearGradient id="fan-fade" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="var(--accent)" stopOpacity="1" />
              <stop offset="1" stopColor="var(--accent)" stopOpacity="0.55" />
            </linearGradient>
          </defs>
          {geo.ticks.map((v, i) => (
            <g key={i}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-line" strokeWidth="1" />
              <text x={L - 8} y={y(v)} dominantBaseline="middle" textAnchor="end" className="fill-ink-2 text-[14px] tabular-nums">{n(v, v < 10 ? 1 : 0)}</text>
            </g>
          ))}
          {years.map((yr) => (yr - last.annee) % 2 === 0 ? (
            <text key={yr} x={x(yr)} y={H - 12} textAnchor="middle" className={`text-[14px] tabular-nums ${yr > last.annee ? "fill-accent" : "fill-ink-2"}`}>{yr}</text>
          ) : null)}
          {/* zone estimée */}
          <rect x={x(last.annee)} y={T} width={x(x1) - x(last.annee)} height={H - T - B} fill="var(--accent)" opacity="0.04" />
          <line x1={x(last.annee)} x2={x(last.annee)} y1={T - 6} y2={H - B} className="stroke-ink-2/40" strokeDasharray="3 4" />
          <text x={x(x1) - 6} y={T + 14} textAnchor="end" className="fill-accent text-[13px] font-semibold tracking-[0.3em] opacity-60">{t.stamp}</text>
          <g key={`${s.id}-${h}`} className="motion-safe:animate-[fan-open_.9s_cubic-bezier(.2,.8,.2,1)]" style={{ transformBox: "view-box", transformOrigin: `${x(last.annee)}px ${y(last.valeur)}px` }}>
            <polygon points={band(0, 6)} fill="url(#fan-fade)" opacity="0.14" data-testid="fan-band-95" />
            <polygon points={band(1, 5)} fill="url(#fan-fade)" opacity="0.22" data-testid="fan-band-80" />
            <polygon points={band(2, 4)} fill="url(#fan-fade)" opacity="0.34" data-testid="fan-band-50" />
            {s.fan.samples.map((p, i) => (
              <path key={i} d={line([[last.annee, last.valeur], ...p.slice(0, h).map((v, k) => [last.annee + k + 1, v] as [number, number])])}
                fill="none" stroke="var(--accent)" strokeWidth="0.8" opacity="0.28" />
            ))}
            <path d={medPath} fill="none" stroke="var(--accent)" strokeWidth="2.5" strokeDasharray="7 5" strokeLinecap="round" data-testid="fan-median" />
          </g>
          <path d={pubPath} fill="none" className="stroke-ink" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {shown.map((p) => <circle key={p.annee} cx={x(p.annee)} cy={y(p.valeur)} r="3" className="fill-ink stroke-surface" strokeWidth="2" />)}
          <circle cx={x(last.annee)} cy={y(last.valeur)} r="6" fill="var(--accent)" className="stroke-surface" strokeWidth="2" />
          {hy !== null && (
            <g pointerEvents="none">
              <line x1={x(hy)} x2={x(hy)} y1={T} y2={H - B} stroke="var(--accent)" strokeWidth="1" />
              {hp && <circle cx={x(hy)} cy={y(hp.valeur)} r="5" className="fill-ink stroke-surface" strokeWidth="2" />}
              {hs && <circle cx={x(hy)} cy={y(hs.q[3]!)} r="5" fill="var(--accent)" className="stroke-surface" strokeWidth="2" />}
            </g>
          )}
        </svg>
        <div className="relative flex min-h-16 flex-wrap items-center gap-x-6 gap-y-2 border-t border-line px-5 py-3 text-sm sm:px-6" aria-live="polite" data-testid="fan-readout">
          {hy === null ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2">
              <li className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-5 bg-ink" />{t.published}</li>
              <li className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-5 border-t-2 border-dashed border-accent" />{t.median}</li>
              <li className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-sm bg-accent/35" />{t.band50}</li>
              <li className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-sm bg-accent/20" />{t.band80}</li>
              <li className="flex items-center gap-1.5"><span aria-hidden className="size-3 rounded-sm bg-accent/10" />{t.band95}</li>
              <li className="flex items-center gap-1.5"><span aria-hidden className="h-px w-5 bg-accent/50" />{t.paths}</li>
            </ul>
          ) : (
            <>
              <span className="font-semibold tabular-nums">{hy}</span>
              {hp && <span>{t.published}{colon(locale)} <strong className="tabular-nums">{n(hp.valeur)}</strong>{unit ? ` ${unit}` : ""}</span>}
              {hs && <span><Badge variant="calc">{t.estimate}</Badge> {t.central} <strong className="tabular-nums">{n(hs.q[3])}</strong>
                <span className="text-ink-2"> · {t.band80}{colon(locale)} {n(hs.q[1])} – {n(hs.q[5])}{unit ? ` ${unit}` : ""}</span></span>}
            </>
          )}
        </div>
      </Card>

      <section aria-labelledby="fan-scen">
        <h2 id="fan-scen" className="mb-3 text-lg font-semibold">{fill(t.scenarios, { y: end.annee })} <Badge variant="calc">{t.estimate}</Badge></h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {scen.map((c) => (
            <Card key={c.key} className={`p-4 ${c.key === "central" ? "ring-1 ring-accent/50" : ""}`} data-testid={`fan-scen-${c.key}`}>
              <p className="text-sm font-medium text-ink-2">{c.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{n(c.v)}{unit ? <span className="text-base text-ink-2"> {unit}</span> : null}</p>
              <p className="mt-1 text-xs text-ink-2">{c.sub}</p>
              <p className="mt-2 text-xs">{fill(t.perYear, { g: n(cagr(last.valeur, c.v, h), 1), b: last.annee })}</p>
            </Card>
          ))}
        </div>
        <p className="mt-3 text-sm">{fill(t.last, { y: last.annee })}{colon(locale)} <strong className="tabular-nums">{n(last.valeur)}</strong>{unit ? ` ${unit}` : ""}</p>
        <SourceLink locale={locale} sourceId={s.sourceId} url={pageUrl(last.url, last.page)} page={last.page} />
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4" data-testid="fan-check">
          <h2 className="mb-2 font-semibold">{t.check}</h2>
          <p className="text-sm">{bt ? fill(t.checkText, { i: bt.inside80, n: bt.checks, p: n((bt.inside80 / bt.checks) * 100, 0), m: n(bt.mape, 1) }) : t.checkNone}</p>
        </Card>
        <Card className="p-4">
          <h2 className="mb-2 font-semibold">{t.method}</h2>
          <p className="text-sm text-ink-2">{fill(t.methodText, { g: s.fan.growths, a: s.fan.from, b: s.fan.to })}</p>
        </Card>
      </div>

      <ChartTable summary={t.table} caption={fill(t.tableCaption, { l: t.labels[s.id] })} exportLabel={d.exportLabel} filename={`projection-${s.id}`}
        columns={[{ label: t.year }, { label: t.published, numeric: true }, { label: `${t.estimate} ${t.q.p10}`, numeric: true }, { label: `${t.estimate} ${t.q.p50}`, numeric: true },
          { label: `${t.estimate} ${t.q.p90}`, numeric: true }, { label: `${t.estimate} ${t.q.p2}`, numeric: true }, { label: `${t.estimate} ${t.q.p97}`, numeric: true }]}
        rows={[
          ...shown.map((p) => [{ raw: p.annee, text: String(p.annee) }, { raw: p.valeur, text: n(p.valeur) }, { raw: null, text: "" }, { raw: null, text: "" }, { raw: null, text: "" }, { raw: null, text: "" }, { raw: null, text: "" }]),
          ...steps.map((st) => [{ raw: st.annee, text: String(st.annee) }, { raw: null, text: "" }, ...[1, 3, 5, 0, 6].map((i) => ({ raw: st.q[i]!, text: n(st.q[i]) }))]),
        ]} />
    </div>
  );
}
