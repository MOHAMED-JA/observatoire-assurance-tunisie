"use client";

import { Check, ChevronDown, Languages } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/format";
import { hasEnglish, localeHref } from "@/lib/nav";
import { cn } from "@/lib/utils";

const NAMES: Record<SiteLocale, { name: string; short: string }> = {
  fr: { name: "Français", short: "FR" },
  ar: { name: "العربية", short: "ع" },
  en: { name: "English", short: "EN" },
};
const LABEL: Record<SiteLocale, { menu: string; homeOnly: string }> = {
  fr: { menu: "Langue", homeOnly: "Cette page n'est pas traduite : ouvre l'accueil" },
  ar: { menu: "اللغة", homeOnly: "هذه الصفحة غير مترجمة: تفتح الصفحة الرئيسية" },
  en: { menu: "Language", homeOnly: "" },
};

/** Menu des langues : la même page dans chaque langue. L'anglais ne couvre que les pages principales ; ailleurs, le
 *  lien mène à l'accueil en anglais, et le menu le dit. */
export function LanguageMenu({ locale, rest }: { locale: SiteLocale; rest: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);
  const l = LABEL[locale];
  const cur = NAMES[locale];
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls="menu-langue" title={l.menu} data-testid="lang-switch"
        className="inline-flex h-11 items-center gap-1 rounded-full px-2 text-sm hover:bg-surface-2 cursor-pointer sm:gap-1.5 sm:px-3 xl:h-9 xl:px-2">
        <Languages size={16} aria-hidden />
        <span className="sr-only">{l.menu}{locale === "fr" ? " : " : ": "}</span>
        {/* nom entier seulement sur tablette : la barre du grand écran, déjà pleine, garde le code court */}
        <span aria-hidden className="sm:hidden xl:inline">{cur.short}</span><span className="sr-only sm:not-sr-only xl:sr-only">{cur.name}</span>
        <ChevronDown size={13} aria-hidden className={cn("hidden transition-transform sm:block", open && "rotate-180")} />
      </button>
      {open && (
        <ul id="menu-langue" aria-label={l.menu}
          className="pop-in absolute end-0 top-full z-50 mt-2 w-60 rounded-[14px] border border-line bg-surface p-1.5 shadow-panel">
          {(Object.keys(NAMES) as SiteLocale[]).map((k) => {
            const home = k === "en" && !hasEnglish(rest);
            return (
              <li key={k}>
                <Link href={localeHref(k, home ? "" : rest)} hrefLang={k} onClick={() => setOpen(false)} aria-current={k === locale ? "true" : undefined}
                  data-testid={`lang-${k}`}
                  className={cn("flex min-h-11 items-center gap-3 rounded-[10px] px-3 py-1.5 text-[15px] hover:bg-surface-2", k === locale && "font-semibold text-accent")}>
                  <span className="min-w-0 flex-1">
                    <span className="block"><bdi lang={k}>{NAMES[k].name}</bdi></span>
                    {home && <span className="block text-xs font-normal text-ink-2">{l.homeOnly}</span>}
                  </span>
                  {k === locale && <Check size={16} aria-hidden />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
