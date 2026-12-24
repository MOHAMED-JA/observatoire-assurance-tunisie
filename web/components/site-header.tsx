"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { BrandMark } from "./brand";
import { CommandPalette, type PaletteCompany } from "./command-palette";
import { LanguageMenu } from "./language-menu";
import { MegaMenu } from "./mega-menu";
import { InstallButton } from "./pwa";
import { TabBar } from "./tab-bar";
import { ThemeMenu } from "./theme-menu";
import type { SiteLocale } from "@/lib/format";
import type { SiteDict } from "@/lib/i18n";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { BAR_SPACES, BAR_WIDE_ONLY, PATHS, SPACES, localeHref, navKeyOf, spaceOf, stripLocale, type SpaceId } from "@/lib/nav";
import { cn } from "@/lib/utils";

type HeaderDict = Pick<SiteDict, "nav" | "site" | "siteShort" | "siteCountry" | "menu" | "ui" | "tabBar" | "theme" | "navGroups" | "navDesc">;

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
          <MegaMenu key={pathname} locale={locale} d={d} rest={rest} space={space} current={key}
            active={(!!key || !!space) && key !== "home" && key !== "video" && (!inBar(space) || BAR_WIDE_ONLY.includes(space!))} />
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
