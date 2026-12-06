import type { Locale } from "@/lib/format";
import { fmtDate, fmtMonth, fmtNumber } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { SourceNote } from "./source-note";

export function KpiTile({ locale, label, value, digits = 2, unit, asOf, change, changeLabel, sourceId, url, published,
  collected, calculated, hint, testId, monthly }: {
  locale: Locale; label: string; value: number | string | null; digits?: number; unit?: string; asOf?: string | null;
  change?: number | null; changeLabel?: string; sourceId: string; url?: string | null; published?: string | null;
  collected?: string | null; calculated?: boolean; hint?: string; testId?: string; monthly?: boolean;
}) {
  const d = getDict(locale);
  const text = fmtNumber(value, locale, digits);
  return (
    <div className="flex flex-col rounded-xl border border-line bg-surface p-4" data-testid={testId}>
      <p className="text-sm text-ink-2">{label}</p>
      {text === null ? (
        <p className="mt-2 text-lg font-medium text-ink-2" data-value="na">
          {asOf ? t(d.naSince, { date: fmtDate(asOf, locale) ?? "" }) : d.na}
        </p>
      ) : (
        <p className="mt-1 text-3xl font-semibold tracking-tight" data-value={String(value)}>
          {text}{unit && <span className="ms-1 text-base font-normal text-ink-2">{unit}</span>}
        </p>
      )}
      {asOf && text !== null && <p className="mt-1 text-xs text-ink-2">{(monthly ? fmtMonth(asOf, locale) : fmtDate(asOf, locale)) ?? asOf}</p>}
      {change !== undefined && change !== null && (
        <p className={cn("mt-1 text-xs tabular", change >= 0 ? "text-good-ink" : "text-critical-ink")}>
          <span aria-hidden>{change >= 0 ? "▲" : "▼"}</span> {fmtNumber(change, locale, 1)} %{changeLabel ? ` ${changeLabel}` : ""}
        </p>
      )}
      {hint && <p className="mt-1 text-xs text-ink-2">{hint}</p>}
      <div className="mt-auto">
        <SourceNote locale={locale} sourceId={sourceId} url={url} published={published} collected={collected} calculated={calculated} />
      </div>
    </div>
  );
}
