"use client";

import type { LucideIcon } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import type { SiteLocale } from "@/lib/format";
import { cn } from "@/lib/utils";
import { segmentClass, useSlidingPill } from "./ui/sliding";

/** Onglets (rôle tablist) : flèches gauche / droite (sens inversé en arabe), Début, Fin ; défilement horizontal
 * sur téléphone. Le panneau associé porte l'id `${id}-panel-${valeur}`. */
export function ViewTabs<T extends string>({ id, label, value, options, onChange, locale, bleed = "-mx-5 px-5" }: {
  id: string; label: string; value: T; locale: SiteLocale;
  /** débord sur téléphone, égal à la marge du conteneur (carte : 1,25 rem ; page : 1 rem) */
  bleed?: string;
  options: { value: T; label: string; icon?: LucideIcon }[]; onChange: (v: T) => void;
}) {
  const { track, pill, ready } = useSlidingPill(value);
  // sur téléphone, l'onglet ouvert (par un lien, par exemple) est ramené dans la partie visible de la rangée
  useEffect(() => {
    const row = track.current?.parentElement, a = document.getElementById(`${id}-tab-${value}`);
    if (row && a && row.scrollWidth > row.clientWidth) row.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - (row.getBoundingClientRect().left + row.clientWidth / 2);
  }, [id, value, track]);
  const go = (v: T) => {
    onChange(v);
    document.getElementById(`${id}-tab-${v}`)?.focus();
  };
  return (
    <div role="tablist" aria-label={label}
      className={cn(bleed, "overflow-x-auto pb-1 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden")}
      onKeyDown={(e) => {
        const i = options.findIndex((o) => o.value === value);
        if (e.key === "Home") { e.preventDefault(); go(options[0]!.value); return; }
        if (e.key === "End") { e.preventDefault(); go(options.at(-1)!.value); return; }
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const step = (e.key === "ArrowRight") === (locale !== "ar") ? 1 : -1;
        go(options[(i + step + options.length) % options.length]!.value);
      }}>
      {/* Contrôle segmenté (« segmented control ») : un rail gris, une pastille de couleur glisse sous le choix. */}
      <div ref={track} className="relative inline-flex snap-x gap-0.5 rounded-[12px] bg-surface-2 p-[3px] md:flex-wrap">
      {pill}
      {options.map(({ value: v, label: l, icon: Icon }) => (
        <button key={v} id={`${id}-tab-${v}`} type="button" role="tab" aria-selected={value === v}
          aria-controls={`${id}-panel-${v}`} tabIndex={value === v ? 0 : -1} onClick={() => onChange(v)} data-active={value === v}
          className={cn("inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-[9px] px-3.5 py-1.5 text-[15px] leading-5 md:min-h-9 md:text-sm",
            segmentClass(value === v, ready))}>
          {Icon && <Icon size={16} aria-hidden className="shrink-0" />}
          {l}
        </button>
      ))}
      </div>
    </div>
  );
}

export function ViewPanel({ id, value, hint, children }: { id: string; value: string; hint?: string; children: ReactNode }) {
  return (
    <div id={`${id}-panel-${value}`} role="tabpanel" aria-labelledby={`${id}-tab-${value}`} tabIndex={-1} className="mt-4 outline-none">
      {hint && <p className="mb-4 max-w-3xl text-sm text-ink-2">{hint}</p>}
      {children}
    </div>
  );
}

/** Pastille de statut : icône + texte (jamais la couleur seule). */
export function StatusPill({ ok, labels }: { ok: boolean | null; labels: { yes: string; no: string; none?: string } }) {
  if (ok === null) return labels.none ? <span className="text-xs text-ink-2">{labels.none}</span> : null;
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
      ok ? "bg-good/12 text-good-ink" : "bg-critical/12 text-critical-ink")}>
      <span aria-hidden>{ok ? "✓" : "✕"}</span>{ok ? labels.yes : labels.no}
    </span>
  );
}
