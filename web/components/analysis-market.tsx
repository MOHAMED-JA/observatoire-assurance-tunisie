"use client";

// Vues du marché pour un exercice : tableau de bord sectoriel (modèle du cours de contrôle de gestion), nuages de
// points croissance / ROE et marge de solvabilité / couverture, rentabilité technique ou financière.
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown } from "lucide-react";
import { useState } from "react";
import { Chart } from "./chart";
import { ScatterPlot, type ScatterPoint } from "./scatter-plot";
import { TBody, TD, TH, THead, TR, Table } from "./ui/table";
import { fmtRatio, meetsTarget } from "@/lib/analysis";
import { regression, summarize } from "@/lib/analysis-tools";
import { fmtNumber, toNumber, type SiteLocale, pctSign, fmtTarget } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getToolsDict } from "@/lib/i18n-analysis";
import type { Analysis } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ratioLabel } from "@/lib/data-labels";

export interface MarketCompany { id: number; nom: string; cle: string }
export interface MarketViewProps {
  locale: SiteLocale; data: Analysis; year: number; companies: Map<number, MarketCompany>;
  /** ouvre la fiche de la société pour l'exercice affiché */
  onOpen: (id: number) => void;
}

const valueAt = (data: Analysis, cid: number, year: number, code: string) =>
  toNumber(data.societes.find((s) => s.company_id === cid)?.exercices.find((e) => e.annee === year)?.ratios[code]);

function rowsFor(data: Analysis, year: number, companies: Map<number, MarketCompany>) {
  return data.societes
    .filter((s) => companies.has(s.company_id) && s.exercices.some((e) => e.annee === year))
    .map((s) => ({ id: s.company_id, c: companies.get(s.company_id)!, ex: s.exercices.find((e) => e.annee === year)! }));
}

// ------------------------------------------------------------------------------------------------ tableau de bord

export const DASH_COLS = ["tms", "couverture", "pt_primes", "roe", "trt", "sp", "frais", "combine", "trp", "rendement_plac",
  "levier_plac", "croissance"];

function Cell({ code, v, cible, locale, strong }: { code: string; v: number | null; cible: string | null | undefined; locale: SiteLocale; strong?: boolean }) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  const ok = meetsTarget(cible, v);
  return (
    <TD className={cn("text-end tabular whitespace-nowrap", strong && "font-semibold",
      ok === true && "bg-good/10 text-good-ink", ok === false && "bg-critical/10 text-critical-ink", v === null && "text-ink-2")}>
      {v === null ? <><span aria-hidden>—</span><span className="sr-only">{d.na}</span></> : (
        <>
          {ok !== null && <span aria-hidden className="me-1 text-[0.625rem]">{ok ? "✓" : "✕"}</span>}
          {fmtRatio(code, String(v), locale)}
          {ok !== null && <span className="sr-only"> ({ok ? tt.legendGood : tt.legendBad})</span>}
        </>
      )}
    </TD>
  );
}

