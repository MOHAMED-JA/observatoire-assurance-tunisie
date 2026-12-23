"use client";

import { Info } from "lucide-react";
import { useId, useState } from "react";
import type { SiteLocale } from "@/lib/format";

/** Indicateurs au sigle peu connu : une explication en mots simples, au toucher ou au clavier. */
const HINTS: Record<string, Record<SiteLocale, string>> = {
  ror: {
    fr: "Pour 100 dinars de primes acquises, ce qui reste en bénéfice une fois payés les sinistres, les frais et l'impôt, revenus des placements compris. ROR vient de l'anglais « Return on Revenue ».",
    ar: "ما يبقى ربحًا من كل 100 دينار من الأقساط المكتسبة بعد دفع الحوادث والمصاريف والضريبة، بما في ذلك مداخيل التوظيفات. وROR اختصار للعبارة الإنجليزية Return on Revenue.",
    en: "Out of every 100 dinars of earned premiums, what is left as profit once claims, expenses and tax are paid, investment income included. ROR stands for “Return on Revenue”.",
  },
};
const ASK: Record<SiteLocale, string> = { fr: "Que veut dire cet indicateur ?", ar: "ماذا يعني هذا المؤشر؟", en: "What does this indicator mean?" };

export function IndHint({ code, locale }: { code: string; locale: SiteLocale }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const text = HINTS[code]?.[locale];
  if (!text) return null;
  return (
    <>
      <button type="button" aria-label={ASK[locale]} aria-expanded={open} aria-controls={id} data-testid={`hint-${code}`} onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        className="ms-0.5 inline-grid h-8 w-8 cursor-pointer place-items-center rounded-full align-middle text-accent hover:bg-surface-2"><Info size={16} aria-hidden /></button>
      <span id={id} hidden={!open} className="mx-auto mb-2 mt-1 max-w-md rounded-lg bg-surface-2 p-3 text-start text-xs leading-relaxed text-ink [&:not([hidden])]:block">{text}</span>
    </>
  );
}
