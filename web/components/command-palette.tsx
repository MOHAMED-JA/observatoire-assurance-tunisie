"use client";

import { useRouter } from "next/navigation";
import { Building2, CornerDownLeft, FileText, Search } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { CompanyLogo } from "./company-logo";
import type { SiteLocale } from "@/lib/format";
import { t, type SiteDict } from "@/lib/i18n";
import { PATHS, localeHref, searchItems, type NavKey } from "@/lib/nav";
import { FrTag } from "./fr-tag";
import { VoiceInput } from "./speech";
import { cn } from "@/lib/utils";

export interface PaletteCompany { id: number; nom: string; cle: string; logo: string | null }

type Item = { key: string; label: string; keywords?: string; href: string; path?: string; group: "page" | "company"; company?: PaletteCompany };

/** Recherche rapide (Ctrl + K) : aller à une page ou à la fiche d'une société, au clavier. */
export function CommandPalette({ locale, onClose, companies, d }: {
  locale: SiteLocale; onClose: () => void; companies: PaletteCompany[]; d: Pick<SiteDict, "nav" | "ui">;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();

  const items = useMemo<Item[]>(() => [
    ...(Object.keys(PATHS) as NavKey[]).map((k) => ({ key: `p-${k}`, label: d.nav[k], href: localeHref(locale, PATHS[k]), path: PATHS[k], group: "page" as const })),
    ...companies.map((c) => ({ key: `c-${c.id}`, label: c.nom, keywords: c.cle, href: `/${locale}/compagnies/${c.id}/`, group: "company" as const, company: c })),
  ], [companies, d.nav, locale]);
  const shown = useMemo(() => searchItems(items, q).slice(0, 12), [items, q]);
  const active = Math.min(index, Math.max(shown.length - 1, 0));

  useEffect(() => {
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const go = (it: Item | undefined) => { if (!it) return; onClose(); router.push(it.href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") { e.preventDefault(); onClose(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setIndex((active + 1) % Math.max(shown.length, 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIndex((active - 1 + shown.length) % Math.max(shown.length, 1)); }
    else if (e.key === "Enter") { e.preventDefault(); go(shown[active]); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-night/40 px-4 pt-[12vh] backdrop-blur-sm fade-in"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-label={d.ui.search} data-testid="palette"
        className="pop-in w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search size={18} className="shrink-0 text-ink-2" aria-hidden />
          <input ref={input} value={q} onChange={(e) => { setQ(e.target.value); setIndex(0); }} onKeyDown={onKey}
            placeholder={d.ui.searchPlaceholder} aria-label={d.ui.searchPlaceholder} role="combobox" aria-expanded="true"
            aria-controls={listId} aria-activedescendant={shown[active] ? `${listId}-${shown[active].key}` : undefined}
            className="h-14 w-full bg-transparent text-base outline-none placeholder:text-ink-2" />
          <VoiceInput locale={locale} className="size-9 border-transparent" onText={(text) => { setQ(text); setIndex(0); }} />
          <kbd className="rounded border border-line px-1.5 text-[11px] text-ink-2">Esc</kbd>
        </div>
        <ul id={listId} role="listbox" aria-label={d.ui.search} className="max-h-[50vh] overflow-y-auto p-2">
          {shown.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-2">{t(d.ui.searchEmpty, { q })}</li>}
          {shown.map((it, i) => (
            <li key={it.key} id={`${listId}-${it.key}`} role="option" aria-selected={i === active}
              onMouseEnter={() => setIndex(i)} onClick={() => go(it)}
              className={cn("flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm",
                i === active ? "bg-accent-soft text-ink" : "text-ink-2")}>
              {it.company ? <CompanyLogo nom={it.company.nom} cle={it.company.cle} logo={it.company.logo} size="sm" />
                : <span className="grid h-8 w-12 place-items-center rounded-md bg-surface-2"><FileText size={15} aria-hidden /></span>}
              <span className="flex-1 truncate font-medium text-ink">{it.label}{it.path !== undefined && <FrTag locale={locale} path={it.path} />}</span>
              <span className="flex items-center gap-1 text-xs">
                {it.group === "company" ? <Building2 size={13} aria-hidden /> : null}
                {it.group === "company" ? d.ui.companyGroup : d.ui.pageGroup}
              </span>
              {i === active && <CornerDownLeft size={14} aria-hidden className="text-ink-2" />}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
