"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Languages, Menu, Moon, Search, Sun, X } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BrandMark } from "./brand";
import { CommandPalette, type PaletteCompany } from "./command-palette";
import { InstallButton } from "./pwa";
import type { Locale } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { NAV, NAV_MORE, PATHS } from "@/lib/nav";
import { cn } from "@/lib/utils";

function toggleTheme() {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch { /* stockage indisponible : choix non mémorisé */ }
}

/** Réapplique le thème mémorisé. Le script du <head> ne s'exécute qu'au premier chargement : en passant d'une
 *  langue à l'autre, Next reconstruit <html> sans l'attribut data-theme, et la page reprenait le thème du système. */
function applyStoredTheme() {
  try {
    const t = localStorage.getItem("theme");
    if ((t === "dark" || t === "light") && document.documentElement.dataset.theme !== t) document.documentElement.dataset.theme = t;
  } catch { /* stockage indisponible : thème du système */ }
}

type HeaderDict = Pick<Dict, "nav" | "site" | "siteShort" | "menu" | "language" | "languageShort" | "languageLabel" | "theme" | "ui">;

export function SiteHeader({ locale, d, companies }: { locale: Locale; d: HeaderDict; companies: PaletteCompany[] }) {
  const pathname = usePathname() ?? `/${locale}/`;
  const other: Locale = locale === "fr" ? "ar" : "fr";
  // Le chemin courant sans le basePath ni la langue
  const rest = pathname.replace(/^.*?\/(fr|ar)(\/|$)/, "");
  const [openFor, setOpenFor] = useState<string | null>(null);
  // avant l'affichage, à chaque langue : pas de passage par le mauvais thème
  useLayoutEffect(applyStoredTheme, [locale]);
  const open = openFor === pathname; // le menu mobile se referme dès qu'on change de page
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
  const link = (k: (typeof NAV)[number], mobile = false) => (
    <Link key={k} href={`/${locale}/${PATHS[k]}`} aria-current={isActive(k) ? "page" : undefined}
      className={cn("whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors",
        mobile && "rounded-lg px-3 py-2.5 text-base",
        isActive(k) ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}>
      {d.nav[k]}
    </Link>
  );

  return (
    <header className={cn("sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-300",
      scrolled ? "border-line bg-surface/85 shadow-panel backdrop-blur-xl" : "border-transparent bg-page/70 backdrop-blur-md")}>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4">
        <Link href={`/${locale}/`} className="flex min-w-0 items-center gap-3 rounded-lg xl:shrink-0">
          <BrandMark />
          <span className="sr-only font-display text-[15px] font-medium leading-tight tracking-tight sm:not-sr-only xl:sr-only">{d.site}</span>
          <span aria-hidden className="min-w-0 font-display text-sm font-medium leading-tight tracking-tight sm:hidden">{d.siteShort}</span>
        </Link>
        <nav aria-label={d.menu} className="ms-7 hidden items-center gap-0.5 xl:flex">
          {NAV.filter((k) => !NAV_MORE.includes(k)).map((k) => link(k))}
          <MoreMenu label={d.nav.more} active={NAV_MORE.some(isActive)} key={pathname}>
            {NAV_MORE.map((k) => link(k, true))}
          </MoreMenu>
        </nav>
        <div className="ms-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
          <button type="button" onClick={() => setPaletteOpen(true)} data-testid="search-open"
            className="hidden h-9 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-3 text-sm text-ink-2 transition-colors hover:border-accent hover:text-ink md:inline-flex cursor-pointer">
            <Search size={15} aria-hidden /><span className="xl:hidden">{d.ui.search}</span>
            <kbd className="whitespace-nowrap rounded border border-line bg-surface-2 px-1.5 font-sans text-[11px]">Ctrl K</kbd>
          </button>
          <button type="button" onClick={() => setPaletteOpen(true)} aria-label={d.ui.search} title={d.ui.search}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2 md:hidden cursor-pointer">
            <Search size={17} aria-hidden />
          </button>
          <Link href={`/${other}/${rest}`} hrefLang={other} lang={other} title={d.languageLabel}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-2.5 text-sm hover:bg-surface-2 sm:px-3" data-testid="lang-switch">
            <Languages size={16} aria-hidden /><span aria-hidden className="sm:hidden">{d.languageShort}</span><span className="sr-only sm:not-sr-only">{d.language}</span>
          </Link>
          <InstallButton label={d.ui.installApp} />
          <button type="button" onClick={toggleTheme} aria-label={d.theme.toggle} title={d.theme.toggle}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2 cursor-pointer">
            <Moon size={16} className="dark:hidden" aria-hidden /><Sun size={16} className="hidden dark:block" aria-hidden />
          </button>
          <button type="button" onClick={() => setOpenFor(open ? null : pathname)} aria-expanded={open}
            aria-controls="menu-mobile" aria-label={d.menu}
            className="grid h-9 w-9 place-items-center rounded-full hover:bg-surface-2 xl:hidden cursor-pointer">
            {open ? <X size={18} aria-hidden /> : <Menu size={18} aria-hidden />}
          </button>
        </div>
      </div>
      {open && (
        <nav id="menu-mobile" aria-label={d.menu} className="pop-in border-t border-line bg-surface px-4 py-3 xl:hidden">
          <div className="mx-auto grid max-w-7xl gap-1 sm:grid-cols-2">{NAV.map((k) => link(k, true))}</div>
        </nav>
      )}
      {paletteOpen && (
        <CommandPalette locale={locale} onClose={() => setPaletteOpen(false)} companies={companies}
          d={{ nav: d.nav, ui: d.ui }} />
      )}
    </header>
  );
}

/** Sous-menu « Plus » du grand écran : s'ouvre au clic, se ferme avec Échap ou un clic à l'extérieur. */
function MoreMenu({ label, active, children }: { label: string; active: boolean; children: React.ReactNode }) {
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
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} aria-controls="menu-plus" onClick={() => setOpen((v) => !v)} data-testid="nav-more"
        className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors cursor-pointer",
          active ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}>
        {label}<ChevronDown size={14} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id="menu-plus" className="pop-in absolute end-0 top-full z-50 mt-2 grid min-w-52 gap-0.5 rounded-xl border border-line bg-surface p-1.5 shadow-panel">
          {children}
        </div>
      )}
    </div>
  );
}
