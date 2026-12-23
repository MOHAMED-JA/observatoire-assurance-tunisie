"use client";

import { CircleCheck, CircleMinus, Info, OctagonAlert, RotateCcw, TriangleAlert } from "lucide-react";
import { useMemo } from "react";
import { DataTable } from "./data-table";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { colon, fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getLabDict } from "@/lib/i18n-lab";
import { fill } from "@/lib/i18n-plus";
import { PRESETS, SHOCKS, SHOCK_MAX, breaking, stress, type Status, type StressBase } from "@/lib/stress";
import { PageTab, PageTabs } from "./page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { oneOf, useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";

const ICON: Record<Status, typeof Info> = { absorbed: CircleCheck, dented: CircleMinus, below: TriangleAlert, gone: OctagonAlert };
const TONE: Record<Status, string> = { absorbed: "text-good-ink", dented: "text-ink-2", below: "text-ink", gone: "text-critical-ink" };
const BAR: Record<Status, string> = { absorbed: "var(--good)", dented: "var(--accent)", below: "var(--warning)", gone: "var(--critical)" };
const inRange = (max: number) => (r: string) => { const n = Number(r); return r !== "" && n >= 0 && n <= max ? n : undefined; };

export function StressTest({ locale, bases, missing }: { locale: SiteLocale; bases: StressBase[]; missing: string[] }) {
  const t = getLabDict(locale).stress, d = getDict(locale);
  const [claims, setClaims] = useUrlState("claims", PRESETS.surge!.claims, inRange(SHOCK_MAX.claims));
  const [assets, setAssets] = useUrlState("assets", PRESETS.surge!.assets, inRange(SHOCK_MAX.assets));
  const [disaster, setDisaster] = useUrlState("disaster", PRESETS.surge!.disaster, inRange(SHOCK_MAX.disaster));
  const [reserves, setReserves] = useUrlState("reserves", PRESETS.surge!.reserves, inRange(SHOCK_MAX.reserves));
  const [pick, setPick] = useUrlState<string>("c", bases[0]!.id, oneOf(bases.map((b) => b.id)));
  const s = useMemo(() => ({ claims, assets, disaster, reserves }), [claims, assets, disaster, reserves]);
  const set = { claims: setClaims, assets: setAssets, disaster: setDisaster, reserves: setReserves };
  const apply = (k: string) => SHOCKS.forEach((x) => set[x](PRESETS[k]![x]));
  const active = Object.keys(PRESETS).find((k) => SHOCKS.every((x) => PRESETS[k]![x] === s[x]));
  const rows = useMemo(() => bases.map((b) => ({ b, r: stress(b, s) })).sort((x, y) => (x.r ? x.r.entame : 99) - (y.r ? y.r.entame : 99) || x.b.nom.localeCompare(y.b.nom)), [bases, s]);
  const done = rows.flatMap((x) => (x.r ? [x.r] : []));
  const count = (k: Status) => done.filter((r) => r.statut === k).length;
  const n = (v: number | null, dg = 0) => fmtNumber(v, locale, dg) ?? t.na;
  const pct = (v: number | null, dg = 0) => (v === null ? t.na : `${n(v, dg)}${pctSign(locale)}`);
  const m = (v: number) => n(v / 1e6, 1);
  const margin = (v: number | null) => (v === null ? t.na : v <= 0 ? t.exhausted : pct(v * 100));
  const zero = SHOCKS.every((k) => !s[k]);
  const sel = bases.find((b) => b.id === pick) ?? bases[0]!;
  const selR = stress(sel, s);
  const sp = getSpacesDict(locale).tabs;
  return (
    <div className="space-y-6" data-testid="stress">
      <p role="note" className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm" data-testid="stress-warning"><Info size={17} aria-hidden className="mt-0.5 shrink-0" />{t.warning}</p>
      <PageTabs locale={locale} tabs={[{ id: "test", label: sp.test! }, { id: "rupture", label: sp.rupture!, params: ["c"] }, { id: "detail", label: sp.detail! }]}>
        <PageTab id="test">
          <div className="grid items-start gap-5 lg:grid-cols-[21rem_minmax(0,1fr)] [&>*]:min-w-0">
            <Card className="space-y-4 lg:sticky lg:top-24">
              <div role="group" aria-label={t.presetLabel}>
                <p className="mb-2 text-xs font-medium text-ink-2">{t.presetLabel}</p>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(PRESETS).filter((k) => k !== "calm").map((k) => (
                    <button key={k} type="button" aria-pressed={active === k} onClick={() => apply(k)} data-testid={`stress-${k}`}
                      className={cn("rounded-full border px-3 py-1.5 text-xs font-medium cursor-pointer", active === k ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface hover:border-accent")}>{t.presets[k]}</button>
                  ))}
                </div>
              </div>
              <fieldset className="space-y-4">
                <legend className="mb-1 text-sm font-semibold">{t.shocks}</legend>
                {SHOCKS.map((k) => (
                  <label key={k} className="block text-sm">
                    <span className="flex items-baseline justify-between gap-2"><span>{t.keys[k]}</span><span className="tabular font-semibold">{pct(s[k])}</span></span>
                    <input type="range" min={0} max={SHOCK_MAX[k]} step={k === "disaster" ? 25 : 1} value={s[k]} onChange={(e) => set[k](Number(e.target.value))} data-testid={`stress-range-${k}`} aria-valuetext={pct(s[k])} className="mt-1 w-full accent-[var(--accent)]" />
                    <span className="block text-xs text-ink-2">{t.helps[k]}</span>
                  </label>
                ))}
              </fieldset>
              <button type="button" onClick={() => apply("calm")} data-testid="stress-reset" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-sm hover:border-accent cursor-pointer"><RotateCcw size={14} aria-hidden />{t.reset}</button>
            </Card>
            <Card>
              <CardHeader><div><CardTitle>{t.chart}</CardTitle><CardDescription>{t.chartSub}</CardDescription></div></CardHeader>
              <p className="mb-4 font-medium" aria-live="polite" data-testid="stress-summary">{zero ? t.summaryCalm : fill(t.summary, { n: done.length, a: count("absorbed"), d: count("dented"), b: count("below"), g: count("gone") })}</p>
              <ol className="space-y-2" data-testid="stress-list">
                {rows.map(({ b, r }) => {
                  const left = r ? Math.max(0, 1 - r.entame) : 0, Icon = r ? ICON[r.statut] : Info;
                  return (
                    <li key={b.id} data-status={r?.statut ?? "na"} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-xs sm:grid-cols-[11rem_minmax(0,1fr)_14rem]">
                      <span className="truncate font-medium" title={b.nom}>{b.nom} <span className="font-normal text-ink-2">{b.annee}</span></span>
                      <span aria-hidden className="h-3 overflow-hidden rounded bg-surface-2 max-sm:order-3 max-sm:col-span-2"><span className="block h-full rounded transition-[width] duration-500" style={{ width: `${left * 100}%`, background: r ? BAR[r.statut] : "transparent" }} /></span>
                      <span className={cn("inline-flex items-center justify-end gap-1 whitespace-nowrap sm:justify-start", r ? TONE[r.statut] : "text-ink-2")}><Icon size={14} aria-hidden className="shrink-0" /><span className="tabular font-semibold">{r ? pct(left * 100) : ""}</span> {r ? t.status[r.statut] : t.na}</span>
                    </li>
                  );
                })}
              </ol>
              {done.length < rows.length && <p className="mt-3 text-xs text-ink-2">{t.na}{colon(locale)} {t.nd}.</p>}
              {missing.length > 0 && <p className="mt-2 text-xs text-ink-2">{fill(t.missing, { n: missing.join(", ") })}</p>}
            </Card>
          </div>
        </PageTab>
        <PageTab id="rupture">
          <Card data-testid="stress-breaking">
            <CardHeader><div><CardTitle>{t.breaking}</CardTitle><CardDescription>{t.breakingSub}</CardDescription></div>
              <div className="w-full sm:w-64"><Select id="stress-pick" label={t.pick} value={sel.id} onChange={(e) => setPick(e.target.value)} data-testid="stress-pick">{bases.map((b) => <option key={b.id} value={b.id}>{b.nom}</option>)}</Select></div></CardHeader>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {SHOCKS.map((k) => {
                const x = breaking(sel, k);
                const line = (v: number | null, label: string) => <p className="mt-1"><span className="font-display text-xl font-semibold tabular">{v === null || v === Infinity ? <span className="font-sans text-sm font-normal text-ink-2">{t.na}</span> : v > 999 ? fill(t.never, { n: n(999) }) : pct(v, v < 10 ? 1 : 0)}</span> <span className="block text-xs text-ink-2">{label}</span></p>;
                return <li key={k} className="rounded-xl border border-line bg-surface-2 p-3 text-sm"><p className="font-medium">{t.keys[k]}</p>{line(x.profit, t.onlyProfit)}{line(x.margin, t.onlyMargin)}</li>;
              })}
            </ul>
            {selR && selR.perte > 0 && (
              <p className="mt-4 text-sm" data-testid="stress-detail">{t.detail}{colon(locale)} {SHOCKS.filter((k) => selR.parts[k] > 0).map((k) => `${t.keys[k]} ${m(selR.parts[k])}`).join(" + ")} = <strong>{m(selR.perte)} {unitM(locale)}</strong>. {t.profit}{colon(locale)} {m(sel.rn)} {unitM(locale)}. {t.left}{colon(locale)} {m(selR.cp)} {unitM(locale)}.</p>
            )}
            <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">{sel.sources.map((x) => <a key={`${x.url}${x.page}`} href={pageUrl(x.url, x.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{d.source}{colon(locale)} CMF, {sel.nom} {sel.annee}{x.page ? ` (p. ${x.page})` : ""}</a>)}</p>
          </Card>
        </PageTab>
        <PageTab id="detail" className="space-y-6">
          <Card data-testid="stress-table">
            <CardHeader><CardTitle>{t.table}</CardTitle></CardHeader>
            <DataTable caption={t.table} exportLabel={d.exportLabel} filename="test-de-resistance"
              columns={[{ label: t.company }, { label: t.year, numeric: true }, { label: `${t.loss} (${unitM(locale)})`, numeric: true }, { label: `${t.profit} (${unitM(locale)})`, numeric: true }, { label: `${t.left} (${unitM(locale)})`, numeric: true }, { label: t.before, numeric: true }, { label: t.after, numeric: true }, { label: t.result }]}
              rows={rows.map(({ b, r }) => [{ text: b.nom, raw: b.nom }, { text: String(b.annee), raw: b.annee }, { text: r ? m(r.perte) : t.na, raw: r ? r.perte / 1e6 : null }, { text: m(b.rn), raw: b.rn / 1e6 }, { text: r ? m(r.cp) : t.na, raw: r ? r.cp / 1e6 : null },
                { text: margin(b.marge !== null && b.exigence ? b.marge / b.exigence : null), raw: b.marge !== null && b.exigence ? (b.marge / b.exigence) * 100 : null }, { text: margin(r?.apres ?? null), raw: r?.apres != null ? r.apres * 100 : null }, { text: r ? t.status[r.statut]! : t.na, raw: r ? t.status[r.statut]! : null }])} />
          </Card>
          <section className="max-w-3xl text-sm"><h2 className="mb-2 font-display text-base font-semibold">{t.method} <Badge variant="calc">{d.calculated}</Badge></h2><ul className="list-disc space-y-1 ps-5 text-ink-2">{t.rules.map((x) => <li key={x}>{x}</li>)}</ul></section>
        </PageTab>
      </PageTabs>
    </div>
  );
}
