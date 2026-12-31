"use client";

import { CircleAlert } from "lucide-react";
import { useState } from "react";
import { Chart } from "./chart";
import { ChartTable } from "./data-table";
import { Select } from "./ui/select";
import type { Benchmark, Entite } from "@/lib/benchmark";
import { cessionOf, cessionsOf, thin, type Line } from "@/lib/benchmark-cession";
import { fmtNumber, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getBenchDict } from "@/lib/i18n-benchmark";
import { benchBranchEn } from "@/lib/i18n-benchmark-en";
import { fill } from "@/lib/i18n-plus";

const ROWS = ["primes", "charges", "sp", "resultat"] as const;

/** Comptes d'une branche avant cession, part des réassureurs, après cession. */
export function BenchmarkCession({ b, e, year, locale }: { b: Benchmark; e: Entite; year: number; locale: SiteLocale }) {
  const d = getDict(locale), t = getBenchDict(locale), c = t.cessionCard;
  const all = cessionsOf(e, year);
  const [pick, setPick] = useState("nv");
  const cur = all.find((x) => x.branch === pick) ?? all[0];
  const name = (code: string) => {
    if (code === "vie") return c.life;
    const x = b.branches.find((z) => z.code === code);
    return (locale === "en" ? benchBranchEn(code) ?? x?.fr : x?.[locale]) ?? code;
  };
  const pct = (v: number) => `${fmtNumber(v * 100, locale, 1)}${locale === "en" ? "%" : " %"}`;
  const mdt = (v: number) => fmtNumber(v / 1e6, locale, 2)!;
  const cell = (row: (typeof ROWS)[number], v: number | null, share = false) => {
    if (v === null) return row === "sp" && share ? <span className="text-ink-2">—</span> : <span className="font-normal text-ink-2">{t.na}</span>;
    return row === "sp" ? pct(v) : <span dir="ltr">{share && v > 0 ? "+" : ""}{mdt(v)}</span>;
  };
  const trend = cur ? b.annees.map((y) => cessionOf(e, y, cur.branch)?.resultat ?? null) : [];
  const serie = (k: keyof Line) => trend.map((l) => (l?.[k] == null ? null : Math.round(l[k]! / 1e4) / 100));
  const series = [
    { name: c.before, data: serie("avant"), color: "--ink-2", hatched: true },
    { name: c.after, data: serie("apres"), color: "--brand" },
  ];
  const sr = cur?.resultat.part ?? null;
  return (
    <section className="mb-6 rounded-2xl border border-line bg-surface p-5 shadow-panel" data-testid="bm-cession">
      <h3 className="font-display text-lg font-semibold">{c.title}</h3>
      <p className="mt-1 text-sm text-ink-2">{c.help}</p>
      {!cur ? <p className="mt-4 text-sm text-ink-2">{c.none}</p> : (
        <>
          <div className="mt-4 max-w-xs">
            <Select id="bm-cession-branch" label={c.branch} value={cur.branch} onChange={(ev) => setPick(ev.target.value)} data-testid="bm-cession-branch">
              {all.map((x) => <option key={x.branch} value={x.branch}>{name(x.branch)}</option>)}
            </Select>
          </div>
          <div className="relative mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label={`${c.title} — ${name(cur.branch)}`}>
            <table className="tbl w-full text-sm">
              <caption className="sr-only">{c.title} — {e.nom} {year} — {name(cur.branch)}</caption>
              <thead>
                <tr className="text-xs text-ink-2">
                  <th scope="col" className="!whitespace-normal py-2 text-start align-bottom font-medium">{c.item} <span className="font-normal">({c.unit})</span></th>
                  {[c.before, c.share, c.after].map((h) => <th key={h} scope="col" className="!whitespace-normal px-1.5 py-2 text-end align-bottom font-medium sm:px-2">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {ROWS.map((r) => (
                  <tr key={r} className="border-t border-line" data-testid={`bm-cession-${r}`} data-avant={cur[r].avant ?? "na"} data-apres={cur[r].apres ?? "na"}>
                    <th scope="row" className="py-2 pe-2 text-start font-normal">{c.rows[r]}</th>
                    <td className="tabular whitespace-nowrap px-1.5 py-2 sm:px-2 text-end">{cell(r, cur[r].avant)}</td>
                    <td className="tabular whitespace-nowrap px-1.5 py-2 sm:px-2 text-end text-ink-2">{cell(r, cur[r].part, true)}</td>
                    <td className="tabular whitespace-nowrap px-1.5 py-2 sm:px-2 text-end font-semibold">{cell(r, cur[r].apres)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm" data-testid="bm-cession-text">
            {sr === null ? (cur.branch === "vie" ? c.vie : null) : fill(sr < 0 ? c.cost : sr > 0 ? c.gain : c.zero, { y: year, v: `${mdt(Math.abs(sr))} ${c.unit}` })}
          </p>
          {thin(cur) && <p className="mt-2 flex items-start gap-2 text-sm" data-testid="bm-cession-thin"><CircleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />{fill(c.thin, { p: pct(cur.taux!) })}</p>}
          {cur.branch !== "vie" && (
            <div className="mt-5">
              <p className="mb-2 text-sm font-medium">{c.chart} — {name(cur.branch)} ({c.unit})</p>
              <Chart kind="bar" locale={locale} categories={b.annees.map(String)} unit={c.unit} digits={2} series={series} height={220}
                ariaLabel={`${c.chart} — ${name(cur.branch)} — ${e.nom}`} />
              <ChartTable summary={d.showTable} caption={`${c.chart} — ${name(cur.branch)} (${c.unit})`} exportLabel={d.exportLabel} filename={`avant-apres-cession-${e.cle}-${cur.branch}`}
                columns={[{ label: d.year }, ...series.map((x) => ({ label: x.name, numeric: true }))]}
                rows={b.annees.map((y, j) => [{ raw: y, text: String(y) }, ...series.map((x) => ({ raw: x.data[j] ?? null, text: fmtNumber(x.data[j] ?? null, locale, 2) ?? d.na }))])} />
            </div>
          )}
          <p className="mt-3 text-xs text-ink-2">{c.scope}</p>
        </>
      )}
    </section>
  );
}
