"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/format";
import { useFriseMarks } from "./frise";
import { trendSentence } from "@/lib/trend";

export interface ChartSeries {
  name: string;
  data: (number | null)[] | [string, number][];
  /** Rang dans la palette catégorielle (fixe par entité, jamais par rang). */
  slot?: number;
  /** Couleur propre (variable CSS, ex. « --brand ») : prioritaire sur la palette ; lue sur l'élément du graphique. */
  color?: string;
  /** Série de référence : barres hachurées, reconnaissables sans la couleur. */
  hatched?: boolean;
  step?: boolean;
  stack?: string;
  /** Estimation de l'observatoire (prévision) : tracée, mais ignorée par la phrase de tendance. */
  estimate?: boolean;
}

export interface ChartProps {
  kind: "line" | "bar" | "hbar";
  categories?: string[];
  xType?: "category" | "time";
  series: ChartSeries[];
  digits?: number;
  unit?: string;
  locale: SiteLocale;
  height?: number;
  ariaLabel: string;
  /** Repères verticaux (frise des textes réglementaires), posés par `Chart` sur une page qui en a une. */
  marks?: { x: string; n: number; label: string }[];
  /** Phrase de tendance sous le graphique (séries dans le temps) ; `false` pour la masquer. */
  trend?: boolean;
}

function Placeholder({ height }: { height: number }) {
  return <div style={{ height }} className="w-full animate-pulse rounded-lg bg-surface-2" aria-hidden />;
}

const ChartImpl = dynamic(() => import("./chart-impl"), { ssr: false, loading: () => <Placeholder height={280} /> });

// File d'attente commune : un seul graphique est créé par créneau libre du navigateur, pour ne jamais
// enchaîner plusieurs longues tâches (réactivité sur mobile).
const queue: (() => void)[] = [];
let busy = false;
function pump() {
  if (busy) return;
  const next = queue.shift();
  if (!next) return;
  busy = true;
  const ric = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 16));
  ric(() => { next(); window.setTimeout(() => { busy = false; pump(); }, 0); }, { timeout: 2000 });
}
function enqueue(task: () => void): () => void {
  queue.push(task);
  pump();
  return () => { const i = queue.indexOf(task); if (i >= 0) queue.splice(i, 1); };
}

/**
 * Graphique ECharts chargé côté client ; la vue tableau associée est rendue dans le HTML statique.
 * ECharts (≈ 180 Ko compressés) n'est téléchargé que lorsqu'un graphique entre à l'écran, et les
 * graphiques sont créés l'un après l'autre : le texte et les chiffres de la page s'affichent d'abord.
 */
const NO_CATEGORIES: string[] = [];

export function Chart(props: ChartProps) {
  const height = props.height ?? 280;
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || ready) return;
    let cancel: (() => void) | undefined;
    const start = () => { cancel = enqueue(() => setReady(true)); };
    if (!("IntersectionObserver" in window)) { start(); return () => cancel?.(); }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
    }, { rootMargin: "100px" });
    io.observe(el);
    return () => { io.disconnect(); cancel?.(); };
  }, [ready]);

  // axe des exercices (années) : la frise de la page, si elle est affichée, y ajoute ses repères
  const years = props.kind !== "hbar" && (props.xType ?? "category") === "category" && !!props.categories?.length
    && props.categories.every((c) => /^\d{4}$/.test(c));
  const marks = useFriseMarks(years ? props.categories! : NO_CATEGORIES, props.locale);
  const withMarks = marks?.length ? { ...props, marks, ariaLabel: `${props.ariaLabel}. ${marks.map((m) => m.label).join(props.locale === "en" ? "; " : " ; ")}` } : props;
  // phrase calculée sur les seuls points tracés : présente dès le HTML statique, lue par les lecteurs d'écran
  const sentence = props.trend === false ? null : trendSentence(props);
  return (
    <div ref={ref}>
      {ready ? <ChartImpl {...withMarks} /> : <Placeholder height={height} />}
      {sentence && <p className="mt-2 text-sm leading-relaxed text-ink-2" data-testid="chart-trend">{sentence}</p>}
    </div>
  );
}
