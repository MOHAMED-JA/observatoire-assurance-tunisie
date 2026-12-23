"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import Link from "next/link";
import { ScrollText } from "lucide-react";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import type { SiteLocale } from "@/lib/format";
import { fmtDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { FRISE_DEFAULT, FRISE_GROUPS, chartMarks, eventsByYear, parseGroups, type FriseEvent, type FriseGroup, type FriseMark } from "@/lib/frise";
import { PATHS, localeHref } from "@/lib/nav";
import { useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";

const TXT = {
  fr: {
    toggle: "Textes réglementaires sur les graphiques",
    toggleSub: "Une ligne verticale marque chaque année où un texte est paru ; le nombre indique combien.",
    groups: { lf: "Lois de finances", lois: "Lois, décrets et arrêtés", cga: "Règlements, décisions, avis et circulaires", lbaft: "Lutte contre le blanchiment" },
    title: "Frise des textes réglementaires, {from}-{to}",
    sub: "Textes de la rubrique Réglementation, placés sur l'année de leur date (une loi de finances sur l'année qu'elle régit). Une coïncidence de dates ne prouve pas qu'un texte a fait varier les chiffres.",
    none: "Aucun texte des groupes choisis sur ces années.",
    count: "{n} texte(s)",
    mark: "{n} texte(s) réglementaire(s) en {y}",
  },
  ar: {
    toggle: "النصوص الترتيبية على الرسوم البيانية",
    toggleSub: "خط عمودي يميز كل سنة صدر فيها نص، والرقم يبين عددها.",
    groups: { lf: "قوانين المالية", lois: "القوانين والأوامر والقرارات", cga: "التراتيب والقرارات والآراء والمناشير", lbaft: "مكافحة غسل الأموال" },
    title: "التسلسل الزمني للنصوص الترتيبية، {from}-{to}",
    sub: "نصوص قسم التشريع موضوعة على سنة تاريخها (قانون المالية على السنة التي ينظمها). تزامن التواريخ لا يثبت أن نصا غير الأرقام.",
    none: "لا توجد نصوص من المجموعات المختارة في هذه السنوات.",
    count: "{n} نص",
    mark: "{n} نص ترتيبي في {y}",
  },
  en: {
    toggle: "Regulatory texts on the charts",
    toggleSub: "A vertical line marks every year in which a text was issued; the number says how many.",
    groups: { lf: "Finance laws", lois: "Laws, decrees and orders", cga: "Regulations, decisions, opinions and circulars", lbaft: "Anti-money laundering" },
    title: "Timeline of regulatory texts, {from}–{to}",
    sub: "Texts of the Regulation section, placed on the year of their date (a finance law on the year it governs). Titles are in French, as in the original texts. Matching dates do not prove that a text changed the figures.",
    none: "No text of the chosen groups in these years.",
    count: "{n} text(s)",
    mark: "{n} regulatory text(s) in {y}",
  },
} as const;

type Ctx = { events: FriseEvent[]; enabled: boolean; groups: FriseGroup[] };
const FriseContext = createContext<Ctx | null>(null);

type State = Ctx & { setEnabled: (v: boolean) => void; setGroups: (v: FriseGroup[]) => void };
const StateContext = createContext<State | null>(null);

/** Partage la frise entre les graphiques d'une page ; l'état est gardé dans l'adresse (?textes=1&frise=lf,cga). */
export function FriseProvider({ events, children }: { events: FriseEvent[]; children: ReactNode }) {
  const [enabled, setEnabled] = useUrlState<boolean>("textes", false, (r) => (r === "1" ? true : r === "0" ? false : undefined), (v) => (v ? "1" : "0"));
  const [groups, setGroups] = useUrlState<FriseGroup[]>("frise", FRISE_DEFAULT, parseGroups, (v) => v.join(","));
  const ctx = useMemo(() => ({ events, enabled, groups }), [events, enabled, groups]);
  return (
    <FriseContext.Provider value={ctx}>
      <StateContext.Provider value={{ ...ctx, setEnabled, setGroups }}>{children}</StateContext.Provider>
    </FriseContext.Provider>
  );
}

/** Repères du graphique dont l'axe est `categories` (années) ; undefined hors d'une page à frise ou option coupée. */
export function useFriseMarks(categories: readonly string[], locale: SiteLocale): (FriseMark & { label: string })[] | undefined {
  const ctx = useContext(FriseContext);
  return useMemo(() => {
    if (!ctx?.enabled) return undefined;
    return chartMarks(ctx.events, ctx.groups, categories).map((m) => ({ ...m, label: t(TXT[locale].mark, { n: m.n, y: m.x }) }));
  }, [ctx, categories, locale]);
}

export function FriseToggle({ locale }: { locale: SiteLocale }) {
  const s = useContext(StateContext);
  if (!s) return null;
  const L = TXT[locale];
  const count = (g: FriseGroup) => s.events.filter((e) => e.group === g).length;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 no-print" data-testid="frise-toggle">
      <label className="flex cursor-pointer items-start gap-2">
        <input type="checkbox" checked={s.enabled} onChange={(e) => s.setEnabled(e.target.checked)} data-testid="frise-on"
          className="mt-0.5 size-4 accent-[var(--accent)]" />
        <span className="flex flex-wrap items-baseline gap-x-3">
          <span className="flex items-center gap-1.5 text-sm font-medium"><ScrollText size={15} aria-hidden className="text-accent" />{L.toggle}</span>
          <span className="block text-xs text-ink-2">{L.toggleSub}</span>
        </span>
      </label>
      {s.enabled && (
        <fieldset className="mt-3 flex flex-wrap gap-x-4 gap-y-2 ps-6">
          <legend className="sr-only">{L.toggle}</legend>
          {FRISE_GROUPS.map((g) => (
            <label key={g} className="flex cursor-pointer items-center gap-1.5 text-sm">
              <input type="checkbox" checked={s.groups.includes(g)} data-testid={`frise-group-${g}`}
                onChange={(e) => s.setGroups(e.target.checked ? FRISE_GROUPS.filter((x) => x === g || s.groups.includes(x)) : s.groups.filter((x) => x !== g))}
                className="size-4 accent-[var(--accent)]" />
              {L.groups[g]} <span className="tabular text-xs text-ink-2">({count(g)})</span>
            </label>
          ))}
        </fieldset>
      )}
    </div>
  );
}

/** Liste des textes par année, sur l'intervalle des graphiques de la page (texte de la frise, avec les liens). */
export function FriseList({ locale, from, to }: { locale: SiteLocale; from: number; to: number }) {
  const s = useContext(StateContext);
  if (!s?.enabled) return null;
  const L = TXT[locale];
  // les titres officiels n'existent qu'en français et en arabe
  const title = (e: FriseEvent) => e.titre[locale === "ar" ? "ar" : "fr"];
  const years = eventsByYear(s.events, s.groups, from, to);
  return (
    <Card data-testid="frise-list">
      <CardHeader><div><CardTitle>{t(L.title, { from, to })}</CardTitle><CardDescription>{L.sub}</CardDescription></div></CardHeader>
      {!years.length ? <p className="text-sm text-ink-2">{L.none}</p> : (
        <ol className="relative space-y-5 border-s-2 border-line ps-5">
          {years.map(([y, evs]) => (
            <li key={y} data-testid={`frise-year-${y}`}>
              <span aria-hidden className="absolute -start-[7px] mt-1.5 size-3 rounded-full border-2 border-surface bg-accent" />
              <p className="flex items-baseline gap-2"><span className="tabular font-semibold">{y}</span><span className="text-xs text-ink-2">{t(L.count, { n: evs.length })}</span></p>
              <ul className="mt-1.5 space-y-1.5">
                {evs.map((e) => (
                  <li key={e.slug} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm">
                    <Badge variant="outline" className={cn(e.group === "lf" && "border-accent/40")}>{L.groups[e.group]}</Badge>
                    <Link href={localeHref(locale, `${PATHS.regulation}${e.slug}/`)} className="text-accent hover:underline"
                      lang={/[؀-ۿ]/.test(title(e)) ? "ar" : "fr"}>{title(e)}</Link>
                    {e.date && <span className="text-xs text-ink-2">{fmtDate(e.date, locale)}</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
