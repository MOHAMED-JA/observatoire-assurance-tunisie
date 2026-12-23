import type { ReactNode } from "react";
import type { SiteLocale } from "@/lib/format";
import { fmtDate, fmtMonth, fmtNumber, pctSign } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { CardButton } from "./card-button";
import { SourceNote, sourceLabel } from "./source-note";

export function KpiTile({ locale, label, value, digits = 2, unit, asOf, change, changeLabel, sourceId, url, published,
  collected, calculated, hint, testId, monthly, changeLink }: {
  locale: SiteLocale; label: string; value: number | string | null; digits?: number; unit?: string; asOf?: string | null;
  change?: number | null; changeLabel?: string; sourceId: string; url?: string | null; published?: string | null;
  collected?: string | null; calculated?: boolean; hint?: string; testId?: string; monthly?: boolean;
  /** lien « Pourquoi ? » vers la décomposition de la variation */
  changeLink?: ReactNode;
}) {
  const d = getDict(locale);
  const text = fmtNumber(value, locale, digits);
  const day = asOf ? (monthly ? fmtMonth(asOf, locale) : fmtDate(asOf, locale)) ?? asOf : null;
  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-4 shadow-panel sm:p-5 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent/40" data-testid={testId}>
      <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-accent/70 via-accent/20 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <p className={cn("text-sm text-ink-2", text !== null && "pe-8")}>{label}</p>
      {text !== null && <CardButton locale={locale} className="absolute end-2 top-2.5 sm:end-3 sm:top-3.5" data={{ label, value: text, unit, when: day,
        note: change === undefined || change === null ? undefined : `${change > 0 ? "+" : change < 0 ? "−" : ""}${fmtNumber(Math.abs(change), locale, 1)}${pctSign(locale)}${changeLabel ? ` ${changeLabel}` : ""}`,
        source: sourceLabel(sourceId, locale) }} />}
      {text === null ? (
        <p className="mt-2 text-lg font-medium text-ink-2" data-value="na">
          {asOf ? t(d.naSince, { date: fmtDate(asOf, locale) ?? "" }) : d.na}
        </p>
      ) : (
        <p className="tabular mt-2 font-display text-2xl font-medium sm:text-[1.75rem] leading-none tracking-tight" data-value={String(value)}>
          {text}{unit && <span className="ms-1 font-sans text-sm font-normal text-ink-2">{unit}</span>}
        </p>
      )}
      {asOf && text !== null && <p className="mt-1 text-xs text-ink-2">{day}</p>}
      {change !== undefined && change !== null && (
        <p className={cn("mt-1 text-xs tabular", change >= 0 ? "text-good-ink" : "text-critical-ink")}>
          <span aria-hidden>{change >= 0 ? "▲" : "▼"}</span> {fmtNumber(change, locale, 1)}{pctSign(locale)}{changeLabel ? ` ${changeLabel}` : ""}
        </p>
      )}
      {change !== undefined && change !== null && changeLink}
      {hint && <p className="mt-1 text-xs text-ink-2">{hint}</p>}
      <div className="mt-auto">
        <SourceNote locale={locale} sourceId={sourceId} url={url} published={published} collected={collected} calculated={calculated} />
      </div>
    </div>
  );
}
