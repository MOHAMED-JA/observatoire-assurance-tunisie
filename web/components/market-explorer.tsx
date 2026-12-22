"use client";

import { useState } from "react";
import { oneOf, useUrlState } from "@/lib/url-state";
import { Chart } from "./chart";
import { ChartTable, type Cell } from "./data-table";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { Segmented, Select } from "./ui/select";
import { fmtNumber, pctChange, toNumber, type SiteLocale, colon } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { MARKET_BASES, NON_VIE_LEAVES, lossRatio, marketSeries, marketValue, marketYears, topN } from "@/lib/series";
import type { Market } from "@/lib/types";
import { SourceLink } from "./source-link";
import { concentrationMethod } from "@/lib/data-labels";

type Base = (typeof MARKET_BASES)[number];

export function MarketExplorer({ locale, market, names }: { locale: SiteLocale; market: Market; names: Record<number, string> }) {
  const d = getDict(locale);
  const years = marketYears(market);
  const [base, setBase] = useUrlState<Base>("indicateur", "primes_nettes_marche", oneOf(MARKET_BASES));
  const [year, setYear] = useUrlState("annee", years.at(-1) ?? "", (r) => (years.includes(r) ? r : undefined));
  const concYears = market.concentration.annees.map((a) => String(a.annee));
  const [shareYear, setShareYear] = useState(concYears.at(-1) ?? "");
  const n1 = (v: number | null, digits = 1) => fmtNumber(v, locale, digits) ?? d.na;
  const meta = market.series[`${base}.total`];
  const url = meta?.serie.at(-1)?.url_document;
  const collected = meta?.serie.at(-1)?.date_collecte;

  // 1. Vie / non-vie
  const vie = marketSeries(market, base, "vie");
  const nonVie = marketSeries(market, base, "non_vie");
  const total = marketSeries(market, base, "total");
  const at = (s: { periode: string; valeur: number }[], y: string) => s.find((p) => p.periode === y)?.valeur ?? null;

  // 2. Par branche
  const prevYear = years[years.indexOf(year) - 1];
  const totalYear = marketValue(market, base, "total", year);
  const branches = ["vie", ...NON_VIE_LEAVES]
    .map((b) => ({ b, valeur: marketValue(market, base, b, year) }))
    .filter((r): r is { b: string; valeur: number } => r.valeur !== null)
    .sort((a, b) => b.valeur - a.valeur);

  // 3. Ratio indemnisations / primes
  // agrégats d'abord, puis branches non-vie par ratio décroissant
  const ratioOf = (list: readonly string[]) => list
    .map((b) => ({ b, valeur: lossRatio(market, b, year) }))
    .filter((r): r is { b: string; valeur: number } => r.valeur !== null);
  const ratios = [...ratioOf(["total", "vie", "non_vie"]), ...ratioOf(NON_VIE_LEAVES).sort((a, b) => b.valeur - a.valeur)];

  // 4. Parts de marché
  const conc = market.concentration.annees.find((a) => String(a.annee) === shareYear);
  const shares = (conc?.parts ?? []).map((p) => ({ id: p.company_id, valeur: toNumber(p.part_pct) ?? 0, mdt: toNumber(p.valeur_mdt) }));
  const shown = topN(shares, 12, (sum, count) => ({ id: -1, valeur: sum, mdt: null, count } as typeof shares[number]));
  const label = (id: number) => (id === -1 ? t(d.others, { n: shares.length - 12 }) : names[id] ?? String(id));

  const method = concentrationMethod(market.concentration.methode, locale);
  const bLabel = (b: string) => d.branches[b] ?? b;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-line bg-surface p-4 no-print">
        <Segmented label={d.indicator} value={base} onChange={setBase}
          options={MARKET_BASES.map((b) => ({ value: b, label: d.bases[b] ?? b }))} />
        <Select id="annee" label={d.year} value={year} onChange={(e) => setYear(e.target.value)}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </Select>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><div><CardTitle>{d.bases[base]} — {d.market.lifeSplit}</CardTitle><CardDescription>{d.unitMDTLong}</CardDescription></div></CardHeader>
          <Chart kind="bar" locale={locale} categories={years} unit={d.unitMDT} ariaLabel={`${d.bases[base]} — ${d.market.lifeSplit}`}
            series={[
              { name: bLabel("vie"), data: years.map((y) => at(vie, y)), stack: "s", slot: 0 },
              { name: bLabel("non_vie"), data: years.map((y) => at(nonVie, y)), stack: "s", slot: 1 },
            ]} />
          <ChartTable summary={d.showTable} caption={`${d.bases[base]} — ${d.market.lifeSplit}`} exportLabel={d.exportLabel}
            filename={`${base}-vie-non-vie`}
            columns={[{ label: d.year }, { label: bLabel("vie"), numeric: true }, { label: bLabel("non_vie"), numeric: true }, { label: bLabel("total"), numeric: true }]}
            rows={years.map((y) => [{ raw: y, text: y }, ...[vie, nonVie, total].map((s) => ({ raw: at(s, y), text: n1(at(s, y)) }))])} />
          <SourceLink locale={locale} sourceId="cga_stats" url={url} collected={collected} />
        </Card>

        <Card>
          <CardHeader><div><CardTitle>{d.bases[base]} — {t(d.market.byBranch, { y: year })}</CardTitle><CardDescription>{d.market.byBranchSub}</CardDescription></div></CardHeader>
          <Chart kind="hbar" locale={locale} categories={branches.map((r) => bLabel(r.b))} unit={d.unitMDT} height={Math.max(240, branches.length * 30)}
            ariaLabel={`${d.bases[base]} — ${t(d.market.byBranch, { y: year })}`}
            series={[{ name: d.bases[base] ?? base, data: branches.map((r) => r.valeur), slot: 0 }]} />
          <ChartTable summary={d.showTable} caption={t(d.market.byBranch, { y: year })} exportLabel={d.exportLabel} filename={`${base}-branches-${year}`}
            columns={[{ label: d.branch }, { label: `${d.value} (${d.unitMDT})`, numeric: true }, { label: `${d.share} (%)`, numeric: true }, { label: `${d.change} ${prevYear ? t(d.vsPrev, { p: prevYear }) : ""} (%)`, numeric: true }]}
            rows={branches.map((r): Cell[] => {
              const share = totalYear ? (r.valeur / totalYear) * 100 : null;
              const ch = prevYear ? pctChange(r.valeur, marketValue(market, base, r.b, prevYear)) : null;
              return [{ raw: bLabel(r.b), text: bLabel(r.b) }, { raw: r.valeur, text: n1(r.valeur) }, { raw: share, text: n1(share) }, { raw: ch, text: n1(ch) }];
            })} />
          <SourceLink locale={locale} sourceId="cga_stats" url={url} collected={collected} />
        </Card>

        <Card>
          <CardHeader>
            <div><CardTitle>{t(d.market.lossRatio, { y: year })}</CardTitle><CardDescription>{d.market.lossRatioSub}</CardDescription></div>
            <Badge variant="calc" title={d.calculatedTitle}>{d.calculated}</Badge>
          </CardHeader>
          <Chart kind="hbar" locale={locale} categories={ratios.map((r) => bLabel(r.b))} unit="%" height={Math.max(240, ratios.length * 30)}
            ariaLabel={t(d.market.lossRatio, { y: year })} series={[{ name: "%", data: ratios.map((r) => r.valeur), slot: 0 }]} />
          <ChartTable summary={d.showTable} caption={t(d.market.lossRatio, { y: year })} exportLabel={d.exportLabel} filename={`ratio-indemnisations-primes-${year}`}
            columns={[{ label: d.branch }, { label: `${d.bases.indemnisations_marche} (${d.unitMDT})`, numeric: true }, { label: `${d.bases.primes_nettes_marche} (${d.unitMDT})`, numeric: true }, { label: "%", numeric: true }]}
            rows={ratios.map((r) => {
              const ind = marketValue(market, "indemnisations_marche", r.b, year);
              const pr = marketValue(market, "primes_nettes_marche", r.b, year);
              return [{ raw: bLabel(r.b), text: bLabel(r.b) }, { raw: ind, text: n1(ind) }, { raw: pr, text: n1(pr) }, { raw: r.valeur, text: n1(r.valeur) }];
            })} />
          <SourceLink locale={locale} sourceId="cga_stats" url={url} collected={collected} calculated />
        </Card>

        <Card>
          <CardHeader>
            <div><CardTitle>{t(d.market.shares, { y: shareYear })}</CardTitle><CardDescription>{d.market.sharesSub}</CardDescription></div>
            <div className="flex items-end gap-3">
              {concYears.length > 1 && (
                <Select id="annee-parts" label={d.year} value={shareYear} onChange={(e) => setShareYear(e.target.value)}>
                  {concYears.map((y) => <option key={y} value={y}>{y}</option>)}
                </Select>
              )}
            </div>
          </CardHeader>
          <p className="mb-3 text-sm" data-testid="hhi">
            {d.market.hhi}{colon(locale)} <strong className="text-lg">{fmtNumber(conc ? toNumber(conc.hhi) : null, locale, 0) ?? d.na}</strong>
            {conc && <span className="text-ink-2"> · {t(d.market.nbCompanies, { n: conc.nb_societes })} · {t(d.market.sumCheck, { v: n1(toNumber(conc.somme_primes_mdt)) })}</span>}
          </p>
          <Chart kind="hbar" locale={locale} categories={shown.map((r) => label(r.id))} unit="%" height={Math.max(260, shown.length * 28)}
            ariaLabel={t(d.market.shares, { y: shareYear })} series={[{ name: d.share, data: shown.map((r) => r.valeur), slot: 0 }]} />
          <ChartTable summary={d.showTable} caption={t(d.market.shares, { y: shareYear })} exportLabel={d.exportLabel} filename={`parts-de-marche-${shareYear}`}
            columns={[{ label: d.company }, { label: `${d.bases.primes_nettes_marche} (${d.unitMDT})`, numeric: true }, { label: `${d.share} (%)`, numeric: true }]}
            rows={shares.map((r) => [{ raw: label(r.id), text: label(r.id) }, { raw: r.mdt, text: n1(r.mdt) }, { raw: r.valeur, text: n1(r.valeur, 2) }])} />
          <p className="mt-3 text-xs text-ink-2" lang={method.lang}>{method.text}</p>
          <SourceLink locale={locale} sourceId="cga_stats" url={market.concentration.url_document} collected={market.concentration.date_collecte} calculated />
        </Card>
      </div>
    </div>
  );
}
