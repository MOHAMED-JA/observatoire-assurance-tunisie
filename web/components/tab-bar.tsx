"use client";

import Link from "next/link";
import { Ellipsis, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/format";
import type { SiteDict } from "@/lib/i18n";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { NAV, NAV_TOOLS, PATHS, SPACES, localeHref, navKeyOf, spaceOf } from "@/lib/nav";
import { NAV_ICONS, SPACE_ICONS } from "@/lib/nav-icons";
import { cn } from "@/lib/utils";

type Key = (typeof NAV)[number];


/** Accueil, vidéo du mois, puis les rubriques les plus consultées ; les autres sont rangées sous « Plus ». */
const TABS: Key[] = ["home", "video", "market", "companies"];

type TabDict = Pick<SiteDict, "nav" | "tabBar">;

/** Barre d'onglets du bas (téléphone et tablette) : navigation seulement, toujours visible, libellés courts.
 *  Le verre dépoli est réservé à cette couche flottante ; le contenu reste opaque. */
export function TabBar({ locale, d, rest }: { locale: SiteLocale; d: TabDict; rest: string }) {
  const [sheet, setSheet] = useState(false);
  const current = navKeyOf(rest), space = spaceOf(rest)?.id;
  const isActive = (k: Key) => current === k || (space === k && current !== "video");
  const moreActive = rest !== "" && !TABS.some(isActive);
  const label = (k: Key) => (k === "video" ? d.tabBar.video : d.nav[k]);
  const item = "flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 pt-1 text-[11px] font-medium leading-[13px] transition-colors";
  return (
    <>
      <nav aria-label={d.tabBar.label} data-testid="tab-bar"
        className="glass fixed inset-x-0 bottom-0 z-40 border-t border-line pb-[env(safe-area-inset-bottom)] xl:hidden no-print">
        <ul className="mx-auto flex max-w-xl items-stretch gap-1 px-2 py-1">
          {TABS.map((k) => {
            const Icon = NAV_ICONS[k];
            const on = isActive(k);
            return (
              <li key={k} className="flex flex-1">
                <Link href={localeHref(locale, PATHS[k])} aria-current={on ? "page" : undefined}
                  className={cn(item, on ? "text-accent" : "text-ink-2 hover:text-ink")}>
                  <Icon size={22} strokeWidth={on ? 2.25 : 1.75} aria-hidden />
                  <span className="max-w-full truncate">{label(k)}</span>
                </Link>
              </li>
            );
          })}
          <li className="flex flex-1">
            <button type="button" onClick={() => setSheet(true)} aria-haspopup="dialog" aria-expanded={sheet} data-testid="tab-more"
              className={cn(item, "cursor-pointer", moreActive ? "text-accent" : "text-ink-2 hover:text-ink")}>
              <Ellipsis size={22} strokeWidth={moreActive ? 2.25 : 1.75} aria-hidden />
              <span>{d.nav.more}</span>
            </button>
          </li>
        </ul>
      </nav>
      {sheet && <MoreSheet locale={locale} d={d} rest={rest} onClose={() => setSheet(false)} />}
    </>
  );
}

/** Feuille « Plus » : les douze espaces en tuiles, puis les outils avancés. Se ferme avec Échap, le bouton Fermer ou un toucher
 *  sur le voile ; le focus revient au bouton qui l'a ouverte. */
function MoreSheet({ locale, d, rest, onClose }: { locale: SiteLocale; d: TabDict; rest: string; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || !ref.current) return;
      const f = [...ref.current.querySelectorAll<HTMLElement>("a,button")];
      const first = f[0], last = f.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; opener?.focus(); };
  }, [onClose]);
  const sd = getSpacesDict(locale), space = spaceOf(rest)?.id, current = navKeyOf(rest);
  return (
    <div className="fixed inset-0 z-50 xl:hidden">
      <button type="button" aria-hidden tabIndex={-1} onClick={onClose} className="fade-in absolute inset-0 bg-black/40 cursor-default" />
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby="sheet-title" data-testid="more-sheet"
        className="sheet-in absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-[22px] bg-page pb-[calc(env(safe-area-inset-bottom)+1rem)] shadow-panel">
        <div aria-hidden className="mx-auto mt-2 h-1.5 w-9 rounded-full bg-ink-2/40" />
        <div className="flex items-center justify-between px-4 pb-2 pt-3">
          <h2 id="sheet-title" className="text-[20px] font-semibold leading-[25px]">{d.tabBar.moreTitle}</h2>
          <button type="button" onClick={onClose} aria-label={d.tabBar.close} title={d.tabBar.close}
            className="grid h-11 w-11 place-items-center rounded-full text-ink-2 hover:text-ink cursor-pointer">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-surface-2"><X size={16} aria-hidden /></span>
          </button>
        </div>
        <ul className="grid grid-cols-2 gap-2 px-4 sm:grid-cols-3">
          {SPACES.filter((x) => x.id !== "home").map((x) => {
            const Icon = SPACE_ICONS[x.id], on = space === x.id;
            return (
              <li key={x.id}>
                <Link href={localeHref(locale, PATHS[x.keys[0]])} onClick={onClose} aria-current={on ? "page" : undefined}
                  className={cn("flex h-full min-h-[4.25rem] items-start gap-2.5 rounded-[14px] border p-2.5", on ? "border-accent bg-accent-soft" : "border-transparent bg-surface hover:border-line")}>
                  <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] bg-accent text-accent-ink"><Icon size={18} /></span>
                  <span className="min-w-0">
                    <span className={cn("block text-[15px] font-semibold leading-5", on && "text-accent")}>{sd.names[x.id]}</span>
                    <span className="mt-0.5 line-clamp-2 text-xs leading-4 text-ink-2">{sd.desc[x.id]}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
        <section aria-labelledby="sheet-tools" className="mt-3 px-4">
          <h3 id="sheet-tools" className="text-[13px] font-semibold text-ink-2">{sd.tools}</h3>
          <ul className="mt-1 flex flex-wrap gap-2">
            {NAV_TOOLS.map((k) => (
              <li key={k}><Link href={localeHref(locale, PATHS[k])} onClick={onClose} aria-current={current === k ? "page" : undefined}
                className={cn("inline-flex min-h-9 items-center rounded-full border px-3 text-[13px]", current === k ? "border-accent text-accent" : "border-line bg-surface")}>{d.nav[k]}</Link></li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
