"use client";

import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { getSpacesDict } from "@/lib/i18n-spaces";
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
  // rangée plus large que l'écran : un bouton la déplie, pour qu'aucun onglet ne reste caché sur le côté
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState(false);
  const words = getSpacesDict(locale).tabs;
  useEffect(() => {
    const row = track.current?.parentElement;
    if (!row || open) return;
    const measure = () => setOver((track.current?.offsetWidth ?? 0) > row.clientWidth + 1);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, [open, track]);
  // sur téléphone, l'onglet ouvert (par un lien, par exemple) est ramené dans la partie visible de la rangée
  useEffect(() => {
    const row = track.current?.parentElement, a = document.getElementById(`${id}-tab-${value}`);
    if (row && a && !open && row.scrollWidth > row.clientWidth) row.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - (row.getBoundingClientRect().left + row.clientWidth / 2);
  }, [id, value, track, open, over]);
  const pick = (v: T) => { setOpen(false); onChange(v); };
  const go = (v: T) => {
    onChange(v);
    document.getElementById(`${id}-tab-${v}`)?.focus();
  };
  return (
    <div className={cn(bleed, "flex gap-2 md:mx-0 md:px-0", open ? "flex-col" : "items-center")}>
    <div role="tablist" aria-label={label}
      className={cn("min-w-0 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}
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
      <div ref={track} className={cn("relative snap-x gap-0.5 rounded-[12px] bg-surface-2 p-[3px]", open ? "flex flex-wrap" : "inline-flex md:flex-wrap")}>
      {pill}
      {options.map(({ value: v, label: l, icon: Icon }) => (
        <button key={v} id={`${id}-tab-${v}`} type="button" role="tab" aria-selected={value === v}
          aria-controls={`${id}-panel-${v}`} tabIndex={value === v ? 0 : -1} onClick={() => pick(v)} data-active={value === v}
          className={cn("inline-flex min-h-11 shrink-0 snap-start items-center gap-2 rounded-[9px] px-3.5 py-1.5 text-[15px] leading-5 md:min-h-9 md:text-sm",
            segmentClass(value === v, ready))}>
          {Icon && <Icon size={16} aria-hidden className="shrink-0" />}
          {l}
        </button>
      ))}
      </div>
    </div>
    {(over || open) && (
      <button type="button" aria-expanded={open} aria-label={open ? words.less : words.allAria!.replace("{n}", String(options.length))} data-testid="tabs-all"
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-11 shrink-0 cursor-pointer md:hidden items-center justify-center gap-1 rounded-[12px] border border-accent bg-surface px-3 text-sm font-semibold text-accent">
        {open ? words.less : words.all}<ChevronDown size={16} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </button>
    )}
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
