"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Code2, Copy, ExternalLink, Search, X } from "lucide-react";
import { companyName } from "@/lib/company-name";
import { cn } from "@/lib/utils";
import { getLot4Dict } from "@/lib/i18n-lot4";
import { Chart } from "./chart";
import { ChartTable, type Cell, type Column } from "./data-table";
import { Segmented, Select } from "./ui/select";
import { fmtNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getLot2Dict } from "@/lib/i18n-lot2";
import { MARKET_ID, SECTOR_ID, type LongData } from "@/lib/long-data";
import { oneOf, useUrlState } from "@/lib/url-state";
import { measureLabel, unitLabel } from "@/lib/data-labels";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const MAX_SERIES = 8;
const TYPES = ["line", "bar", "rank"] as const;
/** repères (secteur, marché) en tête de liste, puis les sociétés par ordre alphabétique */
const rankOf = (id: string) => (id === SECTOR_ID ? 0 : id === MARKET_ID ? 1 : 2);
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

export function ChartBuilder({ locale, embed = false }: { locale: Locale; embed?: boolean }) {
  const d = getDict(locale);
  const t = getLot2Dict(locale).builder;
  const e4 = getLot4Dict(locale).embed;
  const [copied, setCopied] = useState(false);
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
  const names = useMemo(() => new Map((data?.entites ?? []).map((e) => [e.id, e.id === SECTOR_ID ? t.sector : e.id === MARKET_ID ? t.market : companyName(e.nom)])), [data, t]);
  const available = useMemo(() => [...new Set(rows.map((r) => r[1]))].sort((a, b) => rankOf(a) - rankOf(b) || (names.get(a) ?? a).localeCompare(names.get(b) ?? b, locale)), [rows, names, locale]);
  const chosen = (sel ?? (data && measure ? defaultEntities(data.lignes, measure.code) : [])).filter((id) => available.includes(id)).slice(0, MAX_SERIES);
  const years = [...new Set(rows.map((r) => r[2]))].sort((a, b) => a - b);
  const y0 = from !== null && years.includes(from) ? from : years[0];
  const y1 = to !== null && years.includes(to) ? to : years.at(-1);
  // chaque exercice de la période a sa place sur l'axe, même sans valeur publiée : un trou reste un trou
  // (sinon 2011 et 2013 se suivraient comme deux années consécutives)
  const shownYears = y0 === undefined || y1 === undefined ? [] : Array.from({ length: y1 - y0 + 1 }, (_, i) => y0 + i);
  const ry = rankYear !== null && years.includes(rankYear) ? rankYear : years.at(-1);
  const value = (e: string, y: number) => rows.find((r) => r[1] === e && r[2] === y)?.[3] ?? null;

  if (!data || !measure) return <p className="text-sm text-ink-2">{t.loading}</p>;

  const families = [...new Set(measures.map((m) => m.famille))];
  const label = (m: { code: string; fr: string; ar: string }) => measureLabel(m, locale);
  const unit = locale === "en" ? unitLabel(measure.unite, locale) : measure.unite;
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
  const gapYears = type === "rank" ? [] : shownYears.filter((y) => chosen.length > 0 && chosen.every((e) => value(e, y) === null));
  const shown = available.filter((id) => (names.get(id) ?? id).toLowerCase().includes(q.trim().toLowerCase()));

  const chart = type === "rank" ? (
    ranking.length === 0 ? <p className="text-sm text-ink-2">{t.empty}</p> : (
      <Chart kind="hbar" locale={locale} unit={unit} digits={digits} height={Math.max(200, ranking.length * 28)} ariaLabel={`${caption} – ${ry}`}
        categories={ranking.map((r) => names.get(r.e) ?? r.e)} series={[{ name: `${label(measure)} ${ry}`, data: ranking.map((r) => r.v) }]} />
    )
  ) : series.length === 0 || shownYears.length === 0 ? <p className="text-sm text-ink-2">{t.empty}</p> : (
    <Chart kind={type === "bar" ? "bar" : "line"} locale={locale} unit={unit} digits={digits} ariaLabel={caption}
      categories={shownYears.map(String)} series={series} />
  );
  const sourceLine = (
    <p className="mb-3 text-xs text-ink-2">
      {fill(t.unit, { u: unit })} · {fill(t.source, { s: measure.source })}
      {measure.calcule ? <> · <span data-testid="cb-calculated">{t.calculated}</span></> : null}
    </p>
  );
  const gapNote = gapYears.length > 0 && gapYears.length < shownYears.length && (
    <p className="mt-2 max-w-3xl text-xs text-ink-2" data-testid="cb-gaps">{fill(t.gaps, { y: gapYears.join(", ") })}</p>
  );
  // paramètres de la vue (mêmes clés d'adresse que le constructeur)
  const params = new URLSearchParams({ mesure: measure.code, type });
  if (type === "rank") { if (ry !== undefined) params.set("exercice", String(ry)); }
  else { params.set("entites", chosen.join(",")); if (y0 !== undefined) params.set("de", String(y0)); if (y1 !== undefined) params.set("a", String(y1)); }

  if (embed) {
    return (
      <figure className="flex min-h-dvh flex-col bg-surface p-3" data-testid="embed">
        <figcaption>
          <h1 className="font-display text-base font-semibold" data-testid="cb-title">{caption}</h1>
          {sourceLine}
        </figcaption>
        <div className="min-h-0 flex-1">{chart}</div>
        {gapNote}
        <a href={`${BASE}/${locale}/graphiques/?${params}`} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 self-start text-xs text-accent hover:underline" data-testid="embed-link">
          {e4.credit}<ExternalLink size={12} aria-hidden />
        </a>
      </figure>
    );
  }
  const iframe = typeof window === "undefined" ? "" :
    `<iframe src="${window.location.origin}${BASE}/${locale}/integrer/?${params}" title="${caption.replace(/"/g, "&quot;")}" width="100%" height="${type === "rank" ? Math.max(320, ranking.length * 28 + 140) : 520}" style="border:0" loading="lazy"></iframe>`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(iframe); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* presse-papiers indisponible */ }
  };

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
          <section className="overflow-hidden rounded-2xl border border-line bg-surface" aria-labelledby="cb-entities-title">
            <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <h3 id="cb-entities-title" className="text-sm font-semibold">{t.entitiesTitle}</h3>
              <div className="flex items-center gap-3">
                {chosen.length > 0 && (
                  <button type="button" onClick={() => setSel([])} className="text-xs font-medium text-accent hover:underline cursor-pointer">{t.clear}</button>
                )}
                <span className="tabular rounded-full bg-surface-2 px-2 py-0.5 text-xs font-medium text-ink-2" aria-label={fill(t.entities, { n: chosen.length, max: MAX_SERIES })}>
                  {chosen.length}/{MAX_SERIES}
                </span>
              </div>
            </header>
            <div className="space-y-3 p-4">
              {chosen.length > 0 && (
                <ul className="flex flex-wrap gap-2" data-testid="cb-chosen">
                  {chosen.map((e, i) => (
                    <li key={e} className="max-w-full">
                      <span className="inline-flex max-w-full items-center gap-2 rounded-full bg-surface-2 py-1 ps-3 pe-1 text-[13px] leading-5">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: `var(--series-${i + 1})` }} aria-hidden />
                        <span className="truncate">{names.get(e) ?? e}</span>
                        <button type="button" onClick={() => toggle(e)} aria-label={`${t.remove} ${names.get(e) ?? e}`}
                          className="grid size-6 shrink-0 place-items-center rounded-full text-ink-2 transition-colors hover:bg-surface hover:text-ink cursor-pointer">
                          <X size={13} aria-hidden />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              {chosen.length >= MAX_SERIES && <p className="text-xs text-ink-2">{fill(t.max, { max: MAX_SERIES })}</p>}
              <div className="relative">
                <Search size={16} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" />
                <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.filter} aria-label={t.filter}
                  className="h-10 w-full rounded-xl border border-line bg-surface-2/50 ps-9 pe-3 text-sm outline-none transition-colors focus:border-accent focus:bg-surface" />
              </div>
            </div>
            <ul className="max-h-80 overflow-y-auto border-t border-line px-2 py-2 text-sm" data-testid="cb-entities">
              {shown.length === 0 && <li className="px-3 py-3 text-ink-2">{t.empty}</li>}
              {shown.map((id) => {
                const on = chosen.includes(id);
                const slot = chosen.indexOf(id);
                const off = !on && chosen.length >= MAX_SERIES;
                const anchor = id === SECTOR_ID || id === MARKET_ID;
                return (
                  <li key={id}>
                    <label className={cn("flex min-h-10 items-center gap-3 rounded-lg px-3 py-2 transition-colors",
                      off ? "cursor-not-allowed opacity-45" : "cursor-pointer hover:bg-surface-2", on && "bg-surface-2/60")}>
                      <span className="relative grid size-[18px] shrink-0 place-items-center">
                        <input type="checkbox" checked={on} onChange={() => toggle(id)} disabled={off}
                          className="peer size-[18px] cursor-[inherit] appearance-none rounded-[5px] border-[1.5px] border-ink-2/45 bg-surface transition-colors checked:border-accent checked:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent" />
                        <Check size={13} strokeWidth={3} aria-hidden className="pointer-events-none absolute text-accent-ink opacity-0 peer-checked:opacity-100" />
                      </span>
                      <span className={cn("min-w-0 flex-1 truncate", on && "font-medium", anchor && "font-medium")}>{names.get(id) ?? id}</span>
                      {on && <span className="size-2.5 shrink-0 rounded-full" style={{ background: `var(--series-${slot + 1})` }} aria-hidden />}
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </aside>
      <div className="min-w-0">
        <h2 className="mb-1 font-display text-lg font-semibold" data-testid="cb-title">{caption}</h2>
        {sourceLine}
        {chart}
        {gapNote}
        {type !== "rank" && tableRows.length > 0 && (
          <ChartTable summary={t.table} columns={cols} rows={tableRows} filename={`graphique-${measure.code}`} caption={caption} exportLabel={d.exportLabel} />
        )}
        <details className="mt-4 rounded-2xl border border-line bg-surface p-3" data-testid="cb-embed">
          <summary className="flex cursor-pointer select-none items-center gap-2 text-sm font-medium"><Code2 size={16} aria-hidden />{e4.title}</summary>
          <p className="mt-2 text-xs text-ink-2">{e4.hint}</p>
          <textarea readOnly value={iframe} rows={3} aria-label={e4.title} onFocus={(ev) => ev.currentTarget.select()} data-testid="cb-embed-code"
            className="mt-2 w-full rounded-xl border border-line bg-surface-2 p-2 font-mono text-xs" dir="ltr" />
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={copy} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm hover:border-accent cursor-pointer">
              {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}{copied ? e4.copied : e4.copy}
            </button>
            <a href={`${BASE}/${locale}/integrer/?${params}`} target="_blank" rel="noopener" className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line px-3 text-sm hover:border-accent">
              <ExternalLink size={14} aria-hidden />{e4.preview}
            </a>
          </div>
        </details>
      </div>
    </div>
  );
}
