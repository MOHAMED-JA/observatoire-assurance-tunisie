import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/** Liste déroulante native (accessible clavier et lecteurs d'écran), au style des composants shadcn. */
export function Select({ className, label, id, children, ...props }:
  SelectHTMLAttributes<HTMLSelectElement> & { label: string; id: string }) {
  return (
    <label htmlFor={id} className="flex flex-col gap-1 text-xs font-medium text-ink-2">
      {label}
      <select id={id} className={cn("h-9 rounded-md border border-line bg-surface px-2 text-sm text-ink", className)} {...props}>
        {children}
      </select>
    </label>
  );
}

/** Groupe de boutons à choix unique (segmented control). */
export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-col gap-1">
      <span className="text-xs font-medium text-ink-2">{label}</span>
      <div className="inline-flex rounded-md border border-line bg-surface p-0.5">
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
            className={cn("h-8 rounded px-3 text-sm cursor-pointer", value === o.value ? "bg-accent text-accent-ink" : "text-ink hover:bg-surface-2")}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