export function SectorDashboard({ locale, data, year, companies, onOpen }: MarketViewProps) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  const [sort, setSort] = useState<{ code: string; dir: 1 | -1 } | null>(null);
  const cols = DASH_COLS.map((c) => data.ratios.find((r) => r.code === c)).filter((r): r is NonNullable<typeof r> => !!r);
  const m = data.marche.find((x) => x.annee === year);
  const rows = rowsFor(data, year, companies).map((r) => ({ ...r, v: Object.fromEntries(cols.map((c) => [c.code, toNumber(r.ex.ratios[c.code])])) }));
  const sorted = [...rows].sort((a, b) => {
    if (!sort) return a.c.nom.localeCompare(b.c.nom, "fr");
    const x = a.v[sort.code] ?? null, y = b.v[sort.code] ?? null;
    if (x === null) return 1;
    if (y === null) return -1;
    return (x - y) * sort.dir;
  });
  const stats = Object.fromEntries(cols.map((c) => [c.code, summarize(rows.map((r) => r.v[c.code]))]));
  const statRow = (key: "moyenne" | "mediane" | "min" | "max") => (
    <TR key={key} className="bg-surface-2/60">
      <TH scope="row" className="sticky start-0 z-10 bg-surface-2 text-sm font-medium text-ink">{tt.rows[key]}</TH>
      {cols.map((c) => {
        const s = stats[c.code];
        return <TD key={c.code} className="text-end tabular whitespace-nowrap">{s ? fmtRatio(c.code, String(s[key]), locale) : d.na}</TD>;
      })}
    </TR>
  );
  return (
    <div data-testid="view-tableau">
      <ul className="mb-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
        <li className="flex items-center gap-1.5"><span className="rounded bg-good/10 px-1.5 text-good-ink">✓ {fmtRatio("roe", "0.095", locale)}</span>{tt.legendGood}</li>
        <li className="flex items-center gap-1.5"><span className="rounded bg-critical/10 px-1.5 text-critical-ink">✕ {fmtRatio("roe", "0.081", locale)}</span>{tt.legendBad}</li>
        <li className="flex items-center gap-1.5"><span className="rounded border border-line px-1.5">{locale === "en" ? "2.1" : "2,1"} x</span>{tt.legendNone}</li>
        <li className="flex items-center gap-1.5"><span className="rounded border border-line px-1.5">—</span>{d.na}</li>
      </ul>
      <Table className="min-w-[60rem]" data-testid="dashboard-table">
        <caption className="sr-only">{t(tt.dashCaption, { annee: year })}</caption>
        <THead>
          <TR>
            <TH scope="col" className="sticky start-0 z-20 min-w-[8.5rem] bg-surface">{tt.company}</TH>
            {cols.map((c) => {
              const active = sort?.code === c.code;
              const Icon = !active ? ArrowUpDown : sort!.dir === 1 ? ArrowUp : ArrowDown;
              return (
                <TH key={c.code} scope="col" className="text-end align-bottom" aria-sort={active ? (sort!.dir === 1 ? "ascending" : "descending") : "none"}>
                  <button type="button" title={ratioLabel(c, locale)} aria-label={t(tt.sortBy, { col: ratioLabel(c, locale) })}
                    onClick={() => setSort(active ? (sort!.dir === -1 ? { code: c.code, dir: 1 } : null) : { code: c.code, dir: -1 })}
                    className={cn("inline-flex min-h-8 items-center justify-end gap-1 rounded-md text-end leading-tight hover:text-accent cursor-pointer", active && "text-accent")}>
                    <span>{tt.short[c.code] ?? ratioLabel(c, locale)}</span>
                    <Icon size={12} aria-hidden className="shrink-0" />
                  </button>
                  <span className="block text-[0.6875rem] font-normal tabular">{fmtTarget(c.cible, locale) ?? "—"}</span>
                </TH>
              );
            })}
          </TR>
        </THead>
        <TBody>
          {sorted.map((r) => (
            <TR key={r.id} data-testid="dashboard-row">
              <TH scope="row" className="sticky start-0 z-10 bg-surface">
                <button type="button" onClick={() => onOpen(r.id)} title={t(tt.open, { nom: r.c.nom })}
                  className="min-h-6 text-start text-sm font-medium leading-tight text-ink hover:text-accent hover:underline cursor-pointer">{r.c.nom}</button>
              </TH>
              {cols.map((c) => <Cell key={c.code} code={c.code} v={r.v[c.code] ?? null} cible={c.cible} locale={locale} />)}
            </TR>
          ))}
          <TR className="border-t-2 border-ink-2/40">
            <TH scope="row" className="sticky start-0 z-10 bg-surface text-sm font-semibold text-ink">{tt.rows.secteur}</TH>
            {cols.map((c) => <Cell key={c.code} code={c.code} v={toNumber(m?.secteur[c.code]?.valeur)} cible={c.cible} locale={locale} strong />)}
          </TR>
          {statRow("moyenne")}{statRow("mediane")}{statRow("min")}{statRow("max")}
          <TR>
            <TH scope="row" className="sticky start-0 z-10 bg-surface text-sm font-medium text-ink">{tt.rows.objectif}</TH>
            {cols.map((c) => <TD key={c.code} className="text-end text-xs tabular whitespace-nowrap text-ink-2">{fmtTarget(c.cible, locale) ?? "—"}</TD>)}
          </TR>
        </TBody>
      </Table>
      <p className="mt-2 text-xs text-ink-2">{tt.dashNote}</p>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ nuages de points

const pct = (locale: SiteLocale) => (v: number) => {
  const x = Math.abs(v) < 1e-9 ? 0 : v * 100;
  const digits = Math.abs(x) < 10 && x !== 0 && !Number.isInteger(Math.round(x * 10) / 10) ? 1 : Number.isInteger(x) ? 0 : Math.abs(x) < 10 ? 1 : 0;
  return `${fmtNumber(x, locale, digits)}${pctSign(locale)}`;
};

export function ScatterView({ locale, data, year, companies, onOpen, kind }: MarketViewProps & { kind: "croissance" | "solvabilite" }) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  const [xc, yc] = kind === "croissance" ? ["croissance", "roe"] : ["tms", "couverture"];
  const rx = data.ratios.find((r) => r.code === xc)!, ry = data.ratios.find((r) => r.code === yc)!;
  const lab = (r: typeof rx) => ratioLabel(r, locale);
  const rows = rowsFor(data, year, companies);
  const points: ScatterPoint[] = [];
  const missing: string[] = [];
  for (const r of rows) {
    const x = toNumber(r.ex.ratios[xc]), y = toNumber(r.ex.ratios[yc]);
    if (x === null || y === null) missing.push(r.c.nom);
    else points.push({ id: r.id, short: r.c.cle, name: r.c.nom, x, y });
  }
  const m = data.marche.find((x) => x.annee === year);
  const sx = toNumber(m?.secteur[xc]?.valeur), sy = toNumber(m?.secteur[yc]?.valeur);
  const reg = regression(points);
  const f = pct(locale);
  const signed = (v: number) => `${v < 0 ? "− " : "+ "}${fmtNumber(Math.abs(v) * 100, locale, 1)}${pctSign(locale)}`;
  const xLabel = tt.axis[xc as keyof typeof tt.axis];
  const yLabel = tt.axis[yc as keyof typeof tt.axis];
  return (
    <div data-testid={`view-${kind}`}>
      {points.length ? (
        <ScatterPlot locale={locale} points={points} sector={sx !== null && sy !== null ? { x: sx, y: sy } : null} sectorLabel={tt.sectorPoint}
          xLabel={xLabel} yLabel={yLabel} fmtX={f} fmtY={f}
          targetX={kind === "solvabilite" ? 1 : undefined} targetY={kind === "solvabilite" ? 1 : 0.09}
          targetLabel={kind === "solvabilite" ? tt.targetZone : `${tt.objective} ROE ${fmtTarget(ry.cible, locale)}`}
          reg={reg} onSelect={onOpen} openLabel={(nom) => t(tt.open, { nom })}
          pointsLabel={`${tt.company} (${points.length})`} trendLabel={tt.trend}
          ariaLabel={t(tt.scatterAria, { x: lab(rx), y: lab(ry), annee: year })} />
      ) : <p className="text-sm text-ink-2">{d.na}</p>}
      <div className="mt-3 space-y-1 text-xs text-ink-2">
        <p data-testid="scatter-equation">
          {reg ? <>{tt.trendLine} <bdi dir="ltr" className="tabular">y = {fmtNumber(reg.pente, locale, 2)} × x {signed(reg.ordonnee)} · R² = {fmtNumber(reg.r2, locale, 2)}</bdi>. {kind === "croissance" ? tt.r2Read : tt.r2ReadSolv}</> : tt.trendNa}
        </p>
        {kind === "croissance" && <p>{tt.growthNote}</p>}
        {missing.length > 0 && <p>{t(tt.pointsMissing, { annee: year, noms: missing.join(", ") })}</p>}
      </div>
      <details className="group mt-3 rounded-xl border border-line">
        <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-accent">
          {tt.showTable}<ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line p-2">
          <Table>
            <THead><TR><TH scope="col">{tt.company}</TH><TH scope="col" className="text-end">{lab(rx)}</TH><TH scope="col" className="text-end">{lab(ry)}</TH></TR></THead>
            <TBody>
              {[...points].sort((a, b) => b.y - a.y).map((p) => (
                <TR key={p.id}><TH scope="row" className="text-sm font-medium text-ink">{p.name}</TH>
                  <TD className="text-end tabular">{fmtRatio(xc, String(p.x), locale)}</TD><TD className="text-end tabular">{fmtRatio(yc, String(p.y), locale)}</TD></TR>
              ))}
              {sx !== null && sy !== null && (
                <TR><TH scope="row" className="text-sm font-semibold text-ink">{tt.rows.secteur}</TH>
                  <TD className="text-end font-semibold tabular">{fmtRatio(xc, String(sx), locale)}</TD><TD className="text-end font-semibold tabular">{fmtRatio(yc, String(sy), locale)}</TD></TR>
              )}
            </TBody>
          </Table>
        </div>
      </details>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ technique ou financier

export function TechFinView({ locale, data, year, companies }: MarketViewProps) {
  const d = getDict(locale);
  const tt = getToolsDict(locale);
  const codes = ["roe", "trt", "trp"] as const;
  const m = data.marche.find((x) => x.annee === year);
  const rows = rowsFor(data, year, companies)
    .map((r) => ({ nom: r.c.nom, v: codes.map((c) => toNumber(r.ex.ratios[c])) }))
    .filter((r) => r.v.some((x) => x !== null))
    .sort((a, b) => (b.v[0] ?? -Infinity) - (a.v[0] ?? -Infinity));
  const all = [{ nom: tt.rows.secteur, v: codes.map((c) => toNumber(m?.secteur[c]?.valeur)) }, ...rows];
  const series = codes.map((c, i) => ({ name: tt.techSeries[c], slot: i, data: all.map((r) => (r.v[i] === null ? null : Math.round(r.v[i]! * 1000) / 10)) }));
  return (
    <div data-testid="view-technique">
      <Chart kind="hbar" locale={locale} categories={all.map((r) => r.nom)} series={series} unit="%" digits={1}
        height={Math.max(320, all.length * 54 + 40)} ariaLabel={t(tt.techAria, { annee: year })} />
      <p className="mt-2 text-xs text-ink-2">{tt.techNote}</p>
      <details className="group mt-3 rounded-xl border border-line">
        <summary className="flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-accent">
          {tt.showTable}<ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line p-2">
          <Table data-testid="techfin-table">
            <THead><TR><TH scope="col">{tt.company}</TH>{codes.map((c) => <TH key={c} scope="col" className="text-end">{tt.techSeries[c]}</TH>)}</TR></THead>
            <TBody>
              {all.map((r, j) => (
                <TR key={r.nom}><TH scope="row" className={cn("text-sm text-ink", j === 0 ? "font-semibold" : "font-medium")}>{r.nom}</TH>
                  {codes.map((c, i) => <TD key={c} className="text-end tabular">{r.v[i] === null ? d.na : fmtRatio(c, String(r.v[i]), locale)}</TD>)}</TR>
              ))}
            </TBody>
          </Table>
        </div>
      </details>
    </div>
  );
}

