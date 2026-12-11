"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { Locale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getLot4Dict } from "@/lib/i18n-lot4";
import type { Slide } from "@/lib/slides";
import { cn } from "@/lib/utils";
import { Chart } from "./chart";

function StepText({ slide }: { slide: Slide }) {
  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent">{slide.kicker}</p>
      <h2 className="mt-2 font-display text-2xl font-semibold leading-tight text-balance sm:text-3xl">{slide.title}</h2>
      {slide.big && <p className="mt-4 font-display text-5xl font-semibold leading-none tabular tracking-tight">{slide.big}</p>}
      {slide.bigNote && <p className="mt-2 font-medium text-ink-2">{slide.bigNote}</p>}
      {slide.text && <p className="mt-4 leading-relaxed text-ink-2">{slide.text}</p>}
      {slide.links && slide.links.length > 0 && (
        <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {slide.links.map((l) => (
            <a key={l.href} href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener"
              className="inline-flex items-center gap-1 text-accent hover:underline">{l.label}{l.href.startsWith("http") && <ExternalLink size={12} aria-hidden />}</a>
          ))}
        </p>
      )}
    </>
  );
}

function StepChart({ slide, locale, height }: { slide: Slide; locale: Locale; height: number }) {
  if (!slide.chart) return null;
  return <Chart kind={slide.chart.kind} locale={locale} categories={slide.chart.categories} series={slide.chart.series}
    unit={slide.chart.unit} digits={slide.chart.digits} height={height} ariaLabel={slide.title} />;
}

/** Récit défilant : sur grand écran, le graphique reste fixe à côté du texte et change quand une étape passe au
 *  milieu de l'écran ; sur téléphone, chaque étape porte son propre graphique sous le texte. */
export function Story({ slides, locale }: { slides: Slide[]; locale: Locale }) {
  const t = getLot4Dict(locale).story;
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLElement | null)[]>([]);
  useEffect(() => {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
    }, { rootMargin: "-45% 0px -45% 0px" });
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [slides]);
  // Le graphique fixe montre celui de l'étape active, ou à défaut le dernier graphique rencontré.
  let shown = -1;
  for (let k = active; k >= 0; k--) if (slides[k]?.chart) { shown = k; break; }
  if (shown < 0) shown = slides.findIndex((s) => s.chart);
  const cur = shown >= 0 ? slides[shown] : undefined;
  const n = slides.length;
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10" data-testid="story">
      <ol className="space-y-6 lg:space-y-0">
        {slides.map((s, k) => (
          <li key={s.id} ref={(el) => { refs.current[k] = el; }} data-step={k} data-testid={`story-step-${s.id}`}
            aria-current={k === active ? "step" : undefined}
            className="lg:flex lg:min-h-[80vh] lg:items-center">
            <section aria-label={fill(t.step, { i: k + 1, n })}
              className={cn("w-full rounded-3xl border bg-surface p-6 transition-[border-color,box-shadow] duration-300 motion-reduce:transition-none",
                k === active ? "border-accent/40 shadow-[0_16px_40px_-24px_rgba(11,22,48,0.35)]" : "border-line")}>
              <p className="tabular text-xs text-ink-2">{fill(t.step, { i: k + 1, n })}</p>
              <div className="mt-2"><StepText slide={s} /></div>
              {s.chart && <div className="mt-5 lg:hidden"><StepChart slide={s} locale={locale} height={260} /></div>}
            </section>
          </li>
        ))}
      </ol>
      <div className="hidden lg:block">
        <div className="sticky top-[max(6rem,calc(50vh-17rem))] rounded-3xl border border-line bg-surface p-6" data-testid="story-sticky">
          {cur && (
            <div key={cur.id} className="slide-in">
              <p className="mb-3 text-sm font-semibold text-ink-2" data-testid="story-sticky-title">{cur.title}</p>
              <StepChart slide={cur} locale={locale} height={420} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
