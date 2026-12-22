"use client";

import { useState } from "react";
import { Chart, type ChartSeries } from "./chart";
import { ChartTable, type Cell } from "./data-table";
import { SourceLink } from "./source-link";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented } from "./ui/select";
import { rateLabel } from "@/lib/data-labels";
import { fmtDate, fmtNumber, toNumber, type SiteLocale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { windowed } from "@/lib/series";
import type { Rate } from "@/lib/types";

type Range = "1" | "3" | "all";

export function RatesExplorer({ locale, rates }: { locale: SiteLocale; rates: Record<string, Rate> }) {
  const d = getDict(locale);
  const [range, setRange] = useState<Range>("3");
  const years = range === "all" ? null : Number(range);
  const name = (code: string) => rateLabel(code, rates[code], locale) || code;
  const serie = (code: string) => windowed(rates[code]?.serie ?? [], years);
  const toSeries = (code: string, slot: number, step = false): ChartSeries => ({
    name: name(code), slot, step, data: serie(code).map((p) => [p.date, toNumber(p.valeur) ?? 0] as [string, number]),
  });

  const table = (codes: string[], digits: number): { columns: { label: string; numeric?: boolean }[]; rows: Cell[][] } => {
    const dates = [...new Set(codes.flatMap((c) => serie(c).map((p) => p.date)))].sort().reverse();
    return {
      columns: [{ label: d.period }, ...codes.map((c) => ({ label: name(c), numeric: true }))],
      rows: dates.map((dt) => [
        { raw: dt, text: fmtDate(dt, locale) ?? dt },
        ...codes.map((c) => {
          const v = toNumber(serie(c).find((p) => p.date === dt)?.valeur);
          return { raw: v, text: fmtNumber(v, locale, digits) ?? "—" };
        }),
      ]),
    };
  };
  const note = (code: string) => {
    const l = rates[code]?.derniere;
    return <SourceLink locale={locale} sourceId={l?.source_id ?? "bct_indicateurs"} url={l?.url_document} published={l?.date_publication} collected={l?.date_collecte} />;
  };

  const policy = ["TAUX_DIRECTEUR", "TMM", "TM_JOUR"];
  const fx = ["FX_EUR", "FX_USD"];
  const fxPoints = Math.max(...fx.map((c) => rates[c]?.serie.length ?? 0));
  const pt = table(policy, 2);
  const ct = table(["IPC_GLISSEMENT", "IPC_MENSUEL"], 1);
  const ft = table(fx, 4);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-line bg-surface p-4 no-print">
        <Segmented label={d.rates.range} value={range} onChange={setRange}
          options={[{ value: "1", label: d.oneYear }, { value: "3", label: t(d.years, { n: 3 }) }, { value: "all", label: d.all }]} />
      </div>
      <Card>
        <CardHeader><div><CardTitle>{d.rates.policy}</CardTitle><CardDescription>{d.rates.policySub}</CardDescription></div></CardHeader>
        <Chart kind="line" xType="time" locale={locale} unit="%" digits={2} ariaLabel={d.rates.policy} height={320}
          series={[toSeries("TAUX_DIRECTEUR", 0, true), toSeries("TMM", 1), toSeries("TM_JOUR", 2)]} />
        <ChartTable summary={d.showTable} caption={d.rates.policy} exportLabel={d.exportLabel} filename="taux" maxHeight={420} {...pt} />
        {note("TAUX_DIRECTEUR")}{note("TMM")}
      </Card>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><div><CardTitle>{d.rates.cpi}</CardTitle><CardDescription>{d.rates.cpiSub}</CardDescription></div></CardHeader>
          {(rates.IPC_GLISSEMENT?.serie.length ?? 0) >= 5
            ? <Chart kind="line" xType="time" locale={locale} unit="%" digits={1} ariaLabel={d.rates.cpi} series={[toSeries("IPC_GLISSEMENT", 0)]} />
            : <p className="text-sm text-ink-2" data-testid="cpi-short">{d.rates.cpiShort}</p>}
          <ChartTable summary={d.showTable} caption={d.rates.cpi} exportLabel={d.exportLabel} filename="inflation" maxHeight={420} {...ct} />
          {note("IPC_GLISSEMENT")}
        </Card>
        <Card>
          <CardHeader><div><CardTitle>{d.rates.fx}</CardTitle><CardDescription>{d.rates.fxSub}</CardDescription></div></CardHeader>
          {fxPoints >= 5
            ? <Chart kind="line" xType="time" locale={locale} unit={d.unitTND} digits={4} ariaLabel={d.rates.fx} series={[toSeries("FX_EUR", 0), toSeries("FX_USD", 1)]} />
            : <p className="text-sm text-ink-2" data-testid="fx-short">{d.rates.fxShort}</p>}
          <ChartTable summary={d.showTable} caption={d.rates.fx} exportLabel={d.exportLabel} filename="change" maxHeight={420} {...ft} />
          {note("FX_EUR")}
        </Card>
      </div>
    </div>
  );
}
