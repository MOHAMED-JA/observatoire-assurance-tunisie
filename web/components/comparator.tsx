"use client";

import { Check, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useUrlState } from "@/lib/url-state";
import { Chart } from "./chart";
import { CompanyLogo } from "./company-logo";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { fmtNumber, fmtPeriod, kToM, parsePeriod, periodKey, toNumber, type SiteLocale, type PeriodKind } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { searchItems } from "@/lib/nav";
import { cn } from "@/lib/utils";

/** Indicateurs annuels de la CGA, publiés pour toutes les sociétés d'assurance directe. */
export const CGA_BASES = ["primes_nettes_cga", "part_marche_cga"] as const;
export const MAX_SELECTED = 8; // une couleur distincte par série (palette validée à 8 teintes)

export interface CompareData {
  companies: { id: number; nom: string; cle: string; logo: string | null }[];
  /** Indicateurs CMF disponibles (trimestriels, sociétés qui publient au CMF) */
  bases: string[];
  /** base → id → [période, valeur] ; kTND pour le CMF, MDT ou % pour la CGA */
  values: Record<string, Record<string, [string, string][]>>;
  defaults: number[];
  cgaUrl?: string;
}

/** Couleur liée à la société tant qu'elle reste choisie : la retirer ne repeint pas les autres. */
function assignSlots(ids: number[], prev: Map<number, number>): Map<number, number> {
  const next = new Map<number, number>();
  for (const id of ids) if (prev.has(id)) next.set(id, prev.get(id)!);
  const used = new Set(next.values());
  for (const id of ids) {
    if (next.has(id)) continue;
    let s = 0;
    while (used.has(s)) s++;
    next.set(id, s);
    used.add(s);
  }
  return next;
}

