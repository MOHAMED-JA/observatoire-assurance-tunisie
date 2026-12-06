"use client";

import { useState } from "react";
import { Chart } from "./chart";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { fmtNumber, fmtPeriod, kToM, parsePeriod, periodKey, toNumber, type Locale, type PeriodKind } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface CompareData {
  /** Sociétés dans un ordre fixe : leur rang donne leur couleur, quel que soit le choix. */
  companies: { id: number; nom: string }[];
  bases: string[];
  /** base → id → [période, valeur kTND ou nombre] (totaux uniquement) */
  values: Record<string, Record<string, [string, string][]>>;
  defaults: number[];
}

export function Comparator({ locale, data }: { locale: Locale; data: CompareData }) {
  const d = getDict(locale);
  const [selected, setSelected] = useState<number[]>(data.defaults);
  const [base, setBase] = useState(data.bases[0] ?? "primes_emises");
  const [kind, setKind] = useState<PeriodKind>("cumul");
  const isCount = base === "nb_sinistres_declares";
  const conv = (v: string) => (isCount ? toNumber(v) : kToM(v));
  const unit = isCount ? d.unitCount : d.unitMDT;

  const toggle = (id: number) => setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 5 ? cur : [...cur, id]));
  const chosen = data.companies.map((c, slot) => ({ ...c, slot })).filter((c) => selected.includes(c.id));

  const periods = [...new Set(chosen.flatMap((c) => (data.values[base]?.[c.id] ?? []).map(([p]) => p)))]
    .filter((p) => parsePeriod(p)?.kind === kind)
    .sort((a, b) => periodKey(a) - periodKey(b));
  const valueAt = (id: number, p: string) => {
    const pt = data.values[base]?.[id]?.find(([per]) => per === p);
    return pt ? conv(pt[1]) : null;
  };
  const title = `${d.bases[base] ?? base} — ${d.compare.views[kind]}`;

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border border-line bg-surface p-4 no-print">
        <fieldset>
          <legend className="text-xs font-medium text-ink-2">{d.compare.pick}</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {data.companies.map((c, slot) => {
              const on = selected.includes(c.id);
              return (
                <label key={c.id} className={cn("inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm",
                  on ? "border-accent bg-surface-2" : "border-line", !on && selected.length >= 5 && "opacity-50")}>
                  <input type="checkbox" checked={on} onChange={() => toggle(c.id)} disabled={!on && selected.length >= 5} className="accent-[var(--accent)]" />
                  <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: `var(--series-${(slot % 8) + 1})` }} />
                  {c.nom}
                </label>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-ink-2" aria-live="polite">{selected.length < 2 ? d.compare.min : selected.length >= 5 ? d.compare.max : ""}</p>
        </fieldset>
        <div className="flex flex-wrap items-end gap-4">
          <Select id="cmp-indicateur" label={d.indicator} value={base} onChange={(e) => setBase(e.target.value)}>
            {data.bases.map((b) => <option key={b} value={b}>{d.bases[b] ?? b}</option>)}
          </Select>
          <Segmented label={d.compare.view} value={kind} onChange={setKind}
            options={(["cumul", "trimestre", "annee"] as PeriodKind[]).map((k) => ({ value: k, label: d.compare.views[k]! }))} />
        </div>
      </div>

      <Card>
        <CardHeader><div><CardTitle>{title}</CardTitle><CardDescription>{isCount ? d.unitCount : d.unitMDTLong}</CardDescription></div></CardHeader>
        {chosen.length >= 2 ? (
          <>
            <Chart kind="line" locale={locale} categories={periods.map((p) => fmtPeriod(p, locale))} unit={unit} digits={isCount ? 0 : 1}
              ariaLabel={title} height={340}
              series={chosen.map((c) => ({ name: c.nom, slot: c.slot, data: periods.map((p) => valueAt(c.id, p)) }))} />
            <ChartTable summary={d.showTable} caption={title} exportLabel={d.exportLabel} filename={`comparateur-${base}-${kind}`}
              columns={[{ label: d.period }, ...chosen.map((c) => ({ label: `${c.nom} (${unit})`, numeric: true }))]}
              rows={periods.map((p) => [{ raw: p, text: fmtPeriod(p, locale) },
                ...chosen.map((c) => { const v = valueAt(c.id, p); return { raw: v, text: fmtNumber(v, locale, isCount ? 0 : 1) ?? "—" }; })])} />
          </>
        ) : <p className="text-sm text-ink-2" data-testid="compare-min">{d.compare.min}</p>}
        <SourceLink locale={locale} sourceId="cmf_indic_trim" url="https://www.cmf.tn/?q=indicateurs-d-activit-" />
      </Card>
    </div>
  );
}
