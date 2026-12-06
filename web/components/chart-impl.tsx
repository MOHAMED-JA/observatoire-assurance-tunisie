"use client";

import { useEffect, useRef } from "react";
import * as echarts from "echarts/core";
import { BarChart, LineChart } from "echarts/charts";
import { AriaComponent, GridComponent, LegendComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import type { ChartProps } from "./chart";

echarts.use([BarChart, LineChart, GridComponent, TooltipComponent, LegendComponent, AriaComponent, SVGRenderer]);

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
    const nf = new Intl.NumberFormat(locale === "ar" ? "ar-TN-u-nu-latn" : "fr-FR",
      { minimumFractionDigits: digits, maximumFractionDigits: digits });
    const axisNf = new Intl.NumberFormat(locale === "ar" ? "ar-TN-u-nu-latn" : "fr-FR", { maximumFractionDigits: digits });
    const fmt = (v: unknown) => (typeof v === "number" ? `${nf.format(v)}${unit ? ` ${unit}` : ""}` : "—");

    const render = () => {
      const th = readTheme();
      const horizontal = kind === "hbar";
      const isBar = kind !== "line";
      const lastStack = new Map<string, number>();
      series.forEach((s, i) => { if (s.stack) lastStack.set(s.stack, i); });
      const valueAxis = {
        type: "value" as const,
        axisLabel: { color: th.ink2, formatter: (v: number) => axisNf.format(v) },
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
        grid: { left: 8, right: 16, top: series.length > 1 ? 40 : 16, bottom: 8, containLabel: true },
        legend: series.length > 1
          ? { top: 0, left: 0, icon: "roundRect", itemWidth: 12, itemHeight: 12, textStyle: { color: th.ink2 } }
          : undefined,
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
    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    const mo = new MutationObserver(render);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", render);
    return () => { ro.disconnect(); mo.disconnect(); mq.removeEventListener("change", render); chart.dispose(); };
  }, [kind, categories, xType, series, digits, unit, locale, ariaLabel]);

  return <div ref={ref} dir="ltr" style={{ height }} className="w-full" role="img" aria-label={ariaLabel} />;
}
