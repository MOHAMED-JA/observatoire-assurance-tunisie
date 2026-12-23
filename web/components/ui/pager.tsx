"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { SiteLocale } from "@/lib/format";
import { getSpacesDict } from "@/lib/i18n-spaces";

/** Pages d'une liste longue : elle garde une hauteur fixe au lieu de s'allonger. `anchor` : liste à remettre en vue. */
export function Pager({ locale, page, pages, onPage, anchor }: { locale: SiteLocale; page: number; pages: number; onPage: (p: number) => void; anchor?: string }) {
  const t = getSpacesDict(locale).pager;
  if (pages < 2) return null;
  const go = (p: number) => { onPage(p); if (anchor) document.getElementById(anchor)?.scrollIntoView({ block: "start" }); };
  const cls = "grid size-11 place-items-center rounded-full border border-line bg-surface hover:border-accent disabled:opacity-40 disabled:hover:border-line cursor-pointer disabled:cursor-default";
  return (
    <nav aria-label={t.page.replace("{p}", String(page + 1)).replace("{n}", String(pages))} className="mt-4 flex items-center justify-center gap-4 no-print" data-testid="pager">
      <button type="button" className={cls} disabled={page === 0} onClick={() => go(page - 1)} aria-label={t.prev}><ChevronLeft size={18} aria-hidden className="rtl:rotate-180" /></button>
      <span className="tabular text-sm" aria-live="polite">{t.page.replace("{p}", String(page + 1)).replace("{n}", String(pages))}</span>
      <button type="button" className={cls} disabled={page >= pages - 1} onClick={() => go(page + 1)} aria-label={t.next}><ChevronRight size={18} aria-hidden className="rtl:rotate-180" /></button>
    </nav>
  );
}
