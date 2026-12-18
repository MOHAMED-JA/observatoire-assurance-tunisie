"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Languages, LayoutGrid, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "./brand";
import { CommandPalette, type PaletteCompany } from "./command-palette";
import { InstallButton } from "./pwa";
import { TabBar } from "./tab-bar";
import { ThemeMenu } from "./theme-menu";
import type { Locale } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { NAV, NAV_BAR, NAV_GROUPS, NAV_MORE, NAV_WIDE_ONLY, PATHS } from "@/lib/nav";
import { NAV_ICONS } from "@/lib/nav-icons";
import { cn } from "@/lib/utils";

type HeaderDict = Pick<Dict, "nav" | "site" | "siteShort" | "siteCountry" | "menu" | "language" | "languageShort" | "languageLabel" | "ui" | "tabBar" | "theme" | "navGroups" | "navDesc">;

export function SiteHeader({ locale, d, companies }: { locale: Locale; d: HeaderDict; companies: PaletteCompany[] }) {
  const pathname = usePathname() ?? `/${locale}/`;
  const other: Locale = locale === "fr" ? "ar" : "fr";
  // Le chemin courant sans le basePath ni la langue
  const rest = pathname.replace(/^.*?\/(fr|ar)(\/|$)/, "");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPaletteOpen((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("keydown", onKey); };
  }, []);

  const isActive = (k: (typeof NAV)[number]) => (k === "home" ? rest === "" : rest.startsWith(PATHS[k]));
  const link = (k: (typeof NAV)[number], inMenu = false, extra?: string) => (
    <Link key={k} href={`/${locale}/${PATHS[k]}`} aria-current={isActive(k) ? "page" : undefined}
      className={cn("whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors",
        inMenu && "rounded-lg px-3 py-2.5 text-base",
        isActive(k) ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink", extra)}>
      {!inMenu && k === "analysis" ? d.tabBar.analysis : d.nav[k]}
    </Link>
  );

  return (
    <>
    <header className={cn("sticky top-0 z-40 border-b transition-[border-color] duration-300",
      "glass", scrolled ? "border-line" : "border-transparent")}>
      <div className="relative mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 2xl:max-w-[96rem]">
        <Link href={`/${locale}/`} aria-current={rest === "" ? "page" : undefined} className="flex min-w-0 items-center gap-3 rounded-lg xl:shrink-0">
          <BrandMark />
          {/* Nom complet du site, visible à toutes les largeurs : « Observatoire Assurance » puis « Tunisie ». */}
          <span className="flex min-w-0 flex-col" data-testid="site-name">
            <span className="sr-only">{d.site}</span>
            <span aria-hidden className="font-display text-[12px] font-medium leading-[14px] tracking-tight sm:truncate sm:text-[15px] sm:leading-[18px]">{d.siteShort}</span>
            <span aria-hidden className="text-[10px] font-semibold uppercase leading-[13px] tracking-[0.2em] text-ink-2 rtl:tracking-normal sm:text-[11px]">{d.siteCountry}</span>
          </span>
        </Link>
        <nav aria-label={d.menu} className="ms-5 hidden items-center gap-0.5 xl:flex">
          {NAV_BAR.map((k) => link(k, false, NAV_WIDE_ONLY.includes(k) ? "hidden 2xl:inline-block" : undefined))}
          <MegaMenu label={d.navGroups.all} active={[...NAV_MORE, ...NAV_WIDE_ONLY].some(isActive)} key={pathname}>
            {NAV_GROUPS.map((g) => (
              <section key={g.id} aria-labelledby={`menu-${g.id}`} className="min-w-0">
                <h2 id={`menu-${g.id}`} className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-2 rtl:tracking-normal">
                  {d.navGroups[g.id]}
                </h2>
                <ul className="grid gap-0.5">
                  {g.keys.map((k) => {
                    const Icon = NAV_ICONS[k];
                    const on = isActive(k);
                    return (
                      <li key={k}>
                        <Link href={`/${locale}/${PATHS[k]}`} aria-current={on ? "page" : undefined}
                          className={cn("group flex items-start gap-3 rounded-xl px-3 py-2 transition-colors",
                            on ? "bg-accent-soft" : "hover:bg-surface-2")}>
                          <span aria-hidden className={cn("mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors",
                            on ? "bg-accent text-accent-ink" : "bg-surface-2 text-accent group-hover:bg-accent group-hover:text-accent-ink")}>
                            <Icon size={16} />
                          </span>
                          <span className="min-w-0">
                            <span className={cn("block text-sm font-medium leading-5", on ? "text-accent" : "text-ink")}>{d.nav[k]}</span>
                            <span className="block text-xs leading-4 text-ink-2">{d.navDesc[k]}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </MegaMenu>
        </nav>
        <div className="ms-auto flex shrink-0 items-center gap-0.5 sm:gap-1 xl:gap-0.5">
          <button type="button" onClick={() => setPaletteOpen(true)} data-testid="search-open"
            className="hidden h-9 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-3 text-sm text-ink-2 transition-colors hover:border-accent hover:text-ink md:inline-flex cursor-pointer">
            <Search size={15} aria-hidden /><span className="xl:hidden">{d.ui.search}</span>
            <kbd className="whitespace-nowrap rounded border border-line bg-surface-2 px-1.5 font-sans text-[11px]">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => setPaletteOpen(true)} aria-label={d.ui.search} title={d.ui.search}
            className="grid h-11 w-11 place-items-center rounded-full hover:bg-surface-2 md:hidden cursor-pointer">
            <Search size={20} aria-hidden />
          </button>
          <Link href={`/${other}/${rest}`} hrefLang={other} lang={other} title={d.languageLabel}
            className="inline-flex h-11 items-center gap-1.5 rounded-full px-3 text-sm xl:h-9 xl:px-2 hover:bg-surface-2 sm:px-3" data-testid="lang-switch">
            <Languages size={16} aria-hidden /><span aria-hidden className="sm:hidden">{d.languageShort}</span><span className="sr-only sm:not-sr-only">{d.language}</span>
          </Link>
          <InstallButton label={d.ui.installApp} />
          <ThemeMenu d={d.theme} locale={locale} />
        </div>
      </div>
      {paletteOpen && (
        <CommandPalette locale={locale} onClose={() => setPaletteOpen(false)} companies={companies}
          d={{ nav: d.nav, ui: d.ui }} />
      )}
    </header>
    <TabBar locale={locale} d={{ nav: d.nav, tabBar: d.tabBar, navGroups: d.navGroups, navDesc: d.navDesc }} isActive={isActive} />
    </>
  );
}

/** Grand menu « Rubriques » du grand écran : toutes les rubriques, regroupées par thème, avec une courte description.
 *  S'ouvre au clic, se ferme avec Échap, un clic à l'extérieur ou en changeant de page. */
function MegaMenu({ label, active, children }: { label: string; active: boolean; children: React.ReactNode }) {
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
  return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} aria-controls="menu-plus" onClick={() => setOpen((v) => !v)} data-testid="nav-more"
        className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors cursor-pointer",
          active || open ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}>
        <LayoutGrid size={14} aria-hidden />{label}<ChevronDown size={14} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id="menu-plus" data-testid="mega-menu"
          className="pop-in absolute inset-x-4 top-full z-50 mt-2 grid max-h-[calc(100dvh-6rem)] gap-6 overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-panel lg:grid-cols-4">
          {children}
        </div>
      )}
    </div>
  );
}
