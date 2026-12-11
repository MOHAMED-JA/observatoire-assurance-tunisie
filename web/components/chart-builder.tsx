"use client";

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { Chart } from "./chart";
import { ChartTable, type Cell, type Column } from "./data-table";
import { Segmented, Select } from "./ui/select";
import { fmtNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getLot2Dict } from "@/lib/i18n-lot2";
import { MARKET_ID, SECTOR_ID, type LongData } from "@/lib/long-data";
import { oneOf, useUrlState } from "@/lib/url-state";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const MAX_SERIES = 8;
const TYPES = ["line", "bar", "rank"] as const;
type ChartType = (typeof TYPES)[number];

/** Choix par défaut des entités : le secteur ou le marché s'il a la mesure, sinon les 5 plus grandes valeurs récentes. */
export function defaultEntities(rows: LongData["lignes"], measure: string, n = 5): string[] {
  const own = rows.filter((r) => r[0] === measure);
  const aggregate = [SECTOR_ID, MARKET_ID].find((id) => own.some((r) => r[1] === id));
  const last = Math.max(...own.map((r) => r[2]));
  const top = own.filter((r) => r[2] === last && r[1] !== SECTOR_ID && r[1] !== MARKET_ID)
    .sort((a, b) => b[3] - a[3]).slice(0, aggregate ? n - 1 : n).map((r) => r[1]);
  return aggregate ? [aggregate, ...top] : top;
}

