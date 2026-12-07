"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { AriaComponent, GridComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import type { ChartProps } from "./chart";
import { numberFormat } from "@/lib/format";

echarts.use([BarChart, LineChart, GridComponent, TooltipComponent, AriaComponent, SVGRenderer]);

function readTheme() {
  const s = getComputedStyle(document.documentElement);
  const v = (n: string) => s.getPropertyValue(n).trim();
  return {
    surface: v("--surface"), ink: v("--ink"), ink2: v("--ink-2"), grid: v("--grid"), axis: v("--axis"),
    series: [1, 2, 3, 4, 5, 6, 7, 8].map((i) => v(`--series-${i}`)),
  };
}

export default function ChartImpl({ kind, categories, xType = "category", series, digits = 1, unit, locale,
  height = 280, ariaLabel }: ChartProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: "svg" });
    const nf = numberFormat(locale,
      { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const axisNf = numberFormat(locale, { maximumFractionDigits: digits });
    const fmt = (v: unknown) => (typeof v === "number" ? `${nf.format(v)}${unit ? ` ${unit}` : ""}` : "—");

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
        grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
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
          const color = th.series[(s.slot ?? i) % 8];
          const top = !s.stack || lastStack.get(s.stack) === i;
          return isBar
            ? {
                type: "bar", name: s.name, data: s.data, stack: s.stack, barMaxWidth: 28,
                itemStyle: {
                  color, borderColor: th.surface, borderWidth: s.stack ? 1 : 0,
                  borderRadius: top ? (horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]) : 0,
                },
                emphasis: { focus: "series" },
              }
            : {
                type: "line", name: s.name, data: s.data, step: s.step ? "end" : undefined,
                showSymbol: s.data.length < 40, symbolSize: 8, connectNulls: false,
                lineStyle: { width: 2, color }, itemStyle: { color, borderColor: th.surface, borderWidth: 2 },
              };
        }),
      }, true);
    };

    render();
    let lastW = el.clientWidth;
    const ro = new ResizeObserver(() => {
      chart.resize();
      if (Math.abs(el.clientWidth - lastW) > 40) { lastW = el.clientWidth; render(); }
    });
    ro.observe(el);
    const mo = new MutationObserver(render);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", render);
    return () => { ro.disconnect(); mo.disconnect(); mq.removeEventListener("change", render); chart.dispose(); };
  }, [kind, categories, xType, series, digits, unit, locale, ariaLabel]);

  return (
    <div>
      {series.length > 1 && (
        <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-ink-2" aria-hidden>
          {series.map((s, i) => (
            <li key={s.name} className="flex min-w-0 items-center gap-2">
              <span className="size-3 shrink-0 rounded-[3px]" style={{ background: `var(--series-${((s.slot ?? i) % 8) + 1})` }} />
              <span className="min-w-0">{s.name}</span>
            </li>
          ))}
        </ul>
      )}
      <div ref={ref} dir="ltr" style={{ height }} className="w-full" role="img" aria-label={ariaLabel} />
    </div>
  );
}
