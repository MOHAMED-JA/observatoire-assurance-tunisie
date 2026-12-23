// Carte d'un ratio : valeur de la société, repère, question en langage courant, formule visuelle et calcul chiffré.
import { ArrowDownRight, ArrowUpRight, CircleCheck, CircleX } from "lucide-react";
import { fmtMDT, fmtRatio, meetsTarget } from "@/lib/analysis";
import { type SiteLocale, pctSign, colon, fmtTarget } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { POSTE_PLAIN, RATIO_PLAIN, direction, ratioParts, tr } from "@/lib/ratio-guide";
import type { AnalysisExercise, AnalysisPoste, AnalysisRatio } from "@/lib/types";
import { cn } from "@/lib/utils";
import { CardButton } from "./card-button";
import { sourceLabel } from "./source-note";
import { posteLabel, ratioLabel } from "@/lib/data-labels";

function Term({ code, postes, locale }: { code: string; postes: Record<string, AnalysisPoste>; locale: SiteLocale }) {
  return (
    <span className="inline-flex flex-col rounded-lg border border-line bg-surface px-2 py-1 text-start leading-tight">
      <span className="text-xs font-medium text-ink">{tr(POSTE_PLAIN[code], locale) || code}</span>
      <span className="text-[0.6875rem] text-ink-2">{posteLabel(code, postes[code], locale) || code}</span>
    </span>
  );
}

function Terms({ codes, minus, postes, locale }: {
  codes: string[]; minus?: string[]; postes: Record<string, AnalysisPoste>; locale: SiteLocale;
}) {
  return (
    <span className="flex flex-wrap items-center justify-center gap-1.5">
      {codes.map((c, i) => (
        <span key={c} className="contents">
          {i > 0 && <span aria-hidden className="text-sm font-semibold text-ink-2">+</span>}
          <Term code={c} postes={postes} locale={locale} />
        </span>
      ))}
      {minus?.map((c) => (
        <span key={c} className="contents">
          <span aria-hidden className="text-sm font-semibold text-ink-2">−</span>
          <Term code={c} postes={postes} locale={locale} />
        </span>
      ))}
    </span>
  );
}

export function RatioCard({ r, ex, sector, postes, company, locale }: {
  r: AnalysisRatio; ex: AnalysisExercise; sector: string | null | undefined;
  postes: Record<string, AnalysisPoste>; company: string; locale: SiteLocale;
}) {
  const d = getDict(locale);
  const a = d.analysis;
  const v = ex.ratios[r.code];
  const ok = meetsTarget(r.cible, v);
  const dir = direction(r.cible);
  const plain = RATIO_PLAIN[r.code];
  const parts = ratioParts(r, ex.postes);
  const coef = Number(r.coef);
  const formulaLabel = [
    r.numerateur.join(" + ") + (r.moins.length ? ` − ${r.moins.join(" − ")}` : ""),
    (coef !== 1 ? `${coef * 100}${pctSign(locale)} × ` : "") + r.denominateur.join(" + "),
  ];

  return (
    <article data-testid={`ratio-${r.code}`} aria-labelledby={`rt-${r.code}`}
      className="flex min-w-0 flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-panel">
      <header className="flex items-start justify-between gap-3">
        <h4 id={`rt-${r.code}`} className="min-w-0 flex-1 text-sm font-semibold leading-snug">{ratioLabel(r, locale)}</h4>
        {r.cible && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-xs text-ink-2 tabular whitespace-nowrap"
            title={dir === "up" ? a.higher : dir === "down" ? a.lower : undefined}>
            {dir === "up" && <ArrowUpRight size={13} aria-hidden />}
            {dir === "down" && <ArrowDownRight size={13} aria-hidden />}
            {a.target} {fmtTarget(r.cible, locale)}
          </span>
        )}
        {v != null && <CardButton locale={locale} className="-me-2 -mt-2" data={{ label: ratioLabel(r, locale), who: company, value: fmtRatio(r.code, v, locale)!, when: String(ex.annee),
          note: sector == null ? undefined : `${a.sector}${colon(locale)} ${fmtRatio(r.code, sector, locale)}`, source: sourceLabel("cmf_etats", locale) }} />}
      </header>

      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span data-testid="ratio-value" className={cn(v == null ? "text-lg font-medium text-ink-2" : "text-3xl font-semibold tracking-tight tabular",
          ok === true && "text-good-ink", ok === false && "text-critical-ink")}>
          {fmtRatio(r.code, v, locale) ?? d.na}
        </span>
        {ok !== null && (ok
          ? <span className="inline-flex items-center gap-1 text-xs text-good-ink"><CircleCheck size={14} aria-hidden />{a.reached}</span>
          : <span className="inline-flex items-center gap-1 text-xs text-critical-ink"><CircleX size={14} aria-hidden />{a.missed}</span>)}
        <span className="w-full text-xs text-ink-2">
          {a.sector} {ex.annee}{colon(locale)} <span className="tabular">{fmtRatio(r.code, sector, locale) ?? d.na}</span>
        </span>
      </div>

      {plain && <p className="text-sm font-medium text-ink">{tr(plain.q, locale)}</p>}

      <figure className="rounded-xl bg-surface-2 p-3">
        <figcaption className="mb-2 text-[0.6875rem] font-medium uppercase tracking-wide text-ink-2">
          {a.formula} <span className="normal-case tracking-normal" dir="ltr">({formulaLabel[0]}) ÷ ({formulaLabel[1]})</span>
        </figcaption>
        <div className="flex flex-col items-stretch gap-1.5" role="math"
          aria-label={`(${formulaLabel[0]}) ÷ (${formulaLabel[1]})`}>
          <Terms codes={r.numerateur} minus={r.moins} postes={postes} locale={locale} />
          <span aria-hidden className="h-px w-full bg-ink-2/60" />
          <span className="flex flex-wrap items-center justify-center gap-1.5">
            {coef !== 1 && <span className="text-xs font-semibold text-ink-2">{a.ofPremiums}</span>}
            <Terms codes={r.denominateur} postes={postes} locale={locale} />
          </span>
        </div>
        <p className="mt-3 border-t border-line pt-2 text-xs text-ink-2">
          {parts ? (
            <>
              <span className="block">{t(a.example, { nom: company, annee: ex.annee })} ({d.unitMDTLong})</span>
              <span className="mt-0.5 block text-sm text-ink tabular" dir="ltr">
                <bdi>{fmtMDT(String(parts.num), locale)}</bdi> ÷ <bdi>{fmtMDT(String(parts.den), locale)}</bdi> = <strong><bdi>{fmtRatio(r.code, v, locale) ?? d.na}</bdi></strong>
              </span>
            </>
          ) : a.exampleNa}
        </p>
      </figure>

      {plain && (
        <p className="text-xs leading-relaxed text-ink-2">
          <span className="font-semibold text-ink">{a.read}{colon(locale)}{" "}</span>{tr(plain.read, locale)}
        </p>
      )}
    </article>
  );
}
