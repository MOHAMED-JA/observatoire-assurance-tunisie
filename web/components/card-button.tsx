"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { ImageDown } from "lucide-react";
import type { SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getShareDict } from "@/lib/i18n-share";
import type { CardData } from "@/lib/share-card";
import { cn } from "@/lib/utils";

const CardDialog = dynamic(() => import("./card-dialog"), { ssr: false });

/** Petit bouton d'une tuile : transforme le chiffre en image à partager. */
export function CardButton({ locale, data, className }: { locale: SiteLocale; data: CardData; className?: string }) {
  const t = getShareDict(locale);
  const [open, setOpen] = useState(false);
  const name = fill(t.cardOf, { n: [data.label, data.who].filter(Boolean).join(", ") });
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={name} title={t.card} data-testid="card-open"
        className={cn("no-print grid size-9 shrink-0 cursor-pointer place-items-center rounded-lg text-ink-2 transition-colors hover:bg-surface-2 hover:text-ink", className)}><ImageDown size={16} aria-hidden /></button>
      {open && <CardDialog locale={locale} data={data} onClose={() => setOpen(false)} />}
    </>
  );
}
