"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChartNoAxesColumn, Megaphone } from "lucide-react";
import { Pager } from "./ui/pager";
import { fmtDayLong, type SiteLocale } from "@/lib/format";
import { getPressDict } from "@/lib/i18n-press";
import { fill } from "@/lib/i18n-plus";
import { localeHref, PATHS } from "@/lib/nav";
import { CONTEXT_TXT, type PressContext } from "@/lib/press-context-txt";
import { ORG_LOGOS } from "@/lib/news";
import { PRESS_FILTERS, fillsFrame, filterPress, headline, isRecent, pressName, pressOrg, pressSite, pressTitle, type PressFilter, type PressItem } from "@/lib/press";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Cartes par page, sous l'article à la une. */
const PAGE = 6;

/** Photo de l'éditeur, décorative (le titre la décrit) ; sans photo, le logo de la compagnie ou de l'organisme. */
export function PressPhoto({ item, eager, className }: { item: PressItem; eager?: boolean; className?: string }) {
  const fill = fillsFrame(item);
  const src = `${BASE}/${item.image ?? item.logo ?? ORG_LOGOS[pressOrg(item)]?.logo ?? "favicon.svg"}`;
  return (
    <div className={cn("relative overflow-hidden bg-surface-2", className)}>
      {/* photo verticale ou affiche : entière, sur un fond flou tiré d'elle-même */}
      {item.image && !fill && <span aria-hidden className="absolute -inset-4 bg-cover bg-center opacity-50 blur-xl" style={{ backgroundImage: `url("${src}")` }} />}
      {/* eslint-disable-next-line @next/next/no-img-element -- export statique, photos déjà réduites */}
      <img src={src} alt="" width={item.largeur ?? 400} height={item.hauteur ?? 250}
        loading={eager ? "eager" : "lazy"} decoding="async"
        className={cn("absolute inset-0 size-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none",
          item.image ? fill ? "object-cover" : "object-contain" : "bg-white object-contain p-4 sm:px-[22%] sm:py-10")} />
    </div>
  );
}

function Meta({ item, locale, now }: { item: PressItem; locale: SiteLocale; now: Date | null }) {
  const t = getPressDict(locale), org = pressOrg(item);
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
      <span className={cn("rounded-full px-2.5 py-1 font-semibold text-ink", org === "FTUSA"
        ? "bg-[color-mix(in_oklab,var(--series-2)_18%,transparent)]" : org === "SOCIETES" ? "bg-[color-mix(in_oklab,var(--series-1)_18%,transparent)]" : "bg-[color-mix(in_oklab,var(--series-3)_18%,transparent)]")}>{pressName(item, t.org)}</span>
      {item.date && <time dateTime={item.date} className="tabular">{fmtDayLong(item.date, locale)}</time>}
      {item.avis && <span className="inline-flex items-center gap-1"><Megaphone size={13} aria-hidden />{t.notice}</span>}
      {now && isRecent(item.date, now) && <span className="rounded-full bg-accent px-2.5 py-1 font-semibold text-accent-ink">{t.isNew}</span>}
    </p>
  );
}

type Item = PressItem & { contexte?: PressContext };

/** Sous la nouvelle : trois chiffres publiés de la compagnie et le chapitre du Grand Livre qui explique le sujet. */
function Context({ c, locale }: { c: PressContext; locale: SiteLocale }) {
  const t = CONTEXT_TXT[locale], lien = "relative z-10 inline-flex min-h-11 items-center gap-2 text-accent underline underline-offset-2 md:min-h-8";
  return (
    <div data-testid="press-context" className="col-span-full border-t border-line px-3.5 py-3 text-sm sm:px-4">
      {c.societe && (
        <>
          <dl className="grid grid-cols-3 gap-x-3">
            {c.societe.reperes.map((r) => <div key={r.label} className="flex flex-col justify-between"><dt className="text-xs text-ink-2">{r.label}</dt><dd className="tabular font-semibold">{r.nom}</dd></div>)}
          </dl>
          <Link href={`/${locale}/compagnies/${c.societe.id}/`} className={lien}><ChartNoAxesColumn size={15} aria-hidden className="shrink-0" />{fill(t.fiche, { s: c.societe.nom })}</Link>
        </>
      )}
      {c.chapitre && (
        <p><Link href={localeHref(locale, `${PATHS.learn}cours/${c.chapitre.id}/`)} hrefLang={locale === "en" ? "fr" : undefined} className={lien}><BookOpen size={15} aria-hidden className="shrink-0" />
          <span>{fill(t.lire, { n: c.chapitre.n, t: "" })}<span lang="fr">{c.chapitre.titre}</span></span></Link></p>
      )}
    </div>
  );
}

