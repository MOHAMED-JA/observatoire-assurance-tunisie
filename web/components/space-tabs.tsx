"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitCompare, Landmark, Scale, Search, Star, type LucideIcon } from "lucide-react";
import type { SiteLocale } from "@/lib/format";
import type { SiteDict } from "@/lib/i18n";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { NAV_ICONS } from "@/lib/nav-icons";
import { NAV_TOOLS, PATHS, REG_PAGES, localeHref, navKeyOf, spaceOf, stripLocale } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Onglets de l'espace affiché, sous l'en-tête : passer d'une rubrique voisine à l'autre sans rouvrir le menu.
 *  Des boutons, tous visibles : sur téléphone, deux par ligne plutôt qu'une rangée à faire glisser. */
export function SpaceTabs({ locale, nav }: { locale: SiteLocale; nav: SiteDict["nav"] }) {
  const rest = stripLocale(usePathname() ?? "");
  const t = getSpacesDict(locale);
  const space = spaceOf(rest), key = navKeyOf(rest);
  const tool = (NAV_TOOLS as readonly string[]).includes(key ?? "");
  if (rest.includes("fiche/") || rest.includes("dossier/")) return null;
  let items: { href: string; label: string; on: boolean; id: string; icon: LucideIcon }[];
  if (space?.id === "regulation") {
    const sub = REG_PAGES.find((p) => rest.startsWith(PATHS.regulation + p));
    const search = rest.startsWith(PATHS.search);
    items = [{ href: PATHS.regulation, label: t.reg.list, on: !sub && !search, id: "reg-list-link", icon: Scale },
      ...REG_PAGES.map((p) => ({ href: PATHS.regulation + p, label: t.reg[p], on: sub === p, id: { "code-essentiel/": "code-link", "lois-de-finances/": "lf-link", "comparer/": "versions-link" }[p], icon: { "code-essentiel/": Star, "lois-de-finances/": Landmark, "comparer/": GitCompare }[p] })),
      { href: PATHS.search, label: t.reg.search, on: search, id: "semantic-link", icon: Search }];
  } else {
    const keys = space?.keys ?? (tool ? NAV_TOOLS : []);
    items = keys.map((k) => ({ href: PATHS[k], label: t.short[k] ?? nav[k], on: k === key, id: `space-${k}`, icon: NAV_ICONS[k] }));
  }
  if (items.length < 2) return null;
  const name = space ? t.names[space.id] : t.tools;
  return (
    <nav aria-label={t.tabsLabel.replace("{s}", name)} data-testid="space-tabs" className="-mt-2 mb-5 no-print">
      <ul className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
        {items.map(({ icon: Icon, ...x }) => (
          <li key={x.id} className="max-md:odd:last:col-span-2">
            <Link href={localeHref(locale, x.href)} aria-current={x.on ? "page" : undefined} data-testid={x.id}
              className={cn("nav-btn flex h-full min-h-11 items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-medium leading-tight transition-colors md:rounded-full md:px-3.5",
                x.on ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink shadow-panel hover:border-accent hover:text-accent")}>
              <Icon size={17} aria-hidden className={cn("shrink-0", !x.on && "text-accent")} />{x.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
