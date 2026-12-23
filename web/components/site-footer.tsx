import Link from "next/link";
import { AuthorCredit } from "./author-credit";
import { BrandMark } from "./brand";
import type { SiteLocale } from "@/lib/format";
import { fmtDateTime, colon } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { NAV_ABOUT, NAV_TOOLS, PATHS, SPACES, localeHref, type NavKey } from "@/lib/nav";
import { NAV_ICONS } from "@/lib/nav-icons";
import type { Meta } from "@/lib/types";

/** Pied de page : présentation du site à gauche, puis les espaces du menu, les outils avancés et les pages sur
 *  les données, et une barre basse avec la dernière collecte réussie. */
export function SiteFooter({ locale, meta }: { locale: SiteLocale; meta: Meta }) {
  const d = getDict(locale);
  const sd = getSpacesDict(locale);
  const item = (k: NavKey, label: string) => ({ k, label });
  const half = Math.ceil(SPACES.length / 2);
  const spaces = SPACES.map((x) => item(x.keys[0], sd.names[x.id]));
  const columns = [
    { id: "spaces", title: d.navGroups.all, items: spaces.slice(0, half), more: spaces.slice(half) },
    { id: "tools", title: sd.tools, items: NAV_TOOLS.map((k) => item(k, d.nav[k])) },
    { id: "about", title: d.ui.footerAbout, items: NAV_ABOUT.map((k) => item(k, d.nav[k])) },
  ];
  const last = fmtDateTime(meta.derniere_collecte_reussie, locale);
  return (
    <footer className="no-print relative bg-night text-night-ink">
      {/* liseré dégradé en haut du pied de page */}
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent" />
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-12 2xl:max-w-[96rem]">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,23rem)_1fr] lg:gap-14">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <BrandMark flagTitle={d.ui.flag} />
              <span className="font-display text-[15px] font-medium tracking-tight">{d.site}</span>
            </div>
            <p className="text-sm leading-6 text-night-ink-2">{d.disclaimer}</p>
            <div className="pt-1"><AuthorCredit label={d.ui.author} linkLabel={d.ui.authorLink} /></div>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4">
            {columns.map((g) => (
              <nav key={g.id} aria-label={g.title} className={g.more ? "col-span-2" : undefined}>
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white rtl:tracking-normal">{g.title}</p>
                <div className={g.more ? "grid grid-cols-2 gap-x-6" : undefined}>
                  {[g.items, ...(g.more ? [g.more] : [])].map((list, i) => (
                    <ul key={i} className="space-y-0.5">
                      {list.map(({ k, label }) => {
                        const Icon = NAV_ICONS[k];
                        return (
                          <li key={k}>
                            <Link href={localeHref(locale, PATHS[k])}
                              className="group -mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-night-ink-2 transition-colors hover:bg-white/5 hover:text-white">
                              <Icon size={14} aria-hidden className="shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                              <span>{label}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ))}
                </div>
              </nav>
            ))}
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-night-ink-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-center gap-2">
            <span aria-hidden className={last ? "h-2 w-2 rounded-full bg-emerald-400" : "h-2 w-2 rounded-full bg-night-ink-2"} />
            {d.lastUpdate}{colon(locale)} {last ?? d.na}
          </p>
          <p>{d.site}</p>
        </div>
      </div>
    </footer>
  );
}
