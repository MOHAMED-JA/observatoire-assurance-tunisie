"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from "lucide-react";
import type { Locale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getLot4Dict } from "@/lib/i18n-lot4";
import type { Slide } from "@/lib/slides";
import { useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";
import { SlideContent } from "./slide-view";

/** Mode présentation : diapositives en 16:9 (4:5 sur téléphone), plein écran, clavier, glissement du doigt.
 *  Le numéro de la diapositive est gardé dans l'adresse (?diapo=3) pour reprendre là où l'on s'est arrêté. */
export function Presentation({ slides, locale }: { slides: Slide[]; locale: Locale }) {
  const t = getLot4Dict(locale).deck;
  const n = slides.length;
  const [num, setNum] = useUrlState<number>("diapo", 1, (r) => { const v = Number(r); return Number.isInteger(v) && v >= 1 && v <= n ? v : undefined; });
  const i = Math.min(Math.max(num, 1), n) - 1;
  const frame = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const rtl = locale === "ar";

  const go = useCallback((k: number) => setNum(Math.min(Math.max(k, 0), n - 1) + 1), [n, setNum]);
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void frame.current?.requestFullscreen?.().catch(() => undefined);
  }, []);

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === frame.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const fwd = rtl ? "ArrowLeft" : "ArrowRight", back = rtl ? "ArrowRight" : "ArrowLeft";
      if (e.key === fwd || e.key === "PageDown" || (e.key === " " && !e.shiftKey)) { e.preventDefault(); go(i + 1); }
      else if (e.key === back || e.key === "PageUp" || (e.key === " " && e.shiftKey)) { e.preventDefault(); go(i - 1); }
      else if (e.key === "Home") { e.preventDefault(); go(0); }
      else if (e.key === "End") { e.preventDefault(); go(n - 1); }
      else if (e.key === "f" || e.key === "F") { e.preventDefault(); toggleFull(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, n, go, rtl, toggleFull]);

  // glissement horizontal du doigt (téléphone, tablette)
  const start = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: React.PointerEvent) => { if (e.pointerType !== "mouse") start.current = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: React.PointerEvent) => {
    const s = start.current; start.current = null;
    if (!s) return;
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy)) return;
    go(i + ((dx < 0) !== rtl ? 1 : -1));
  };

  const slide = slides[i]!;
  const Prev = rtl ? ChevronRight : ChevronLeft, Next = rtl ? ChevronLeft : ChevronRight;
  const btn = "grid size-11 place-items-center rounded-full text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer disabled:cursor-default";
  return (
    <div ref={frame} data-testid="deck" data-full={full}
      className={cn("@container relative flex flex-col overflow-hidden bg-surface",
        full ? "h-dvh w-screen" : "h-[min(82dvh,760px)] min-h-[520px] w-full rounded-3xl border border-line shadow-[0_24px_60px_-30px_rgba(11,22,48,0.35)] sm:h-auto sm:min-h-0 sm:aspect-video")}
      onPointerDown={onDown} onPointerUp={onUp} aria-roledescription="carrousel" role="region" aria-label={t.title}>
      {/* barre de progression */}
      <div className="h-1 w-full bg-surface-2" aria-hidden>
        <div className="h-full bg-accent transition-[width] duration-500 ease-[var(--ease-apple)] motion-reduce:transition-none" style={{ width: `${((i + 1) / n) * 100}%` }} />
      </div>
      <div key={slide.id} className="slide-in min-h-0 flex-1 overflow-hidden px-[5cqw] pb-[2cqw] pt-[4cqw]"
        role="group" aria-roledescription="diapositive" aria-label={fill(t.counter, { i: i + 1, n })} data-testid={`slide-${slide.id}`}>
        <SlideContent slide={slide} locale={locale} />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-3 py-1.5">
        <div className="flex items-center gap-1">
          <button type="button" className={btn} onClick={() => go(i - 1)} disabled={i === 0} aria-label={t.prev} data-testid="deck-prev"><Prev size={20} aria-hidden /></button>
          <button type="button" className={btn} onClick={() => go(i + 1)} disabled={i === n - 1} aria-label={t.next} data-testid="deck-next"><Next size={20} aria-hidden /></button>
        </div>
        <ol className="hidden items-center gap-1.5 sm:flex" aria-label={t.title}>
          {slides.map((s, k) => (
            <li key={s.id}>
              <button type="button" onClick={() => go(k)} aria-label={fill(t.counter, { i: k + 1, n })} aria-current={k === i ? "step" : undefined}
                className={cn("block h-2 rounded-full transition-all duration-300 cursor-pointer motion-reduce:transition-none",
                  k === i ? "w-6 bg-accent" : "w-2 bg-ink-2/30 hover:bg-ink-2/60")} />
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-2">
          <span className="tabular text-xs text-ink-2" dir="ltr" aria-live="polite" data-testid="deck-counter">{i + 1} / {n}</span>
          <button type="button" className={btn} onClick={toggleFull} aria-label={full ? t.exitFull : t.full} title={full ? t.exitFull : t.full} data-testid="deck-full">
            {full ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
          </button>
        </div>
      </div>
    </div>
  );
}
