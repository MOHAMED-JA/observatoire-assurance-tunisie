"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BrandMark } from "./brand";
import { CommandPalette, type PaletteCompany } from "./command-palette";
import { LanguageMenu } from "./language-menu";
import { InstallButton } from "./pwa";
import { TabBar } from "./tab-bar";
import { ThemeMenu } from "./theme-menu";
import type { SiteLocale } from "@/lib/format";
import type { SiteDict } from "@/lib/i18n";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { BAR_SPACES, BAR_WIDE_ONLY, NAV_TOOLS, PATHS, SPACES, localeHref, navKeyOf, spaceOf, stripLocale, type SpaceId } from "@/lib/nav";
import { NAV_ICONS, SPACE_ICONS } from "@/lib/nav-icons";
import { cn } from "@/lib/utils";

type HeaderDict = Pick<SiteDict, "nav" | "site" | "siteShort" | "siteCountry" | "menu" | "ui" | "tabBar" | "theme" | "navGroups">;

export function SiteHeader({ locale, d, companies }: { locale: SiteLocale; d: HeaderDict; companies: PaletteCompany[] }) {
  const pathname = usePathname() ?? `/${locale}/`;
  // Le chemin courant sans le basePath ni la langue
  const rest = stripLocale(pathname);
  const sd = getSpacesDict(locale);
  const space = spaceOf(rest)?.id, key = navKeyOf(rest);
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

  const entry = (id: SpaceId) => SPACES.find((x) => x.id === id)!.keys[0];
  const item = (href: string, label: string, on: boolean, extra?: string) => (
    <Link key={href} href={localeHref(locale, href)} aria-current={on ? "page" : undefined}
      className={cn("whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors",
        on ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink", extra)}>{label}</Link>
  );
  // la vidéo du mois garde sa place juste après l'accueil ; elle est aussi un onglet des actualités
  const inBar = (id?: SpaceId) => !!id && BAR_SPACES.includes(id);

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
        <nav aria-label={d.menu} className="ms-3 hidden items-center gap-0.5 xl:flex">
          {item(PATHS.home, d.nav.home, rest === "")}
          {item(PATHS.video, d.nav.video, key === "video")}
          {BAR_SPACES.map((id) => item(PATHS[entry(id)], sd.names[id], space === id && key !== "video", BAR_WIDE_ONLY.includes(id) ? "hidden 2xl:inline-block" : undefined))}
          <MegaMenu label={d.navGroups.all} active={(!!key || !!space) && key !== "home" && key !== "video" && (!inBar(space) || BAR_WIDE_ONLY.includes(space!))} key={pathname}>
            <div className="grid gap-x-4 gap-y-1 md:grid-cols-3 xl:grid-cols-4">
              {SPACES.filter((x) => x.id !== "home").map((x) => {
                const Icon = SPACE_ICONS[x.id], on = space === x.id;
                return (
                  <section key={x.id} className={cn("rounded-xl p-3", on && "bg-accent-soft")}>
                    <Link href={localeHref(locale, PATHS[x.keys[0]])} className="group flex items-center gap-3">
                      <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-accent transition-colors group-hover:bg-accent group-hover:text-accent-ink"><Icon size={18} /></span>
                      <h2 className="font-semibold group-hover:text-accent">{sd.names[x.id]}</h2>
                    </Link>
                    <ul className="mt-1.5 flex flex-wrap gap-x-3 ps-12">
                      {(x.keys.length > 1 ? x.keys : []).map((k) => (
                        <li key={k}><Link href={localeHref(locale, PATHS[k])} aria-current={key === k ? "page" : undefined}
                          className={cn("inline-flex min-h-7 items-center text-sm hover:text-accent hover:underline", key === k ? "font-medium text-accent" : "text-ink-2")}>{sd.short[k] ?? d.nav[k]}</Link></li>
                      ))}
                      {x.keys.length === 1 && <li className="text-sm leading-7 text-ink-2">{sd.desc[x.id]}</li>}
                    </ul>
                  </section>
                );
              })}
            </div>
            <section aria-labelledby="menu-tools" className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-line px-3 pt-3">
              <h2 id="menu-tools" className="text-sm font-semibold">{sd.tools}</h2>
              {NAV_TOOLS.map((k) => {
                const Icon = NAV_ICONS[k];
                return <Link key={k} href={localeHref(locale, PATHS[k])} aria-current={key === k ? "page" : undefined} className="inline-flex min-h-8 items-center gap-1.5 text-sm text-ink-2 hover:text-accent"><Icon size={14} aria-hidden />{d.nav[k]}</Link>;
              })}
            </section>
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
          <LanguageMenu locale={locale} rest={rest} />
          <InstallButton label={d.ui.installApp} />
          <ThemeMenu d={d.theme} locale={locale} />
        </div>
      </div>
      {paletteOpen && (
        <CommandPalette locale={locale} onClose={() => setPaletteOpen(false)} companies={companies}
          d={{ nav: d.nav, ui: d.ui }} />
      )}
    </header>
    <TabBar locale={locale} d={{ nav: d.nav, tabBar: d.tabBar }} rest={rest} />
    </>
  );
}

/** Grand menu « Rubriques » du grand écran : les espaces et leurs rubriques, puis les outils avancés.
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
        className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors cursor-pointer",
          active || open ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}>
        {label}<ChevronDown size={14} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id="menu-plus" data-testid="mega-menu"
          className="pop-in absolute inset-x-4 top-full z-50 mt-2 max-h-[calc(100dvh-6rem)] space-y-3 overflow-y-auto rounded-2xl border border-line bg-surface p-4 shadow-panel">
          {children}
        </div>
      )}
    </div>
  );
}
