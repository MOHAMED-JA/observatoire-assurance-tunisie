"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Languages, Menu, Moon, Sun } from "lucide-react";
import type { Locale } from "@/lib/format";
import type { Dict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const NAV = ["home", "market", "companies", "compare", "stock", "rates", "news"] as const;
const PATHS: Record<(typeof NAV)[number], string> = {
  home: "", market: "marche/", companies: "compagnies/", compare: "comparateur/", stock: "bourse/", rates: "taux/",
  news: "veille/",
};

function toggleTheme() {
  const root = document.documentElement;
  const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = current === "dark" ? "light" : "dark";
  root.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch { /* stockage indisponible : choix non mémorisé */ }
}

export function SiteHeader({ locale, d }: { locale: Locale; d: Pick<Dict, "nav" | "site" | "siteShort" | "menu" | "language" | "languageLabel" | "theme"> }) {
  const pathname = usePathname() ?? `/${locale}/`;
  const other: Locale = locale === "fr" ? "ar" : "fr";
  // Le chemin courant sans le basePath ni la langue
  const rest = pathname.replace(/^.*?\/(fr|ar)(\/|$)/, "");
  const links = NAV.map((k) => {
    const href = `/${locale}/${PATHS[k]}`;
    const active = k === "home" ? rest === "" : rest.startsWith(PATHS[k]);
    return (
      <Link key={k} href={href} aria-current={active ? "page" : undefined}
        className={cn("rounded-md px-2.5 py-1.5 text-sm hover:bg-surface-2", active ? "font-semibold text-ink" : "text-ink-2")}>
        {d.nav[k]}
      </Link>
    );
  });
  return (
    <header className="border-b border-line bg-surface">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <Link href={`/${locale}/`} className="flex items-center gap-2 font-semibold">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-accent-ink text-sm">OA</span>
          <span className="hidden sm:inline">{d.site}</span>
          <span className="sm:hidden">{d.siteShort}</span>
        </Link>
        <nav aria-label={d.menu} className="ms-4 hidden flex-wrap gap-1 lg:flex">{links}</nav>
        <div className="ms-auto flex items-center gap-1">
          <Link href={`/${other}/${rest}`} hrefLang={other} lang={other} title={d.languageLabel}
            className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-sm hover:bg-surface-2" data-testid="lang-switch">
            <Languages size={16} aria-hidden />{d.language}
          </Link>
          <button type="button" onClick={toggleTheme} aria-label={d.theme.toggle} title={d.theme.toggle}
            className="grid h-9 w-9 place-items-center rounded-md hover:bg-surface-2 cursor-pointer">
            <Moon size={16} className="dark:hidden" aria-hidden /><Sun size={16} className="hidden dark:block" aria-hidden />
          </button>
          <details className="relative lg:hidden">
            <summary className="grid h-9 w-9 cursor-pointer list-none place-items-center rounded-md hover:bg-surface-2" aria-label={d.menu}>
              <Menu size={18} aria-hidden />
            </summary>
            <nav aria-label={d.menu} className="absolute end-0 z-20 mt-2 flex w-56 flex-col rounded-lg border border-line bg-surface p-2 shadow-lg">
              {links}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