function Article({ item, locale, now, lead }: { item: Item; locale: SiteLocale; now: Date | null; lead?: boolean }) {
  const t = getPressDict(locale), title = pressTitle(item, locale), H = lead ? "h2" : "h3";
  return (
    <article data-testid={lead ? "press-lead" : "press-card"}
      className={cn("group relative overflow-hidden rounded-2xl border border-line bg-surface shadow-panel transition-colors focus-within:border-accent hover:border-accent",
        lead ? "grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : cn("flex flex-col", !item.document && "max-sm:grid max-sm:grid-cols-[7.5rem_minmax(0,1fr)]"))}>
      <PressPhoto item={item} eager={lead} className={lead ? "aspect-[16/10] md:aspect-auto md:min-h-[21rem]" : item.document ? "aspect-[16/10]" : "max-sm:min-h-32 sm:aspect-[16/10]"} />
      <div className={cn("flex min-w-0 flex-1 flex-col", lead ? "justify-center gap-3 p-5 md:p-7" : "gap-2 p-3.5 sm:p-4")}>
        {lead && <p className="text-xs font-semibold text-accent">{t.headline}</p>}
        <Meta item={item} locale={locale} now={now} />
        <H className={cn("text-balance font-semibold leading-snug", lead ? "font-display text-lg md:text-2xl md:leading-tight" : "line-clamp-5 text-[0.95rem] sm:line-clamp-4 sm:text-base")}>
          {/* toute la carte ouvre l'article chez son éditeur */}
          <a href={item.document ? `${BASE}/${item.document}` : item.url} target="_blank" rel="noopener" lang={title.lang} dir={title.lang === "ar" ? "rtl" : "ltr"} className="block after:absolute after:inset-0 focus-visible:outline-none">
            {title.text}<span className="sr-only" lang={locale}> {t.newTab}</span>
          </a>
        </H>
        {item.extrait && <p lang={item.langue} dir={item.langue === "ar" ? "rtl" : "ltr"} className={cn("text-sm leading-relaxed text-ink-2", lead ? "line-clamp-4 md:line-clamp-6" : cn("line-clamp-3", !item.document && item.source_id !== "cmf_communiques" && "max-sm:hidden"))}>{item.extrait}</p>}
        {item.credit_photo && <p className="text-xs text-ink-2">{t.photo.replace("{s}", "")}<bdi lang="fr">{item.credit_photo}</bdi></p>}
        {item.droits && (
          <div data-testid="press-rights" className="flex flex-col gap-1 text-xs leading-relaxed text-ink">
            {item.auteur && <p>{t.by}<bdi lang="fr" className="font-semibold">{item.auteur}</bdi></p>}
            <p lang="fr" dir="ltr" className="rtl:text-right">{item.droits}</p>
            <a href={item.url} target="_blank" rel="noopener" className="relative z-10 inline-flex min-h-6 items-center self-start text-accent underline underline-offset-2">
              {t.original}<span className="sr-only"> {t.newTab}</span>
            </a>
          </div>
        )}
        <p aria-hidden className={cn("mt-auto inline-flex items-center gap-1 pt-1 text-sm font-medium text-accent", !lead && !item.document && "max-sm:hidden")}>
          {item.document ? t.readDoc.replace("{n}", String(item.pages)) : t.read.replace("{s}", pressSite(item))}<ArrowUpRight size={15} className="rtl:-scale-x-100" />
        </p>
      </div>
      {item.contexte && (item.contexte.societe || item.contexte.chapitre) && <Context c={item.contexte} locale={locale} />}
    </article>
  );
}

/** Actualités de la FTUSA, du CGA et des compagnies : un article à la une, puis des cartes par pages de six. */
export function PressWall({ locale, items }: { locale: SiteLocale; items: Item[] }) {
  const t = getPressDict(locale);
  const [f, setF] = useState<PressFilter>("tout");
  const [page, setPage] = useState(0);
  const [now, setNow] = useState<Date | null>(null);   // « Nouveau » dépend du jour de lecture, pas de celui de la construction
  useEffect(() => {
    setNow(new Date());
    const q = new URLSearchParams(window.location.search).get("source");
    if ((PRESS_FILTERS as readonly string[]).includes(q ?? "")) setF(q as PressFilter);
  }, []);
  const choose = (x: PressFilter) => {
    setF(x); setPage(0);
    window.history.replaceState(null, "", `${window.location.pathname}${x === "tout" ? "" : `?source=${x}`}`);
  };
  const shown: Item[] = filterPress(items, f), lead: Item | undefined = headline(shown), rest = shown.filter((n) => n !== lead);
  return (
    <div>
      <div role="group" aria-label={t.filter} className="mb-4 flex flex-wrap gap-2 no-print">
        {PRESS_FILTERS.map((x) => (
          <button key={x} type="button" aria-pressed={f === x} data-testid={`press-${x}`} onClick={() => choose(x)}
            className={cn("inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors md:min-h-9",
              f === x ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface text-ink hover:border-accent")}>
            {t.filters[x]}<span className={cn("tabular text-xs", f !== x && "text-ink-2")}>{filterPress(items, x).length}</span>
          </button>
        ))}
      </div>
      {!lead ? <p className="text-ink-2">{t.empty}</p> : (
        <>
          {page === 0 && <Article item={lead} locale={locale} now={now} lead />}
          <div id="press-list" className="mt-4 grid scroll-mt-24 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {rest.slice(page * PAGE, (page + 1) * PAGE).map((n) => <Article key={n.source_id + n.cle} item={n} locale={locale} now={now} />)}
          </div>
          <Pager locale={locale} page={page} pages={Math.ceil(rest.length / PAGE)} onPage={setPage} anchor="press-list" />
        </>
      )}
      <p className="mt-5 max-w-[90ch] text-xs leading-relaxed text-ink-2">{t.credit}</p>
    </div>
  );
}
