"use client";

// Vues d'une société pour un exercice : tableau de pilotage par axes (contrôle de gestion), arbre DuPont,
// comparaison au secteur et écarts avec l'année précédente (effet volume / effet taux).
import { ArrowDownRight, ArrowRight, ArrowUpRight, ExternalLink, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { StatusPill } from "./view-tabs";
import { TBody, TD, TH, THead, TR, Table } from "./ui/table";
import { fmtDelta, fmtMDT, fmtMDTSigned, fmtPctSigned, fmtRatio, meetsTarget } from "@/lib/analysis";
import { ecarts, favorable, roeAttribution } from "@/lib/analysis-tools";
import { fmtNumber, toNumber, type SiteLocale, pctSign, colon, fmtTarget } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getToolsDict } from "@/lib/i18n-analysis";
import { POSTE_PLAIN, tr } from "@/lib/ratio-guide";
import type { Analysis, AnalysisExercise, AnalysisRatio } from "@/lib/types";
import { cn } from "@/lib/utils";
import { controleLabel, controleRule, posteLabel, ratioLabel } from "@/lib/data-labels";

export interface CessionPoint { taux: number; url: string; page: number | null }
/** Taux de cession par société puis par année (indicateurs d'activité des sociétés cotées), et agrégat des cotées. */
export interface Cession { societes: Record<number, Record<number, CessionPoint>>; secteur: Record<number, { taux: number; n: number }> }

export interface CompanyViewProps {
  locale: SiteLocale; data: Analysis; ex: AnalysisExercise; prev: AnalysisExercise | undefined;
  cid: number; cession: Cession;
}

const ratioOf = (data: Analysis, code: string) => data.ratios.find((r) => r.code === code);
const num = (v: string | null | undefined) => toNumber(v);

/** Flèche de tendance : sens de la variation, couleur selon qu'elle est favorable (icône + texte, pas la couleur seule). */
function Trend({ code, cible, delta, locale }: { code: string; cible: string | null | undefined; delta: number | null; locale: SiteLocale }) {
  const tt = getToolsDict(locale);
  if (delta === null) return null;
  const fav = favorable(code, cible, delta);
  const Icon = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : Minus;
  return (
    <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap text-xs tabular",
      fav === true ? "text-good-ink" : fav === false ? "text-critical-ink" : "text-ink-2")}
      title={fav === null ? undefined : fav ? tt.favorable : tt.unfavorable}>
      <Icon size={13} aria-hidden />
      <bdi>{fmtDelta(code, delta, locale, tt.pts)}</bdi>
      {fav !== null && <span className="sr-only"> ({fav ? tt.favorable : tt.unfavorable})</span>}
    </span>
  );
}

// ------------------------------------------------------------------------------------------------ pilotage

const AXES: { key: "finances" | "processus"; codes: string[] }[] = [
  { key: "finances", codes: ["tms", "couverture", "roe", "sp", "combine"] },
  { key: "processus", codes: ["frais", "taux_marge", "rendement_plac", "croissance"] },
];

