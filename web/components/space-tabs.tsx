"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { SiteLocale } from "@/lib/format";
import type { SiteDict } from "@/lib/i18n";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { NAV_TOOLS, PATHS, REG_PAGES, localeHref, navKeyOf, spaceOf, stripLocale } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Onglets de l'espace affiché, sous l'en-tête : passer d'une rubrique voisine à l'autre sans rouvrir le menu. */
export function SpaceTabs({ locale, nav }: { locale: SiteLocale; nav: SiteDict["nav"] }) {
  const rest = stripLocale(usePathname() ?? "");
  const t = getSpacesDict(locale);
  const ref = useRef<HTMLUListElement>(null);
  const space = spaceOf(rest), key = navKeyOf(rest);
  const tool = (NAV_TOOLS as readonly string[]).includes(key ?? "");
  // sur téléphone, l'onglet ouvert est ramené dans la partie visible de la rangée
  useEffect(() => {
    const ul = ref.current, a = ul?.querySelector<HTMLElement>("[aria-current]");
    if (ul && a) ul.scrollLeft += a.getBoundingClientRect().left + a.offsetWidth / 2 - (ul.getBoundingClientRect().left + ul.clientWidth / 2);
  }, [rest]);
  if (rest.includes("fiche/")) return null;
  let items: { href: string; label: string; on: boolean; id: string }[];
  if (space?.id === "regulation") {
    const sub = REG_PAGES.find((p) => rest.startsWith(PATHS.regulation + p));
    const search = rest.startsWith(PATHS.search);
    items = [{ href: PATHS.regulation, label: t.reg.list, on: !sub && !search, id: "reg-list-link" },
      ...REG_PAGES.map((p) => ({ href: PATHS.regulation + p, label: t.reg[p], on: sub === p, id: { "code-essentiel/": "code-link", "lois-de-finances/": "lf-link", "comparer/": "versions-link" }[p] })),
      { href: PATHS.search, label: t.reg.search, on: search, id: "semantic-link" }];
  } else {
    const keys = space?.keys ?? (tool ? NAV_TOOLS : []);
    items = keys.map((k) => ({ href: PATHS[k], label: t.short[k] ?? nav[k], on: k === key, id: `space-${k}` }));
  }
  if (items.length < 2) return null;
  const name = space ? t.names[space.id] : t.tools;
  return (
    <nav aria-label={t.tabsLabel.replace("{s}", name)} data-testid="space-tabs" className="-mx-4 -mt-3 mb-5 border-b border-line no-print">
      <ul ref={ref} className="flex gap-1 overflow-x-auto px-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((x) => (
          <li key={x.id} className="shrink-0">
            <Link href={localeHref(locale, x.href)} aria-current={x.on ? "page" : undefined} data-testid={x.id}
              className={cn("-mb-px flex min-h-11 items-center whitespace-nowrap border-b-2 px-2.5 text-sm transition-colors",
                x.on ? "border-accent font-semibold text-accent" : "border-transparent text-ink-2 hover:border-line hover:text-ink")}>{x.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
