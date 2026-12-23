"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ImageDown, SlidersHorizontal, X } from "lucide-react";
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { AriaComponent, GridComponent, MarkLineComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import type { ChartProps } from "./chart";
import { colon, numberFormat, withUnit, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { cn, slugify } from "@/lib/utils";
import { focusable, focusServerSnapshot, focusSnapshot, sameFocus, setFocus, subscribeFocus } from "@/lib/chart-focus";
import { guessSeries } from "@/lib/chart-guess";
import { arrowFrom, chartPoints, layoutNotes, NOTE_LINE, readNotes, writeNotes, type ChartNote, type NoteBox } from "@/lib/chart-notes";
import { fill } from "@/lib/i18n-plus";
import { getToolsDict } from "@/lib/i18n-tools";

const ChartTools = dynamic(() => import("./chart-tools"), { ssr: false });
const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";
const NOTE_FONT = `12px ${FONT}`;
const FAINT = 0.22;
let probe: CanvasRenderingContext2D | null = null;
const measure = (s: string) => { probe ??= document.createElement("canvas").getContext("2d"); if (!probe) return s.length * 7; probe.font = NOTE_FONT; return probe.measureText(s).width; };

echarts.use([BarChart, LineChart, GridComponent, TooltipComponent, AriaComponent, MarkLineComponent, SVGRenderer]);

function readTheme() {
  const s = getComputedStyle(document.documentElement);
  const v = (n: string) => s.getPropertyValue(n).trim();
  return {
    surface: v("--surface"), ink: v("--ink"), ink2: v("--ink-2"), grid: v("--grid"), axis: v("--axis"), accent: v("--accent"),
    series: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => v(`--series-${i}`)),
  };
}

/** Pastille de légende : pleine, ou hachurée comme les barres d'une série de référence. */
const swatch = (color: string, hatched?: boolean) => (hatched
  ? { border: `1.5px solid ${color}`, background: `repeating-linear-gradient(-45deg, ${color} 0 1.5px, var(--surface) 1.5px 4px)` }
  : { background: color });

export default function ChartImpl({ kind, categories, xType = "category", series, digits = 1, unit, locale,
  height = 280, ariaLabel, marks }: ChartProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inst = useRef<echarts.ECharts | null>(null);
  const redraw = useRef<() => void>(() => {});
  const id = useId();
  const tools = getToolsDict(locale);
  const [open, setOpen] = useState(false);
  const [boxes, setBoxes] = useState<NoteBox[]>([]);
  const [picked, setPicked] = useState(0);
  const [saved, setSaved] = useState(true);
  const focus = useSyncExternalStore(subscribeFocus, focusSnapshot, focusServerSnapshot);
  const names = useMemo(() => focusable(kind, categories, series), [kind, categories, series]);
  const active = focus !== null ? names.find((n) => sameFocus(focus, n)) ?? null : null;
  const points = useMemo(() => chartPoints(series, categories), [series, categories]);
  const guess = useMemo(() => guessSeries(kind, categories, series), [kind, categories, series]);
  // les notes suivent ce que montre le graphique : mêmes page, titre, séries et unité
  const noteId = `${ariaLabel}|${unit ?? ""}|${series.map((s) => s.name).join("|")}`;
  const [notes, setNotes] = useState<ChartNote[]>([]);
  useEffect(() => { setNotes(readNotes(noteId)); setPicked(Math.max(0, points.length - 1)); }, [noteId, points.length]);
  const live = useRef({ active, notes, points, open });
  live.current = { active, notes, points, open };
  useEffect(() => { redraw.current(); }, [active, notes]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: "svg" });
    inst.current = chart;
    const nf = numberFormat(locale,
      { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const axisNf = numberFormat(locale, { maximumFractionDigits: digits });
    const fmt = (v: unknown) => (typeof v === "number" ? withUnit(nf.format(v), unit, locale) : "—");

    const render = () => {
      const th = readTheme();
      const horizontal = kind === "hbar";
      const isBar = kind !== "line";
      const lastStack = new Map<string, number>();
      series.forEach((s, i) => { if (s.stack) lastStack.set(s.stack, i); });
      // nombre de graduations selon la place disponible (sur téléphone, les étiquettes ne se chevauchent pas)
      const room = el.clientWidth * (horizontal ? 0.55 : 1);
      const valueAxis = {
        type: "value" as const,
        splitNumber: horizontal ? Math.max(2, Math.min(5, Math.floor(room / 70))) : 5,
        axisLabel: { color: th.ink2, formatter: (v: number) => axisNf.format(v), hideOverlap: true },
        splitLine: { lineStyle: { color: th.grid } },
        axisLine: { show: false },
        scale: kind === "line",
      };
      const catAxis = {
        type: xType,
        data: xType === "category" ? categories : undefined,
        axisLabel: { color: th.ink2, hideOverlap: true },
        axisLine: { lineStyle: { color: th.axis } },
        axisTick: { show: false },
        inverse: horizontal,
        boundaryGap: isBar,
      };
      chart.setOption({
        backgroundColor: "transparent",
        animation: false,
        aria: { enabled: true, label: { description: ariaLabel } },
        textStyle: { fontFamily: "system-ui, -apple-system, 'Segoe UI', sans-serif", color: th.ink },
        // la légende est rendue en HTML au-dessus du graphique : elle passe à la ligne sans recouvrir le tracé
        grid: { left: 8, right: 16, top: marks?.length ? 28 : 16, bottom: 8, containLabel: true },
        tooltip: {
          trigger: "axis",
          axisPointer: { type: isBar ? "shadow" : "line", lineStyle: { color: th.axis } },
          valueFormatter: fmt,
          backgroundColor: th.surface,
          borderColor: th.grid,
          textStyle: { color: th.ink },
          confine: true,
        },
        xAxis: horizontal ? valueAxis : catAxis,
        yAxis: horizontal ? catAxis : valueAxis,
        series: series.map((s, i) => {
          const on = live.current.active;
          const rows = on !== null && horizontal && !!categories?.includes(on);
          const opacity = on !== null && !rows && s.name !== on ? FAINT : 1;
          const color = (s.color && getComputedStyle(el).getPropertyValue(s.color).trim()) || th.series[(s.slot ?? i) % 8];
          const top = !s.stack || lastStack.get(s.stack) === i;
          // frise des textes réglementaires : une ligne verticale par année, portée par la première série
          const markLine = i === 0 && marks?.length && !horizontal ? {
            symbol: "none", silent: false, animation: false,
            lineStyle: { type: "dashed" as const, color: th.accent, width: 1, opacity: 0.8 },
            label: { show: true, position: "end" as const, color: th.accent, fontSize: 11, formatter: (p: { data?: { n?: number } }) => `§${p.data?.n ?? ""}` },
            tooltip: { show: true, formatter: (p: { name?: string }) => p.name ?? "" },
            data: marks.map((m) => ({ xAxis: m.x, name: m.label, n: m.n })),
          } : undefined;
          return isBar
            ? {
                type: "bar", name: s.name, stack: s.stack, barMaxWidth: 28, markLine,
                data: rows ? (s.data as (number | null)[]).map((v, j) => ({ value: v, itemStyle: { opacity: categories![j] === on ? 1 : FAINT } })) : s.data,
                itemStyle: {
                  ...(s.hatched
                    ? { color: th.surface, borderColor: color, borderWidth: 1.5, decal: { symbol: "rect", color, dashArrayX: [1, 0], dashArrayY: [2, 5], rotation: -Math.PI / 4 } }
                    : { color, borderColor: th.surface, borderWidth: s.stack ? 1 : 0 }),
                  opacity, borderRadius: top ? (horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]) : 0,
                },
                emphasis: { focus: "series" },
              }
            : {
                type: "line", name: s.name, data: s.data, step: s.step ? "end" : undefined, markLine,
                showSymbol: s.data.length < 40, symbolSize: 8, connectNulls: false,
                lineStyle: { width: on === s.name ? 4 : 2, color, opacity }, itemStyle: { opacity, color, borderColor: th.surface, borderWidth: 2 },
              };
        }),
      }, true);
      place();
    };
    const pixel = (p: { x: string; at: number }) => {
      const v = kind === "hbar" ? [p.at, p.x] : [p.x, p.at];
      const q = chart.convertToPixel({ xAxisIndex: 0, yAxisIndex: 0 }, v) as unknown as number[] | undefined;
      return q && q.every(Number.isFinite) ? { px: q[0]!, py: q[1]! } : null;
    };
    const place = () => {
      const { notes: list, points: pts } = live.current;
      if (!list.length) { setBoxes((b) => (b.length ? [] : b)); return; }
      setBoxes(layoutNotes(list.flatMap((n) => {
        const p = pts.find((q) => q.x === n.x && q.series === n.series);
        const at = p && pixel(p);
        return at ? [{ ...at, text: n.text }] : [];
      }), el.clientWidth, height, measure));
    };
    redraw.current = render;
    chart.getZr().on("click", (e) => {
      const { open: noting, points: pts } = live.current;
      if (noting) {
        let best = -1, gap = Infinity;
        pts.forEach((p, i) => { const q = pixel(p); if (!q) return; const d = Math.hypot(q.px - e.offsetX, q.py - e.offsetY); if (d < gap) { gap = d; best = i; } });
        if (best >= 0) setPicked(best);
      } else if (kind === "hbar" && names.length && names[0] !== series[0]?.name) {
        const row = categories?.[Math.round(chart.convertFromPixel({ yAxisIndex: 0 }, e.offsetY) as unknown as number)];
        if (row && names.includes(row)) setFocus(row);
      }
    });
    chart.on("click", (p) => { if (!live.current.open && p.componentType === "series" && p.seriesName && names.includes(p.seriesName)) setFocus(p.seriesName); });

    render();
    let lastW = el.clientWidth;
    const ro = new ResizeObserver(() => {
      chart.resize();
      place();
      if (Math.abs(el.clientWidth - lastW) > 40) { lastW = el.clientWidth; render(); }
    });
    ro.observe(el);
    const mo = new MutationObserver(render);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-contrast", "data-cosmos"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", render);
    return () => { ro.disconnect(); mo.disconnect(); mq.removeEventListener("change", render); chart.dispose(); inst.current = null; };
  }, [kind, categories, xType, series, digits, unit, locale, ariaLabel, marks, height, names]);

  const png = () => { if (inst.current && ref.current) void exportPng(inst.current, ref.current, ariaLabel, series, locale, boxes); };
  const keep = (n: ChartNote[]) => { setNotes(n); setSaved(writeNotes(noteId, n)); };
  const small = "no-print inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-line bg-surface px-2 text-xs text-ink-2 transition hover:border-accent hover:bg-accent-soft hover:text-ink active:scale-[0.96] cursor-pointer";
  return (
    <div className="group relative">
      {/* Barre au-dessus du graphique : la légende à gauche, le bouton PNG à droite, jamais par-dessus les barres. */}
      <div className="mb-2 flex items-start justify-between gap-3">
        {series.length > 1 ? (
          <ul className="flex min-w-0 flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-2" aria-hidden>
            {series.map((s, i) => (
              <li key={s.name} className={cn("flex min-w-0 items-center gap-2", active === s.name && "font-semibold text-ink")}>
                <span className={cn("size-3 shrink-0 rounded-[3px]", active && names.includes(s.name) && active !== s.name && "opacity-30")} style={swatch(s.color ? `var(${s.color})` : `var(--series-${((s.slot ?? i) % 8) + 1})`, s.hatched)} />
                <span className="min-w-0">{s.name}</span>
              </li>
            ))}
          </ul>
        ) : <span />}
        <span className="flex shrink-0 gap-1.5">
        {(names.length > 0 || points.length > 0) && (
          <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={open ? id : undefined} data-testid="chart-tools-open"
            aria-label={`${tools.open}${colon(locale)} ${ariaLabel}`} className={cn(small, open && "border-accent bg-accent-soft text-ink")}>
            <SlidersHorizontal size={14} aria-hidden />{tools.open}
          </button>
        )}
        <button type="button" onClick={png} data-testid="export-png" title={getDict(locale).ui.downloadPng}
          aria-label={`${getDict(locale).ui.downloadPng}${colon(locale)} ${ariaLabel}`}
          className={small}>
          <ImageDown size={14} aria-hidden />PNG
        </button>
        </span>
      </div>
      {active && (
        <button type="button" onClick={() => setFocus(null)} aria-label={`${fill(tools.focusOn, { n: active })}. ${fill(tools.focusClear, { n: active })}`} data-testid="chart-focus"
          className="no-print mb-2 inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-ink">
          {fill(tools.focusOn, { n: active })}<X size={13} aria-hidden />
        </button>
      )}
      <div className="relative">
        <div ref={ref} dir="ltr" style={{ height }} className="w-full" role="img" aria-label={ariaLabel} />
        {boxes.length > 0 && (
          <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" direction="ltr" aria-hidden data-testid="chart-notes">
            {boxes.map((b, i) => {
              const a = arrowFrom(b);
              return (
                <g key={i}>
                  <line x1={a.x} y1={a.y} x2={b.px} y2={b.py} stroke="var(--ink)" strokeWidth="1.5" />
                  <circle cx={b.px} cy={b.py} r="4" fill="var(--ink)" stroke="var(--surface)" strokeWidth="1.5" />
                  <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="7" fill="var(--surface)" stroke="var(--ink)" strokeWidth="1.5" />
                  {b.lines.map((l, j) => <text key={j} x={b.x + b.w / 2} y={b.y + 17 + j * NOTE_LINE} textAnchor="middle" fill="var(--ink)" style={{ font: NOTE_FONT }}>{l}</text>)}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {open && <ChartTools id={id} locale={locale} title={ariaLabel} names={names} focus={active} points={points} notes={notes} saved={saved} onNotes={keep}
        picked={Math.min(picked, Math.max(0, points.length - 1))} onPick={setPicked} guess={guess} unit={unit} digits={digits} time={xType === "time"} />}
    </div>
  );
}

/** Image PNG du graphique (double résolution) avec son titre, sa légende et la mention de la source. */
async function exportPng(chart: echarts.ECharts, el: HTMLElement, title: string, series: ChartProps["series"], locale: SiteLocale, notes: NoteBox[] = []) {
  const th = readTheme();
  const w = el.clientWidth, h = el.clientHeight, scale = 2, pad = 16;
  const svg = (chart as unknown as { renderToSVGString: () => string }).renderToSVGString();
  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  await new Promise<void>((ok, ko) => { img.onload = () => ok(); img.onerror = () => ko(new Error("svg")); img.src = url; });
  const font = FONT;
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = `13px ${font}`;
  // légende sur plusieurs lignes si nécessaire
  const items = series.length > 1 ? series.map((s, i) => ({
    name: s.name, hatched: s.hatched, color: (s.color && getComputedStyle(el).getPropertyValue(s.color).trim()) || (th.series[(s.slot ?? i) % 8] ?? th.ink),
  })) : [];
  const rows: { name: string; color: string; hatched?: boolean; x: number }[][] = [];
  let x = 0;
  for (const it of items) {
    const iw = 18 + probe.measureText(it.name).width + 16;
    if (!rows.length || x + iw > w) { rows.push([]); x = 0; }
    rows.at(-1)!.push({ ...it, x });
    x += iw;
  }
  const top = pad + 22 + rows.length * 20 + (rows.length ? 6 : 0);
  const H = top + h + 28;
  const c = document.createElement("canvas");
  c.width = (w + pad * 2) * scale; c.height = H * scale;
  const g = c.getContext("2d")!;
  g.scale(scale, scale);
  g.fillStyle = th.surface || "#fff"; g.fillRect(0, 0, w + pad * 2, H);
  g.fillStyle = th.ink; g.font = `600 15px ${font}`; g.textBaseline = "top";
  g.direction = locale === "ar" ? "rtl" : "ltr";
  g.textAlign = locale === "ar" ? "right" : "left";
  const tx = locale === "ar" ? w + pad : pad;
  g.fillText(title, tx, pad, w);
  g.direction = "ltr"; g.textAlign = "left";
  g.font = `13px ${font}`;
  rows.forEach((r, ri) => r.forEach((it) => {
    const y = pad + 26 + ri * 20;
    g.fillStyle = it.color; g.fillRect(pad + it.x, y + 2, 12, 12);
    if (it.hatched) {
      g.fillStyle = th.surface;
      for (const k of [2, 6]) g.fillRect(pad + it.x + 1.5, y + 2 + k, 9, 2);
    }
    g.fillStyle = th.ink2; g.fillText(it.name, pad + it.x + 18, y + 1);
  }));
  g.drawImage(img, pad, top, w, h);
  g.save(); g.translate(pad, top); g.lineWidth = 1.5; g.strokeStyle = th.ink;
  for (const b of notes) {
    const a = arrowFrom(b);
    g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.px, b.py); g.stroke();
    g.fillStyle = th.ink; g.beginPath(); g.arc(b.px, b.py, 4, 0, Math.PI * 2); g.fill();
    g.fillStyle = th.surface; g.beginPath(); g.roundRect(b.x, b.y, b.w, b.h, 7); g.fill(); g.stroke();
    g.fillStyle = th.ink; g.font = NOTE_FONT; g.textAlign = "center"; g.textBaseline = "alphabetic";
    b.lines.forEach((l, j) => g.fillText(l, b.x + b.w / 2, b.y + 17 + j * NOTE_LINE));
  }
  g.restore();
  URL.revokeObjectURL(url);
  g.fillStyle = th.ink2; g.font = `11px ${font}`;
  g.fillText(`${locale === "en" ? getDict(locale).site : "Observatoire Assurance Tunisie"} · ${window.location.host}${window.location.pathname}`, pad, top + h + 10, w);
  c.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${slugify(title) || "graphique"}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, "image/png");
}
