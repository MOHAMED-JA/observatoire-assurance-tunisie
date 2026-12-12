"use client";

import { useEffect, useRef, useState } from "react";
import { ExternalLink } from "lucide-react";
import type { Locale } from "@/lib/format";
import type { Slide } from "@/lib/slides";
import { cn } from "@/lib/utils";
import { Chart } from "./chart";

/** Hauteur disponible d'un conteneur, suivie quand il change de taille (plein écran, rotation du téléphone). */
export function useHeight<T extends HTMLElement>(): [React.RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setH(Math.round(el.clientHeight)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, h];
}

/** Contenu d'une diapositive : texte à gauche (à droite en arabe), graphique de l'autre côté. Les tailles suivent
 *  la largeur du cadre (unités cqw), si bien que la même diapositive se lit sur un téléphone et sur un projecteur. */
export function SlideContent({ slide, locale, compact = false }: { slide: Slide; locale: Locale; compact?: boolean }) {
  const [chartBox, h] = useHeight<HTMLDivElement>();
  const cover = !slide.chart && !slide.big;
  return (
    <div className={cn("grid h-full gap-[3cqw]", slide.chart && !compact ? "grid-cols-1 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]" : "grid-cols-1",
      cover && "place-content-center text-center")}>
      <div className={cn("flex min-w-0 flex-col justify-center", cover && "items-center")}>
        <p className="text-[clamp(0.75rem,1.4cqw,1.25rem)] font-semibold uppercase tracking-[0.12em] text-accent">{slide.kicker}</p>
        <h2 className={cn("mt-[1cqw] font-display font-semibold leading-tight text-balance",
          cover ? "text-[clamp(1.75rem,5.2cqw,5rem)]" : "text-[clamp(1.25rem,3.2cqw,3rem)]")}>{slide.title}</h2>
        {slide.big && (
          <p className="mt-[2cqw] font-display text-[clamp(2.25rem,7cqw,7rem)] font-semibold leading-none tabular tracking-tight" data-testid="slide-big">{slide.big}</p>
        )}
        {slide.bigNote && <p className="mt-[0.8cqw] text-[clamp(0.85rem,1.6cqw,1.5rem)] font-medium text-ink-2">{slide.bigNote}</p>}
        {slide.text && <p className={cn("mt-[2cqw] max-w-[60ch] text-[clamp(0.85rem,1.5cqw,1.4rem)] leading-relaxed text-ink-2", cover && "mx-auto")}>{slide.text}</p>}
        {slide.links && slide.links.length > 0 && (
          <p className={cn("mt-[2cqw] flex flex-wrap gap-x-4 gap-y-1 text-[clamp(0.75rem,1.2cqw,1.1rem)]", cover && "justify-center")}>
            {slide.links.map((l) => (
              <a key={l.href} href={l.href} target={l.href.startsWith("http") ? "_blank" : undefined} rel="noopener"
                className="inline-flex items-center gap-1 text-accent hover:underline">{l.label}{l.href.startsWith("http") && <ExternalLink size={12} aria-hidden />}</a>
            ))}
          </p>
        )}
      </div>
      {slide.chart && (
        <div ref={chartBox} className="min-h-[200px] min-w-0">
          {/* 48 px : la barre légende + bouton PNG que le composant Chart place au-dessus du tracé. */}
          {h > 0 && (
            <Chart kind={slide.chart.kind} locale={locale} categories={slide.chart.categories} series={slide.chart.series}
              unit={slide.chart.unit} digits={slide.chart.digits} height={Math.max(160, h - 48)} ariaLabel={slide.title} trend={false} />
          )}
        </div>
      )}
    </div>
  );
}
