"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { SiteLocale } from "@/lib/format";
import type { SiteDict } from "@/lib/i18n";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { NAV_TOOLS, PATHS, REG_PAGES, SPACES, localeHref, type NAV, type SpaceId } from "@/lib/nav";
import { NAV_ICONS, SPACE_ICONS } from "@/lib/nav-icons";
import { cn } from "@/lib/utils";

type Dict = Pick<SiteDict, "nav" | "navDesc" | "navGroups">;
type Key = (typeof NAV)[number];
interface Card { href: string; label: string; desc: string; Icon: LucideIcon; on: boolean }

const LIST = SPACES.filter((x) => x.id !== "home");

/** Grand menu « Rubriques » du grand écran : les espaces à gauche, les pages de l'espace choisi en cartes à droite, les outils
 *  avancés en bas. S'ouvre au clic, se ferme avec Échap, un clic à l'extérieur ou en changeant de page. */
export function MegaMenu({ locale, d, rest, space, current, active }: { locale: SiteLocale; d: Dict; rest: string; space?: SpaceId; current?: Key; active: boolean }) {
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<SpaceId>(space && space !== "home" ? space : "market");
  const ref = useRef<HTMLDivElement>(null), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sd = getSpacesDict(locale);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); ref.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { clearTimeout(timer.current); document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  // petit délai au survol : la souris peut aller en biais vers les cartes sans changer d'espace
  const hover = (id: SpaceId) => { clearTimeout(timer.current); timer.current = setTimeout(() => setChosen(id), 110); };
  const pick = (id: SpaceId) => { clearTimeout(timer.current); setChosen(id); };
  const onArrows = (e: React.KeyboardEvent) => {
    const i = LIST.findIndex((x) => x.id === chosen);
    const to = e.key === "ArrowDown" ? (i + 1) % LIST.length : e.key === "ArrowUp" ? (i - 1 + LIST.length) % LIST.length : e.key === "Home" ? 0 : e.key === "End" ? LIST.length - 1 : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(LIST[to]!.id);
    ref.current?.querySelector<HTMLElement>(`#espace-${LIST[to]!.id}`)?.focus();
  };

  const cards: Card[] = chosen === "regulation"
    ? [
      { href: PATHS.regulation, label: sd.reg.list, desc: d.navDesc.regulation, Icon: NAV_ICONS.regulation, on: current === "regulation" && !REG_PAGES.some((p) => rest.includes(p)) },
      ...REG_PAGES.map((p) => ({ href: PATHS.regulation + p, label: sd.reg[p], desc: sd.regDesc[p], Icon: NAV_ICONS[p === "code-essentiel/" ? "story" : p === "comparer/" ? "news" : "legal"], on: rest.includes(p) })),
      { href: PATHS.search, label: sd.reg.search, desc: d.navDesc.search, Icon: NAV_ICONS.search, on: rest.startsWith(PATHS.search) },
    ]
    : LIST.find((x) => x.id === chosen)!.keys.map((k) => ({ href: PATHS[k], label: sd.short[k] ?? d.nav[k], desc: d.navDesc[k], Icon: NAV_ICONS[k], on: current === k }));

  return (
    <div ref={ref}>
      <button type="button" aria-expanded={open} aria-controls="menu-plus" onClick={() => setOpen((v) => !v)} data-testid="nav-more"
        className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1.5 text-sm transition-colors cursor-pointer",
          active || open ? "bg-accent-soft font-medium text-accent" : "text-ink-2 hover:bg-surface-2 hover:text-ink")}>
        {d.navGroups.all}<ChevronDown size={14} aria-hidden className={cn("transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div id="menu-plus" data-testid="mega-menu"
          className="pop-in absolute inset-x-4 top-full z-50 mt-2 max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-3xl border border-line bg-surface shadow-panel">
          <div className="grid grid-cols-[16rem_minmax(0,1fr)]">
            <div role="tablist" aria-orientation="vertical" aria-label={d.navGroups.all} onKeyDown={onArrows}
              className="flex flex-col gap-0.5 bg-linear-to-b from-night-2 to-night p-3">
              {LIST.map(({ id }) => {
                const Icon = SPACE_ICONS[id], on = chosen === id;
                return (
                  <button key={id} id={`espace-${id}`} type="button" role="tab" aria-selected={on} aria-controls="espace-pages" tabIndex={on ? 0 : -1}
                    onClick={() => pick(id)} onMouseEnter={() => hover(id)} onMouseLeave={() => clearTimeout(timer.current)}
                    className={cn("flex min-h-10 items-center gap-3 rounded-xl px-3 text-start text-[15px] transition-colors cursor-pointer",
                      on ? "bg-white font-semibold text-[#0a1a3f]" : "text-night-ink hover:bg-white/10")}>
                    <Icon size={18} aria-hidden className="shrink-0" />
                    <span className="flex-1">{sd.names[id]}</span>
                    {space === id && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-flag" />}
                  </button>
                );
              })}
            </div>
            <div className="flex min-w-0 flex-col">
              <div id="espace-pages" role="tabpanel" aria-labelledby={`espace-${chosen}`} className="flex-1 p-6">
                <div key={chosen} className="fade-in">
                  <h2 className="font-display text-[22px] font-semibold leading-7">{sd.names[chosen]}</h2>
                  <p className="mt-0.5 text-sm text-ink-2">{sd.desc[chosen]}</p>
                  <ul className={cn("mt-5 grid gap-3", cards.length > 4 ? "grid-cols-3" : "grid-cols-2")}>
                    {cards.map(({ href, label, desc, Icon, on }) => (
                      <li key={href}>
                        <Link href={localeHref(locale, href)} aria-current={on ? "page" : undefined}
                          className={cn("group flex h-full items-start gap-3.5 rounded-2xl border p-4 transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-accent hover:shadow-panel motion-reduce:hover:translate-y-0",
                            cards.length > 4 ? "min-h-24" : "min-h-32 p-5", on ? "border-accent bg-accent-soft" : "border-line bg-page")}>
                          <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-ink"><Icon size={20} /></span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold leading-5">{label}</span>
                            <span className="mt-1 block text-[13px] leading-[18px] text-ink-2">{desc}</span>
                          </span>
                          <ArrowRight size={16} aria-hidden className="mt-0.5 shrink-0 text-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 rtl:rotate-180" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <section aria-labelledby="menu-tools" className="flex flex-wrap items-center gap-2 border-t border-line px-6 py-3.5">
                <h2 id="menu-tools" className="me-1 text-[13px] font-semibold text-ink-2">{sd.tools}</h2>
                {NAV_TOOLS.map((k) => {
                  const Icon = NAV_ICONS[k], on = current === k;
                  return <Link key={k} href={localeHref(locale, PATHS[k])} aria-current={on ? "page" : undefined}
                    className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors", on ? "bg-accent text-accent-ink" : "bg-surface-2 hover:bg-accent hover:text-accent-ink")}><Icon size={14} aria-hidden />{d.nav[k]}</Link>;
                })}
              </section>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
