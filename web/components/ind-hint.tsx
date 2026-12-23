"use client";

import { Info } from "lucide-react";
import { useId, useState } from "react";
import type { SiteLocale } from "@/lib/format";
import { indHint } from "@/lib/ind-hints";

const ASK: Record<SiteLocale, string> = { fr: "Que veut dire cet indicateur ?", ar: "ماذا يعني هذا المؤشر؟", en: "What does this indicator mean?" };

/** Bouton ⓘ : explication de l'indicateur, au toucher ou au clavier. `name` : son libellé, lu par les lecteurs d'écran. */
export function IndHint({ code, name, locale }: { code: string; name: string; locale: SiteLocale }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const text = indHint(code, locale);
  if (!text) return null;
  return (
    <>
      <button type="button" aria-label={`${ASK[locale]} ${name}`} aria-expanded={open} aria-controls={id} data-testid={`hint-${code}`} onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        className="ms-0.5 inline-grid h-8 w-8 cursor-pointer place-items-center rounded-full align-middle text-accent hover:bg-surface-2"><Info size={16} aria-hidden /></button>
      <span id={id} hidden={!open} className="mx-auto mb-2 mt-1 max-w-[min(28rem,calc(100vw-7.5rem))] rounded-lg bg-surface-2 p-3 text-start text-xs leading-relaxed text-ink [&:not([hidden])]:block">{text}</span>
    </>
  );
}
