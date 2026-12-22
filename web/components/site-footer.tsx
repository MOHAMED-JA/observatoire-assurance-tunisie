import Link from "next/link";
import { AuthorCredit } from "./author-credit";
import { FrTag } from "./fr-tag";
import { BrandMark } from "./brand";
import type { SiteLocale } from "@/lib/format";
import { fmtDateTime, colon } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { NAV_ABOUT, NAV_GROUPS, PATHS, localeHref, type NavKey } from "@/lib/nav";
import { NAV_ICONS } from "@/lib/nav-icons";
import type { Meta } from "@/lib/types";

/** Pied de page : présentation du site à gauche, puis les rubriques regroupées par thème (mêmes groupes que le grand
 *  menu « Rubriques »), et une barre basse avec la dernière collecte réussie. */
export function SiteFooter({ locale, meta }: { locale: SiteLocale; meta: Meta }) {
  const d = getDict(locale);
  const [data, follow, tools, learn] = NAV_GROUPS;
  const columns: { id: string; title: string; keys: readonly NavKey[] }[][] = [
    [{ id: data.id, title: d.navGroups[data.id], keys: data.keys }],
    [{ id: follow.id, title: d.navGroups[follow.id], keys: follow.keys }],
    [{ id: tools.id, title: d.navGroups[tools.id], keys: tools.keys }, { id: learn.id, title: d.navGroups[learn.id], keys: learn.keys }],
    [{ id: "about", title: d.ui.footerAbout, keys: NAV_ABOUT }],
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
            {columns.map((col, i) => (
              <div key={i} className="space-y-8">
                {col.map((g) => (
                  <nav key={g.id} aria-label={g.title}>
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-white rtl:tracking-normal">{g.title}</p>
                    <ul className="space-y-0.5">
                      {g.keys.map((k) => {
                        const Icon = NAV_ICONS[k];
                        return (
                          <li key={k}>
                            <Link href={localeHref(locale, PATHS[k])}
                              className="group -mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-night-ink-2 transition-colors hover:bg-white/5 hover:text-white">
                              <Icon size={14} aria-hidden className="shrink-0 opacity-60 transition-opacity group-hover:opacity-100" />
                              <span>{d.nav[k]}<FrTag locale={locale} path={PATHS[k]} /></span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                ))}
              </div>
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