export function ChartBuilder({ locale }: { locale: Locale }) {
  const d = getDict(locale);
  const t = getLot2Dict(locale).builder;
  const [data, setData] = useState<LongData | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`${BASE}/donnees/valeurs.json`).then((r) => r.json()).then((j: LongData) => { if (alive) setData(j); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const measures = data?.mesures ?? [];
  const [mCode, setMCode] = useUrlState("mesure", "ftusa.primes", (r) => (/^[\w.]+$/.test(r) ? r : undefined));
  const [sel, setSel] = useUrlState<string[] | null>("entites", null, (r) => r.split(",").filter(Boolean),
    (v) => (v === null ? "" : v.join(",")));
  const [type, setType] = useUrlState<ChartType>("type", "line", oneOf(TYPES));
  const [from, setFrom] = useUrlState<number | null>("de", null, (r) => (/^\d{4}$/.test(r) ? Number(r) : undefined), (v) => (v === null ? "" : String(v)));
  const [to, setTo] = useUrlState<number | null>("a", null, (r) => (/^\d{4}$/.test(r) ? Number(r) : undefined), (v) => (v === null ? "" : String(v)));
  const [rankYear, setRankYear] = useUrlState<number | null>("exercice", null, (r) => (/^\d{4}$/.test(r) ? Number(r) : undefined), (v) => (v === null ? "" : String(v)));
  const [q, setQ] = useState("");

  const measure = measures.find((m) => m.code === mCode) ?? measures[0];
  const rows = useMemo(() => (data && measure ? data.lignes.filter((r) => r[0] === measure.code) : []), [data, measure]);
  const names = useMemo(() => new Map((data?.entites ?? []).map((e) => [e.id, e.id === SECTOR_ID ? t.sector : e.id === MARKET_ID ? t.market : e.nom])), [data, t]);
  const available = useMemo(() => [...new Set(rows.map((r) => r[1]))].sort((a, b) => (names.get(a) ?? a).localeCompare(names.get(b) ?? b, locale)), [rows, names, locale]);
  const chosen = (sel ?? (data && measure ? defaultEntities(data.lignes, measure.code) : [])).filter((id) => available.includes(id)).slice(0, MAX_SERIES);
  const years = [...new Set(rows.map((r) => r[2]))].sort((a, b) => a - b);
  const y0 = from !== null && years.includes(from) ? from : years[0];
  const y1 = to !== null && years.includes(to) ? to : years.at(-1);
  const shownYears = years.filter((y) => y0 !== undefined && y1 !== undefined && y >= y0 && y <= y1);
  const ry = rankYear !== null && years.includes(rankYear) ? rankYear : years.at(-1);
  const value = (e: string, y: number) => rows.find((r) => r[1] === e && r[2] === y)?.[3] ?? null;

  if (!data || !measure) return <p className="text-sm text-ink-2">{t.loading}</p>;

  const families = [...new Set(measures.map((m) => m.famille))];
  const label = (m: { fr: string; ar: string }) => (locale === "ar" ? m.ar : m.fr);
  const unit = measure.unite;
  const digits = unit === "%" || unit === "x" ? 2 : 1;
  const toggle = (id: string) => {
    const cur = chosen;
    if (cur.includes(id)) setSel(cur.filter((x) => x !== id));
    else if (cur.length < MAX_SERIES) setSel([...cur, id]);
  };
  const changeMeasure = (code: string) => { setMCode(code); setSel(null); setFrom(null); setTo(null); setRankYear(null); };
  const ranking = available.map((e) => ({ e, v: ry === undefined ? null : value(e, ry) }))
    .filter((x): x is { e: string; v: number } => x.v !== null).sort((a, b) => b.v - a.v).slice(0, 25);

  const series = chosen.map((e, i) => ({ name: names.get(e) ?? e, slot: i, data: shownYears.map((y) => value(e, y)) }));
  const cols: Column[] = [{ label: t.entity }, ...shownYears.map((y) => ({ label: String(y), numeric: true }))];
  const tableRows: Cell[][] = chosen.map((e) => [
    { text: names.get(e) ?? e, raw: names.get(e) ?? e },
    ...shownYears.map((y) => { const v = value(e, y); return { text: v === null ? d.na : fmtNumber(v, locale, digits)!, raw: v }; }),
  ]);
  const caption = `${label(measure)} (${unit})`;
  const shown = available.filter((id) => (names.get(id) ?? id).toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <aside className="space-y-4" aria-label={t.measure}>
        <Select id="cb-measure" label={t.measure} value={measure.code} onChange={(e) => changeMeasure(e.target.value)} className="w-full" data-testid="cb-measure">
          {families.map((f) => (
            <optgroup key={f} label={t.families[f] ?? f}>
              {measures.filter((m) => m.famille === f).map((m) => <option key={m.code} value={m.code}>{label(m)}</option>)}
            </optgroup>
          ))}
        </Select>
        <Segmented label={t.type} value={type} onChange={setType} options={TYPES.map((v) => ({ value: v, label: t.types[v] }))} />
        {type === "rank" ? (
          <Select id="cb-year" label={t.year} value={String(ry ?? "")} onChange={(e) => setRankYear(Number(e.target.value))} className="w-full">
            {[...years].reverse().map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        ) : (
          <div className="flex gap-3">
            <Select id="cb-from" label={t.from} value={String(y0 ?? "")} onChange={(e) => setFrom(Number(e.target.value))} className="w-full">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
            <Select id="cb-to" label={t.to} value={String(y1 ?? "")} onChange={(e) => setTo(Number(e.target.value))} className="w-full">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          </div>
        )}
        {type !== "rank" && (
          <fieldset className="rounded-2xl border border-line bg-surface p-3">
            <legend className="px-1 text-sm font-medium">{fill(t.entities, { n: chosen.length, max: MAX_SERIES })}</legend>
            <ul className="mb-2 flex flex-wrap gap-1.5" data-testid="cb-chosen">
              {chosen.map((e, i) => (
                <li key={e}>
                  <button type="button" onClick={() => toggle(e)} className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-xs hover:border-accent cursor-pointer">
                    <span className="size-2.5 rounded-[3px]" style={{ background: `var(--series-${i + 1})` }} aria-hidden />
                    {names.get(e) ?? e}<X size={12} aria-label="×" />
                  </button>
                </li>
              ))}
            </ul>
            {chosen.length >= MAX_SERIES && <p className="mb-2 text-xs text-ink-2">{fill(t.max, { max: MAX_SERIES })}</p>}
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.filter} aria-label={t.filter}
              className="mb-2 h-9 w-full rounded-xl border border-line bg-surface px-3 text-sm" />
            <ul className="max-h-64 space-y-1 overflow-y-auto text-sm" data-testid="cb-entities">
              {shown.map((id) => (
                <li key={id}>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={chosen.includes(id)} onChange={() => toggle(id)}
                      disabled={!chosen.includes(id) && chosen.length >= MAX_SERIES} className="accent-[var(--accent)]" />
                    {names.get(id) ?? id}
                  </label>
                </li>
              ))}
            </ul>
            {chosen.length > 0 && <button type="button" onClick={() => setSel([])} className="mt-2 text-xs text-accent hover:underline cursor-pointer">{t.clear}</button>}
          </fieldset>
        )}
      </aside>
      <div className="min-w-0">
        <h2 className="mb-1 font-display text-lg font-semibold" data-testid="cb-title">{caption}</h2>
        <p className="mb-3 text-xs text-ink-2">
          {fill(t.unit, { u: unit })} · {fill(t.source, { s: measure.source })}
          {measure.calcule ? <> · <span data-testid="cb-calculated">{t.calculated}</span></> : null}
        </p>
        {type === "rank" ? (
          ranking.length === 0 ? <p className="text-sm text-ink-2">{t.empty}</p> : (
            <Chart kind="hbar" locale={locale} unit={unit} digits={digits} height={Math.max(200, ranking.length * 28)} ariaLabel={`${caption} – ${ry}`}
              categories={ranking.map((r) => names.get(r.e) ?? r.e)} series={[{ name: `${label(measure)} ${ry}`, data: ranking.map((r) => r.v) }]} />
          )
        ) : series.length === 0 || shownYears.length === 0 ? <p className="text-sm text-ink-2">{t.empty}</p> : (
          <Chart kind={type === "bar" ? "bar" : "line"} locale={locale} unit={unit} digits={digits} ariaLabel={caption}
            categories={shownYears.map(String)} series={series} />
        )}
        {type !== "rank" && tableRows.length > 0 && (
          <ChartTable summary={t.table} columns={cols} rows={tableRows} filename={`graphique-${measure.code}`} caption={caption} exportLabel={d.exportLabel} />
        )}
      </div>
    </div>
  );
}