export function Comparator({ locale, data }: { locale: SiteLocale; data: CompareData }) {
  const d = getDict(locale);
  const [slots, setSlotsState] = useState<Map<number, number>>(() => assignSlots(data.defaults, new Map()));
  // les sociétés choisies sont portées par l'adresse (?societes=3,12,7) : un lien partagé rouvre la comparaison
  const known = useMemo(() => new Set(data.companies.map((c) => c.id)), [data.companies]);
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get("societes");
    if (!raw) return;
    const ids = raw.split(",").map(Number).filter((n) => known.has(n)).slice(0, MAX_SELECTED);
    if (ids.length) setSlotsState(assignSlots(ids, new Map()));
  }, [known]);
  const setSlots = (f: (cur: Map<number, number>) => Map<number, number>) => setSlotsState((cur) => {
    const next = f(cur);
    const p = new URLSearchParams(window.location.search);
    const ids = [...next.keys()];
    if (ids.join(",") === data.defaults.join(",")) p.delete("societes"); else p.set("societes", ids.join(","));
    const q = p.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`);
    return next;
  });
  const selected = [...slots.keys()];
  const [base, setBase] = useUrlState<string>("indicateur", CGA_BASES[0], (r) => (r in data.values || (CGA_BASES as readonly string[]).includes(r) ? r : undefined));
  const [kind, setKind] = useState<PeriodKind>("cumul");
  const [q, setQ] = useState("");
  const isCga = (CGA_BASES as readonly string[]).includes(base);
  const isCount = base === "nb_sinistres_declares";
  const isPct = base === "part_marche_cga";
  const conv = (v: string) => (isCga || isCount ? toNumber(v) : kToM(v));
  const unit = isPct ? "%" : isCount ? d.unitCount : d.unitMDT;
  const digits = isCount ? 0 : isPct ? 2 : 1;

  const toggle = (id: number) => setSlots((cur) => {
    const ids = [...cur.keys()];
    if (cur.has(id)) return assignSlots(ids.filter((x) => x !== id), cur);
    return ids.length >= MAX_SELECTED ? cur : assignSlots([...ids, id], cur);
  });
  const filtered = useMemo(() => searchItems(data.companies.map((c) => ({ ...c, label: c.nom, keywords: c.cle })), q), [data.companies, q]);
  const chosen = data.companies.filter((c) => slots.has(c.id)).map((c) => ({ ...c, slot: slots.get(c.id)! }));
  const has = (id: number) => (data.values[base]?.[id]?.length ?? 0) > 0;
  const plotted = chosen.filter((c) => has(c.id));
  const missing = chosen.filter((c) => !has(c.id));

  const periods = [...new Set(plotted.flatMap((c) => (data.values[base]?.[c.id] ?? []).map(([p]) => p)))]
    .filter((p) => isCga || parsePeriod(p)?.kind === kind)
    .sort((a, b) => (isCga ? Number(a) - Number(b) : periodKey(a) - periodKey(b)));
  const valueAt = (id: number, p: string) => {
    const pt = data.values[base]?.[id]?.find(([per]) => per === p);
    return pt ? conv(pt[1]) : null;
  };
  const label = (b: string) => (b === "primes_nettes_cga" ? d.ui.netPremiums : b === "part_marche_cga" ? d.share : d.bases[b] ?? b);
  const title = isCga ? label(base) : `${label(base)} — ${d.compare.views[kind]}`;
  const fmtP = (p: string) => (isCga ? p : fmtPeriod(p, locale));

  // Classement de toutes les sociétés sur le dernier exercice CGA
  const lastYear = [...new Set(Object.values(data.values.primes_nettes_cga ?? {}).flatMap((pts) => pts.map(([p]) => p)))].sort().at(-1);
  const ranking = data.companies
    .map((c) => ({ c, v: toNumber(data.values.primes_nettes_cga?.[c.id]?.find(([p]) => p === lastYear)?.[1] ?? null) }))
    .filter((r): r is { c: typeof r.c; v: number } => r.v !== null).sort((a, b) => b.v - a.v);

  return (
    <div className="space-y-6">
      <Card className="no-print">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-medium">{d.compare.pick}</h2>
            <p className="mt-1 text-xs text-ink-2" aria-live="polite" data-testid="compare-count">
              {t(d.ui.selected, { n: selected.length, max: MAX_SELECTED })}{selected.length < 2 ? ` — ${d.compare.min}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative">
              <span className="sr-only">{d.ui.compareSearch}</span>
              <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={d.ui.compareSearch}
                className="h-10 w-56 rounded-xl border border-line bg-surface ps-9 pe-3 text-sm outline-none hover:border-accent focus-visible:border-accent" />
            </label>
            <button type="button" onClick={() => setSlots(() => new Map())} disabled={!selected.length}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm hover:border-accent disabled:opacity-40 cursor-pointer disabled:cursor-default">
              <X size={14} aria-hidden />{d.ui.clear}
            </button>
          </div>
        </div>
        <fieldset className="mt-4">
          <legend className="sr-only">{d.compare.pick}</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((c) => {
              const on = slots.has(c.id);
              const full = !on && selected.length >= MAX_SELECTED;
              return (
                <label key={c.id} className={cn("group flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-sm transition-[border-color,background-color] duration-200",
                  on ? "border-accent bg-accent-soft" : "border-line hover:border-accent/50", full && "cursor-not-allowed opacity-50")}>
                  <input type="checkbox" checked={on} onChange={() => toggle(c.id)} disabled={full} className="sr-only" />
                  <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="sm" />
                  <span className="min-w-0 flex-1 break-words font-medium leading-tight">{c.nom}</span>
                  <span aria-hidden className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors",
                    on ? "border-transparent text-white" : "border-line")}
                    style={on ? { background: `var(--series-${slots.get(c.id)! + 1})` } : undefined}>
                    {on && <Check size={12} strokeWidth={3} />}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <div className="mt-5 flex flex-wrap items-end gap-4 border-t border-line pt-4">
          <Select id="cmp-indicateur" label={d.indicator} value={base} onChange={(e) => setBase(e.target.value)}>
            <optgroup label={d.ui.cgaAnnual}>
              {CGA_BASES.map((b) => <option key={b} value={b}>{label(b)}</option>)}
            </optgroup>
            <optgroup label={d.ui.cmfQuarterly}>
              {data.bases.map((b) => <option key={b} value={b}>{label(b)}</option>)}
            </optgroup>
          </Select>
          {!isCga && (
            <Segmented label={d.compare.view} value={kind} onChange={setKind}
              options={(["cumul", "trimestre", "annee"] as PeriodKind[]).map((k) => ({ value: k, label: d.compare.views[k]! }))} />
          )}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription>{isPct ? d.ui.shareSub : isCount ? d.unitCount : d.unitMDTLong}</CardDescription>
          </div>
        </CardHeader>
        {chosen.length < 2 ? <p className="text-sm text-ink-2" data-testid="compare-min">{d.compare.min}</p> : plotted.length ? (
          <>
            <Chart kind={isCga ? "bar" : "line"} locale={locale} categories={periods.map(fmtP)} unit={unit} digits={digits}
              ariaLabel={title} height={340}
              series={plotted.map((c) => ({ name: c.nom, slot: c.slot, data: periods.map((p) => valueAt(c.id, p)) }))} />
            <ChartTable summary={d.showTable} caption={title} exportLabel={d.exportLabel} filename={`comparateur-${base}${isCga ? "" : `-${kind}`}`}
              columns={[{ label: d.period }, ...plotted.map((c) => ({ label: `${c.nom} (${unit})`, numeric: true }))]}
              rows={periods.map((p) => [{ raw: p, text: fmtP(p) },
                ...plotted.map((c) => { const v = valueAt(c.id, p); return { raw: v, text: fmtNumber(v, locale, digits) ?? "—" }; })])} />
          </>
        ) : null}
        {chosen.length >= 2 && missing.length > 0 && (
          <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-xs text-ink-2" data-testid="compare-missing">
            {t(d.ui.notPublished, { noms: missing.map((c) => c.nom).join(", ") })}
          </p>
        )}
        {isCga ? <SourceLink locale={locale} sourceId="cga_stats" url={data.cgaUrl} />
          : <SourceLink locale={locale} sourceId="cmf_indic_trim" url="https://www.cmf.tn/?q=indicateurs-d-activit-" />}
      </Card>

      {ranking.length > 0 && (
        <Card data-testid="compare-ranking">
          <CardHeader><div><CardTitle>{d.ui.ranking}</CardTitle><CardDescription>{t(d.ui.rankingSub, { y: lastYear ?? "" })}</CardDescription></div></CardHeader>
          <ol className="space-y-1.5">
            {ranking.map(({ c, v }, i) => {
              const on = slots.has(c.id);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => toggle(c.id)} aria-pressed={on}
                    className="group grid w-full grid-cols-[1.75rem_3rem_minmax(0,1fr)_4.5rem] items-center gap-x-3 gap-y-1 sm:grid-cols-[1.75rem_3rem_minmax(0,15rem)_minmax(3rem,1fr)_4.5rem] rounded-lg px-2 py-1 text-start text-sm hover:bg-surface-2 cursor-pointer">
                    <span className="tabular text-xs text-ink-2">{i + 1}</span>
                    <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="sm" />
                    <span className={cn("break-words leading-tight", on && "font-semibold")}>{c.nom}</span>
                    <span className="order-last col-span-2 col-start-3 h-2.5 overflow-hidden rounded-full bg-surface-2 sm:order-none sm:col-span-1 sm:col-start-auto">
                      <span className="block h-full rounded-full transition-[width] duration-700"
                        style={{ width: `${(v / ranking[0]!.v) * 100}%`, background: on ? `var(--series-${slots.get(c.id)! + 1})` : "var(--accent)", opacity: on ? 1 : 0.55 }} />
                    </span>
                    <span className="tabular text-end">{fmtNumber(v, locale, 1)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <SourceLink locale={locale} sourceId="cga_stats" url={data.cgaUrl} />
        </Card>
      )}
    </div>
  );
}