export function PilotageBoard({ locale, data, ex, prev }: CompanyViewProps) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  const rows = AXES.flatMap((a) => a.codes).map((c) => ratioOf(data, c)).filter(Boolean) as AnalysisRatio[];
  const scored = rows.filter((r) => r.cible).map((r) => meetsTarget(r.cible, ex.ratios[r.code])).filter((x) => x !== null);
  const ok = scored.filter(Boolean).length;
  return (
    <div className="space-y-4" data-testid="view-pilotage">
      {scored.length > 0 && (
        <p className="inline-flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm font-medium" data-testid="pilotage-score">
          <span className="text-lg font-semibold tabular">{ok}/{scored.length}</span>
          {t(tt.score, { annee: ex.annee })}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {AXES.map((axis) => (
          <section key={axis.key} aria-labelledby={`axis-${axis.key}`} className="min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-panel">
            <h4 id={`axis-${axis.key}`} className="font-semibold">{tt.axes[axis.key]}</h4>
            <p className="text-sm text-ink-2">{tt.axisQ[axis.key]}</p>
            <ul className="mt-3 divide-y divide-line">
              {axis.codes.map((code) => {
                const r = ratioOf(data, code);
                if (!r) return null;
                const v = num(ex.ratios[code]);
                const v0 = num(prev?.ratios[code]);
                const okr = meetsTarget(r.cible, v);
                return (
                  <li key={code} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-2.5" data-testid={`pilot-${code}`}>
                    <span className="min-w-0 text-sm font-medium leading-snug">{ratioLabel(r, locale)}</span>
                    <span className={cn("text-end text-base font-semibold tabular whitespace-nowrap",
                      okr === true && "text-good-ink", okr === false && "text-critical-ink", v === null && "text-sm font-normal text-ink-2")}>
                      {fmtRatio(code, ex.ratios[code], locale) ?? d.na}
                    </span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-2">
                      <span>{tt.objective}{colon(locale)} <span className="tabular">{fmtTarget(r.cible, locale) ?? tt.noTarget}</span></span>
                      {prev && <span>· {prev.annee}{colon(locale)} <span className="tabular">{fmtRatio(code, prev.ratios[code], locale) ?? d.na}</span></span>}
                      <Trend code={code} cible={r.cible} delta={v !== null && v0 !== null ? v - v0 : null} locale={locale} />
                    </span>
                    <span className="text-end">
                      <StatusPill ok={okr} labels={{ yes: tt.reached, no: tt.missed }} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {(["clients", "competences"] as const).map((k) => (
          <section key={k} aria-labelledby={`axis-${k}`} className="min-w-0 rounded-2xl border border-dashed border-line bg-surface-2 p-4">
            <h4 id={`axis-${k}`} className="font-semibold text-ink-2">{tt.axes[k]}</h4>
            <p className="text-sm text-ink-2">{tt.axisQ[k]}</p>
            <p className="mt-3 text-sm text-ink-2">{tt.axisNa[k]}</p>
          </section>
        ))}
      </div>
      <p className="text-xs text-ink-2">{tt.pilotageNote}</p>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ DuPont

function Node({ code, data, ex, prev, locale, strong }: {
  code: string; data: Analysis; ex: AnalysisExercise; prev: AnalysisExercise | undefined; locale: SiteLocale; strong?: boolean;
}) {
  const d = getDict(locale);
  const r = ratioOf(data, code);
  const v = num(ex.ratios[code]);
  const v0 = num(prev?.ratios[code]);
  const ok = meetsTarget(r?.cible, v);
  return (
    <div data-testid={`dupont-${code}`}
      className={cn("flex min-w-0 flex-col gap-1 rounded-xl border bg-surface p-3 shadow-panel sm:flex-1 sm:basis-40",
        strong ? "border-accent" : "border-line")}>
      <span className="text-xs font-medium leading-snug text-ink-2">{ratioLabel(r, locale)}</span>
      <span className={cn("font-semibold tabular", strong ? "text-2xl" : "text-xl",
        ok === true && "text-good-ink", ok === false && "text-critical-ink", v === null && "text-sm font-normal text-ink-2")}>
        {fmtRatio(code, ex.ratios[code], locale) ?? d.na}
      </span>
      <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
        {r?.cible && <span className="tabular">{getToolsDict(locale).objective} {fmtTarget(r.cible, locale)}</span>}
        {prev && v0 !== null && <span className="tabular">{prev.annee}{colon(locale)} {fmtRatio(code, prev.ratios[code], locale)}</span>}
        <Trend code={code} cible={r?.cible} delta={v !== null && v0 !== null ? v - v0 : null} locale={locale} />
      </span>
    </div>
  );
}

const Op = ({ children }: { children: string }) => (
  <span aria-hidden className="flex items-center justify-center self-center px-1 text-xl font-semibold leading-none text-accent">{children}</span>
);
// sur téléphone, les nœuds s'empilent et les opérateurs se placent entre eux ; en ligne à partir de sm
const ROW = "flex flex-col items-stretch gap-2 sm:flex-row sm:flex-wrap";

export function DupontTree(props: CompanyViewProps) {
  const { locale, ex, prev } = props;
  const tt = getToolsDict(locale);
  const n = (code: string, strong?: boolean) => <Node code={code} strong={strong} {...props} />;
  const att = roeAttribution(prev, ex);
  const roe0 = num(prev?.ratios.roe), roe1 = num(ex.ratios.roe);
  const level = (i: number, children: ReactNode) => (
    <section aria-labelledby={`dp-l${i}`} className="rounded-2xl border border-line bg-surface-2 p-3 md:p-4">
      <h4 id={`dp-l${i}`} className="mb-3 text-sm font-semibold">{tt.dupontLevels[i]}</h4>
      {children}
    </section>
  );
  return (
    <div className="space-y-3" data-testid="view-dupont">
      {att && roe0 !== null && roe1 !== null && prev && (
        <p className="rounded-xl bg-accent-soft px-3 py-2 text-sm" data-testid="dupont-attribution">
          {t(tt.dupontAttribution, {
            a: `${fmtRatio("roe", String(roe0), locale)} (${prev.annee})`, b: `${fmtRatio("roe", String(roe1), locale)} (${ex.annee})`,
            d: fmtDelta("roe", att.ecart, locale, tt.pts)!, p: fmtDelta("roe", att.effetProfit, locale, tt.pts)!,
            r: fmtDelta("roe", att.effetRotation, locale, tt.pts)!,
          })}
        </p>
      )}
      {level(0, (
        <div className={ROW}>
          {n("roe", true)}<Op>=</Op>{n("taux_profit")}<Op>×</Op>{n("rotation_cp")}
        </div>
      ))}
      {level(1, (
        <div className={ROW}>
          {n("taux_profit", true)}
          <span className="flex items-center justify-center gap-1 self-center px-1 text-xs font-medium text-ink-2"><ArrowRight size={14} aria-hidden className="rotate-90 sm:rotate-0 sm:rtl:rotate-180" />{tt.dependsOn}</span>
          {n("trt")}{n("trp")}{n("trnt")}
        </div>
      ))}
      {level(2, (
        <div className="grid gap-3">
          <div className={ROW}>
            {n("trt", true)}
            <span className="flex items-center justify-center gap-1 self-center px-1 text-xs font-medium text-ink-2"><ArrowRight size={14} aria-hidden className="rotate-90 sm:rotate-0 sm:rtl:rotate-180" />{tt.dependsOn}</span>
            {n("sp")}{n("frais")}
          </div>
          <div className={ROW}>
            {n("trp", true)}<Op>=</Op>{n("rendement_plac")}<Op>×</Op>{n("levier_plac")}
          </div>
        </div>
      ))}
      <p className="text-xs text-ink-2">{tt.dupontNote}</p>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ face au secteur

const AMOUNTS = ["CA", "PA", "CS", "FG", "RT", "RPLAC", "RN", "PLAC", "PT", "CP"];
const COMPARE = ["croissance", "taux_marge", "sp", "frais", "combine", "trt", "trp", "rendement_plac", "taux_primes",
  "roe", "rotation_cp", "pt_cp", "tms", "couverture"];

export function SectorCompare({ locale, data, ex, prev, cid, cession }: CompanyViewProps) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  const m = data.marche.find((x) => x.annee === ex.annee);
  const nSect = m?.postes_secteur?.CA?.societes.length ?? 0;
  const ces = cession.societes[cid]?.[ex.annee];
  const ces0 = cession.societes[cid]?.[ex.annee - 1];
  const cesS = cession.secteur[ex.annee];
  const plainLabel = (k: string) => tr(POSTE_PLAIN[k], locale) || posteLabel(k, data.postes[k], locale) || k;
  return (
    <div className="space-y-6" data-testid="view-secteur">
      {!prev && <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-ink-2">{t(tt.noPrev, { annee: ex.annee - 1 })}</p>}
      <div>
        <h4 className="mb-2 text-sm font-semibold">{tt.amounts}</h4>
        <Table className="min-w-[40rem]" data-testid="compare-amounts">
          <THead>
            <TR>
              <TH scope="col">{getDict(locale).analysis.poste}</TH>
              <TH scope="col" className="text-end">{ex.annee - 1}</TH>
              <TH scope="col" className="text-end">{ex.annee}</TH>
              <TH scope="col" className="text-end">{tt.colEvol}</TH>
              <TH scope="col" className="text-end">{t(tt.colSector, { annee: ex.annee })}</TH>
              <TH scope="col" className="text-end">{tt.colShare}</TH>
            </TR>
          </THead>
          <TBody>
            {AMOUNTS.map((k) => {
              const v = num(ex.postes[k]?.valeur), v0 = num(prev?.postes[k]?.valeur), s = num(m?.postes_secteur?.[k]?.valeur);
              const evol = v !== null && v0 !== null && v0 !== 0 ? v / Math.abs(v0) - Math.sign(v0) : null;
              return (
                <TR key={k}>
                  <TH scope="row" className="text-sm font-medium text-ink">
                    {plainLabel(k)}
                    <span className="block text-xs font-normal text-ink-2">{posteLabel(k, data.postes[k], locale)}</span>
                  </TH>
                  <TD className="text-end tabular whitespace-nowrap">{fmtMDT(prev?.postes[k]?.valeur, locale) ?? d.na}</TD>
                  <TD className="text-end font-medium tabular whitespace-nowrap">{fmtMDT(ex.postes[k]?.valeur, locale) ?? d.na}</TD>
                  <TD className="text-end tabular whitespace-nowrap">{fmtPctSigned(evol, locale) ?? d.na}</TD>
                  <TD className="text-end tabular whitespace-nowrap">{fmtMDT(m?.postes_secteur?.[k]?.valeur, locale) ?? d.na}</TD>
                  <TD className="text-end tabular whitespace-nowrap">
                    {v !== null && s !== null && s > 0 && v >= 0 ? `${fmtNumber((v / s) * 100, locale, 1)}${pctSign(locale)}` : d.na}
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>
        <p className="mt-2 text-xs text-ink-2">{t(tt.sectorNote, { n: nSect, annee: ex.annee })}</p>
      </div>

      <div>
        <h4 className="mb-2 text-sm font-semibold">{tt.ratiosTitle}</h4>
        <Table className="min-w-[44rem]" data-testid="compare-ratios">
          <THead>
            <TR>
              <TH scope="col">{getDict(locale).analysis.ratio}</TH>
              <TH scope="col" className="text-end">{ex.annee - 1}</TH>
              <TH scope="col" className="text-end">{ex.annee}</TH>
              <TH scope="col" className="text-end">{tt.colEvol}</TH>
              <TH scope="col" className="text-end">{t(tt.colSector, { annee: ex.annee })}</TH>
              <TH scope="col" className="text-end">{tt.colGap}</TH>
              <TH scope="col" className="text-end">{tt.objective}</TH>
            </TR>
          </THead>
          <TBody>
            {COMPARE.map((code) => {
              const r = ratioOf(data, code);
              if (!r) return null;
              const v = num(ex.ratios[code]), v0 = num(prev?.ratios[code]), s = num(m?.secteur[code]?.valeur);
              const ok = meetsTarget(r.cible, v);
              return (
                <TR key={code} data-testid={`cmp-${code}`}>
                  <TH scope="row" className="text-sm font-medium text-ink">{ratioLabel(r, locale)}</TH>
                  <TD className="text-end tabular whitespace-nowrap">{fmtRatio(code, prev?.ratios[code], locale) ?? d.na}</TD>
                  <TD className={cn("text-end font-medium tabular whitespace-nowrap", ok === true && "text-good-ink", ok === false && "text-critical-ink")}>
                    {fmtRatio(code, ex.ratios[code], locale) ?? d.na}
                  </TD>
                  <TD className="text-end"><Trend code={code} cible={r.cible} delta={v !== null && v0 !== null ? v - v0 : null} locale={locale} />{(v === null || v0 === null) && <span className="text-xs text-ink-2">{d.na}</span>}</TD>
                  <TD className="text-end tabular whitespace-nowrap">{fmtRatio(code, m?.secteur[code]?.valeur, locale) ?? d.na}</TD>
                  <TD className="text-end"><Trend code={code} cible={r.cible} delta={v !== null && s !== null ? v - s : null} locale={locale} />{(v === null || s === null) && <span className="text-xs text-ink-2">{d.na}</span>}</TD>
                  <TD className="text-end text-xs tabular whitespace-nowrap text-ink-2">{fmtTarget(r.cible, locale) ?? "—"}</TD>
                </TR>
              );
            })}
            {ces && (
              <>
                <TR data-testid="cmp-cession">
                  <TH scope="row" className="text-sm font-medium text-ink">
                    {tt.cession}
                    <a href={ces.page ? `${ces.url}#page=${ces.page}` : ces.url} target="_blank" rel="noopener"
                      className="mt-0.5 flex items-center gap-1 text-xs font-normal text-accent hover:underline">
                      {t(tt.cessionSource, { annee: ex.annee })}<ExternalLink size={12} aria-hidden />
                    </a>
                  </TH>
                  <TD className="text-end tabular whitespace-nowrap">{ces0 ? fmtRatio("x", String(ces0.taux), locale) : d.na}</TD>
                  <TD className={cn("text-end font-medium tabular whitespace-nowrap", ces.taux <= 0.2 ? "text-good-ink" : "text-critical-ink")}>{fmtRatio("x", String(ces.taux), locale)}</TD>
                  <TD className="text-end">{ces0 ? <Trend code="cession" cible="< 20 %" delta={ces.taux - ces0.taux} locale={locale} /> : <span className="text-xs text-ink-2">{d.na}</span>}</TD>
                  <TD className="text-end tabular whitespace-nowrap">{cesS ? <>{fmtRatio("x", String(cesS.taux), locale)} <span className="text-xs text-ink-2">({cesS.n} {tt.listedOnly})</span></> : d.na}</TD>
                  <TD className="text-end">{cesS ? <Trend code="cession" cible="< 20 %" delta={ces.taux - cesS.taux} locale={locale} /> : <span className="text-xs text-ink-2">{d.na}</span>}</TD>
                  <TD className="text-end text-xs tabular whitespace-nowrap text-ink-2">{fmtTarget("≤ 20 %", locale)}</TD>
                </TR>
                <TR>
                  <TH scope="row" className="text-sm font-medium text-ink">{tt.retention}</TH>
                  <TD className="text-end tabular whitespace-nowrap">{ces0 ? fmtRatio("x", String(1 - ces0.taux), locale) : d.na}</TD>
                  <TD className="text-end font-medium tabular whitespace-nowrap">{fmtRatio("x", String(1 - ces.taux), locale)}</TD>
                  <TD className="text-end">{ces0 ? <Trend code="retention" cible="> 80 %" delta={ces0.taux - ces.taux} locale={locale} /> : <span className="text-xs text-ink-2">{d.na}</span>}</TD>
                  <TD className="text-end tabular whitespace-nowrap">{cesS ? fmtRatio("x", String(1 - cesS.taux), locale) : d.na}</TD>
                  <TD className="text-end">{cesS ? <Trend code="retention" cible="> 80 %" delta={cesS.taux - ces.taux} locale={locale} /> : <span className="text-xs text-ink-2">{d.na}</span>}</TD>
                  <TD className="text-end text-xs tabular whitespace-nowrap text-ink-2">{fmtTarget("≥ 80 %", locale)}</TD>
                </TR>
              </>
            )}
          </TBody>
        </Table>
        {ces && <p className="mt-2 text-xs text-ink-2">{tt.cessionNote}</p>}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ écarts

export function GapAnalysis({ locale, data, ex, prev }: CompanyViewProps) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  if (!prev) return <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-ink-2" data-testid="view-ecarts">{t(tt.noPrev, { annee: ex.annee - 1 })}</p>;
  const lines = ecarts(prev, ex);
  const keyRatios = ["sp", "frais", "combine", "rendement_plac", "taux_profit", "roe", "couverture", "tms"];
  return (
    <div className="space-y-6" data-testid="view-ecarts">
      <div>
        <Table className="min-w-[46rem]" data-testid="gap-table">
          <caption className="sr-only">{tt.views.ecarts} {prev.annee} – {ex.annee}</caption>
          <THead>
            <TR>
              <TH scope="col">{tt.gapCols.poste}</TH>
              <TH scope="col" className="text-end">{prev.annee}</TH>
              <TH scope="col" className="text-end">{ex.annee}</TH>
              <TH scope="col" className="text-end">{tt.gapCols.ecart}</TH>
              <TH scope="col" className="text-end">{tt.gapCols.volume}</TH>
              <TH scope="col" className="text-end">{tt.gapCols.taux}</TH>
              <TH scope="col" className="text-end">{tt.gapCols.lecture}</TH>
            </TR>
          </THead>
          <TBody>
            {lines.map((l) => (
              <TR key={l.code} data-testid={`gap-${l.code}`}>
                <TH scope="row" className="text-sm font-medium text-ink">
                  {tr(POSTE_PLAIN[l.code], locale) || l.code}
                  <span className="block text-xs font-normal text-ink-2">
                    {posteLabel(l.code, data.postes[l.code], locale)}
                    {(tt.gapBase as Record<string, string>)[l.code] && <> · {(tt.gapBase as Record<string, string>)[l.code]}</>}
                  </span>
                </TH>
                <TD className="text-end tabular whitespace-nowrap">{fmtMDT(l.n1 === null ? null : String(l.n1), locale) ?? d.na}</TD>
                <TD className="text-end tabular whitespace-nowrap">{fmtMDT(l.n === null ? null : String(l.n), locale) ?? d.na}</TD>
                <TD className="text-end font-medium tabular whitespace-nowrap">{fmtMDTSigned(l.ecart, locale) ?? d.na}</TD>
                <TD className="text-end tabular whitespace-nowrap text-ink-2">{fmtMDTSigned(l.volume, locale) ?? "—"}</TD>
                <TD className="text-end tabular whitespace-nowrap">{fmtMDTSigned(l.taux, locale) ?? "—"}</TD>
                <TD className="text-end"><StatusPill ok={l.favorable} labels={{ yes: tt.favorable, no: tt.unfavorable, none: "—" }} /></TD>
              </TR>
            ))}
          </TBody>
        </Table>
        <p className="mt-2 text-xs text-ink-2">{tt.inMDT} {tt.gapHow}</p>
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold">{tt.gapRatios}</h4>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" data-testid="gap-ratios">
          {keyRatios.map((code) => {
            const r = ratioOf(data, code);
            if (!r) return null;
            const v = num(ex.ratios[code]), v0 = num(prev.ratios[code]);
            return (
              <li key={code} className="rounded-xl border border-line bg-surface p-3">
                <span className="block text-xs font-medium text-ink-2">{ratioLabel(r, locale)}</span>
                <span className="mt-1 flex flex-wrap items-baseline gap-x-2 tabular">
                  <span className="text-sm text-ink-2">{fmtRatio(code, prev.ratios[code], locale) ?? d.na}</span>
                  <ArrowRight size={13} aria-hidden className="self-center text-ink-2 rtl:rotate-180" />
                  <span className={v === null ? "text-sm text-ink-2" : "text-lg font-semibold"}>{fmtRatio(code, ex.ratios[code], locale) ?? d.na}</span>
                </span>
                <Trend code={code} cible={r.cible} delta={v !== null && v0 !== null ? v - v0 : null} locale={locale} />
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}


/** Contrôles de cohérence comptable de l'exercice (calculés par le collecteur, jamais corrigés). */
export function Coherence({ locale, data, ex }: CompanyViewProps) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  const c = tt.ctrl;
  const res = ex.controles ?? {};
  const rows = (data.controles ?? []).filter((k) => res[k.code]);
  const warn = rows.filter((k) => res[k.code]!.statut !== "ok").length;
  const posteName = (p: string) => p.split("+").map((x) => posteLabel(x, data.postes[x], locale) || x).join(" + ");
  const detail = (code: string, r: NonNullable<AnalysisExercise["controles"]>[string]) => {
    const v = fmtPctSigned(toNumber(r.mesure) ?? null, locale) ?? d.na;
    if (code === "bilan") return r.depassement?.length ? t(c.over, { postes: r.depassement.map(posteName).join(", ") }) : t(c.checked, { n: r.postes?.length ?? 0 });
    if (code === "primes") return t(c.gap, { v });
    if (code === "continuite_cp") return t(c.gapCp, { v });
    return t(c.variation, { v });
  };
  return (
    <div className="space-y-4" data-testid="view-controles">
      <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm text-ink-2">{c.readTime}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-2" data-testid="ctrl-none">{c.none}</p>
      ) : (
        <>
          <p className="text-sm font-medium" data-testid="ctrl-summary">{t(c.summary, { ok: rows.length - warn, warn })}</p>
          <div className="relative overflow-x-auto">
            <Table className="min-w-[40rem]" data-testid="ctrl-table">
              <caption className="sr-only">{c.title} {ex.annee}</caption>
              <THead>
                <TR>
                  <TH scope="col">{c.rule}</TH>
                  <TH scope="col">{c.result}</TH>
                  <TH scope="col">{c.detail}</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((k) => {
                  const r = res[k.code]!;
                  const ok = r.statut === "ok";
                  return (
                    <TR key={k.code} data-testid={`ctrl-${k.code}`} data-statut={r.statut}>
                      <TD>
                        <span className="font-medium">{controleLabel(k, locale)}</span>
                        <span className="mt-0.5 block text-xs text-ink-2">{controleRule(k, locale)}</span>
                      </TD>
                      <TD>
                        <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
                          ok ? "bg-good/12 text-good-ink" : "bg-warning/25 text-ink")}>
                          <span aria-hidden>{ok ? "✓" : "!"}</span>{ok ? c.ok : c.warn}
                        </span>
                      </TD>
                      <TD className="tabular text-sm text-ink-2" data-testid={`ctrl-detail-${k.code}`}>{detail(k.code, r)}</TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </div>
        </>
      )}
      <p className="text-xs text-ink-2">{c.liquidity}</p>
    </div>
  );
}
