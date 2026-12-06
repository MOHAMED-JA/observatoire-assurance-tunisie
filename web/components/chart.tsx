"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/lib/format";

export interface ChartSeries {
  name: string;
  data: (number | null)[] | [string, number][];
  /** Rang dans la palette catégorielle (fixe par entité, jamais par rang). */
  slot?: number;
  step?: boolean;
  stack?: string;
}

export interface ChartProps {
  kind: "line" | "bar" | "hbar";
  categories?: string[];
  xType?: "category" | "time";
  series: ChartSeries[];
  digits?: number;
  unit?: string;
  locale: Locale;
  height?: number;
  ariaLabel: string;
}

const ChartImpl = dynamic(() => import("./chart-impl"), {
  ssr: false,
  loading: () => <div className="h-[280px] w-full animate-pulse rounded-lg bg-surface-2" aria-hidden />,
});

/** Graphique ECharts chargé côté client ; la vue tableau associée est rendue dans le HTML statique. */
export function Chart(props: ChartProps) {
  return <ChartImpl {...props} />;
}
