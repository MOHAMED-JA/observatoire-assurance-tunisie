"use client";

import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { segmentClass, useSlidingPill } from "./sliding";

/** Liste déroulante native (accessible clavier et lecteurs d'écran), au style des composants shadcn. */
export function Select({ className, label, id, children, ...props }:
  SelectHTMLAttributes<HTMLSelectElement> & { label: string; id: string }) {
  return (
    <label htmlFor={id} className="flex min-w-0 max-w-full flex-col gap-1 text-xs font-medium text-ink-2">
      {label}
      <select id={id} className={cn("h-10 w-full min-w-0 max-w-full truncate rounded-xl border border-line bg-surface px-3 text-sm text-ink shadow-xs transition-colors hover:border-accent focus-visible:border-accent cursor-pointer", className)} {...props}>
        {children}
      </select>
    </label>
  );
}

/** Groupe de boutons à choix unique (segmented control). */
export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string; lang?: string }[]; onChange: (v: T) => void;
}) {
  const { track, pill, ready } = useSlidingPill(value);
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-1">
      <span className="text-xs font-medium text-ink-2">{label}</span>
      <div ref={track} className="relative inline-flex flex-wrap rounded-xl border border-line bg-surface-2 p-1">
        {pill}
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)} data-active={value === o.value} lang={o.lang}
            className={cn("h-8 rounded-[9px] px-3 text-sm", segmentClass(value === o.value, ready))}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
