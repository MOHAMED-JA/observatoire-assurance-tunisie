"use client";

import { ArrowDown, ArrowUp, Building2, Footprints, Glasses, Pause, Play, RotateCcw, RotateCw, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Card } from "./ui/card";
import { Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { buildCity } from "@/lib/city";
import type { Mode, SceneApi } from "@/lib/city-scene";
import { colon, fmtNumber, pctSign, type SiteLocale } from "@/lib/format";
import type { MarketYear } from "@/lib/market-years";
import { getDict } from "@/lib/i18n";
import { getCityDict } from "@/lib/i18n-ville";
import { fill } from "@/lib/i18n-plus";
import { useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";

export function MarketCity({ locale, years, missing, colors }: { locale: SiteLocale; years: MarketYear[]; missing: number[]; colors: Record<string, { clair: string; sombre: string }> }) {
  const t = getCityDict(locale);
  const d = getDict(locale);
  const last = years.length - 1;
  const [param, setParam] = useUrlState("annee", String(years[last]!.annee), (r) => (years.some((y) => String(y.annee) === r) ? r : undefined));
  const idx = Math.max(0, years.findIndex((y) => String(y.annee) === param));
  const year = years[idx]!;
  const city = useMemo(() => buildCity(years), [years]);
  const [state, setState] = useState<"load" | "ready" | "failed">("load");
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<Mode>("over");
  const [vr, setVr] = useState<"no" | "yes" | "on">("no");
  const [picked, setPicked] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), labels = useRef<HTMLDivElement>(null);
  const api = useRef<SceneApi | null>(null);
  const yearRef = useRef(year); yearRef.current = year;
  const n = (v: number | null, dg: number) => fmtNumber(v, locale, dg) ?? d.na;
  const values = (y: MarketYear) => new Map(y.compagnies.map((p) => [p.key, p.primes]));

  useEffect(() => {
    let alive = true;
    const dark = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    void import("@/lib/city-scene").then(({ createScene }) => {
      if (!alive) return;
      api.current = createScene({
        box: box.current!, canvas: canvas.current!, labels: labels.current!, city, dark, reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        colors: Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, dark ? c.sombre : c.clair])),
        onPick: setPicked, onVr: (on) => { setVr(on ? "on" : "yes"); if (!on) setMode("over"); },
      });
      api.current.setYear(values(yearRef.current), true);
      setState("ready");
    }).catch(() => { if (alive) setState("failed"); });
    const xr = (navigator as unknown as { xr?: { isSessionSupported(m: string): Promise<boolean> } }).xr;
    xr?.isSessionSupported("immersive-vr").then((ok) => { if (alive && ok) setVr("yes"); }).catch(() => {});
    return () => { alive = false; api.current?.dispose(); api.current = null; };
    // la scène est créée une fois ; les années passent par setYear
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [city, colors]);
  useEffect(() => { api.current?.setYear(values(year), true); }, [year]);
  useEffect(() => { api.current?.focus(picked); }, [picked, state]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const i = years.indexOf(yearRef.current);
      if (i >= last) setPlaying(false); else setParam(String(years[i + 1]!.annee));
    }, 1100);
    return () => window.clearInterval(id);
  }, [playing, years, last, setParam]);

  const change = (m: Mode) => { setMode(m); api.current?.setMode(m); if (m === "walk") { setPicked(null); canvas.current?.focus(); } };
  const held = useRef(new Set<string>());
  const keys = (e: React.KeyboardEvent, down: boolean) => {
    if (mode !== "walk" || !/^Arrow/.test(e.key)) return;
    e.preventDefault();
    if (down) held.current.add(e.key); else held.current.delete(e.key);
    const h = held.current;
    api.current?.move((h.has("ArrowUp") ? 1 : 0) - (h.has("ArrowDown") ? 1 : 0), (h.has("ArrowLeft") ? 1 : 0) - (h.has("ArrowRight") ? 1 : 0));
  };
  const pad = (label: string, icon: React.ReactNode, f: number, r: number) => {
    const go = () => api.current?.move(f, r), halt = () => api.current?.move(0, 0);
    return <button type="button" aria-label={label} title={label} onPointerDown={go} onPointerUp={halt} onPointerLeave={halt} onPointerCancel={halt} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } }} onKeyUp={halt} onBlur={halt}
      className="grid size-11 touch-none select-none place-items-center rounded-xl border border-line bg-surface text-ink shadow-panel cursor-pointer">{icon}</button>;
  };
  const hit = picked ? year.compagnies.find((p) => p.key === picked) : undefined;
  const lot = picked ? city.lots.find((l) => l.key === picked) : undefined;
  const pc = pctSign(locale);
  // calculée seulement si l'exercice précédent est publié
  const growth = (g: number | null) => (g === null ? d.na : `${g > 0 ? "+" : ""}${n(g, 1)}`);

  return (
    <Card className="overflow-hidden p-0" data-testid="city" data-state={state} data-year={year.annee} data-mode={mode}>
      <div ref={box} className="relative h-[clamp(22rem,62vh,40rem)] overflow-hidden bg-surface-2">
        <canvas ref={canvas} tabIndex={0} role="img" data-testid="city-canvas" className={cn("block size-full touch-none", state !== "ready" && "invisible")}
          aria-label={fill(t.canvas, { y: year.annee, n: year.compagnies.length, t: `${n(year.total, 0)} ${t.mdt}` })}
          onKeyDown={(e) => keys(e, true)} onKeyUp={(e) => keys(e, false)} onBlur={() => { held.current.clear(); api.current?.move(0, 0); }} />
        <div ref={labels} aria-hidden dir="ltr" className="pointer-events-none absolute inset-0 overflow-hidden" />
        <p className="pointer-events-none absolute start-3 top-3 rounded-xl border border-line bg-surface px-3 py-1.5 font-display text-2xl font-semibold tabular">{year.annee}</p>
        {state !== "ready" && <p role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-sm">{state === "load" ? t.load : t.failed}</p>}
        {lot && (
          <div role="status" data-testid="city-card" className="absolute end-3 top-3 w-56 rounded-xl border border-line bg-surface p-3 text-sm shadow-panel">
            <button type="button" onClick={() => setPicked(null)} aria-label={t.close} className="absolute end-1 top-1 grid size-8 place-items-center rounded-full text-ink-2 hover:text-ink cursor-pointer"><X size={15} aria-hidden /></button>
            <p className="pe-7 font-semibold leading-tight">{lot.nom}</p>
            {hit ? <dl className="mt-2 grid grid-cols-[1fr_auto] gap-x-2 gap-y-0.5 text-xs"><dt>{t.primes}</dt><dd className="tabular">{n(hit.primes, 1)} {t.mdt}</dd><dt>{t.part}</dt><dd className="tabular">{n(hit.part, 2)}{pc}</dd><dt>{t.rang}</dt><dd className="tabular">{hit.rang}</dd><dt>{t.growth}</dt><dd className="tabular">{growth(hit.croissance)}{hit.croissance === null ? "" : pc}</dd></dl>
              : <p className="mt-2 text-xs text-ink-2">{year.annee}{colon(locale)} {d.na}</p>}
            {lot.company_id !== null && <Link href={`/${locale}/compagnies/${lot.company_id}/`} className="mt-2 inline-block text-xs text-accent hover:underline">{t.sheet}</Link>}
          </div>
        )}
        {mode === "walk" && state === "ready" && (
          <div dir="ltr" className="absolute bottom-3 start-3 grid grid-cols-3 gap-1.5" data-testid="city-pad">
            <span />{pad(t.fwd, <ArrowUp size={18} aria-hidden />, 1, 0)}<span />
            {pad(t.left, <RotateCcw size={18} aria-hidden />, 0, 1)}{pad(t.back, <ArrowDown size={18} aria-hidden />, -1, 0)}{pad(t.right, <RotateCw size={18} aria-hidden />, 0, -1)}
          </div>
        )}
      </div>
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" data-testid="city-play" onClick={() => { if (!playing && idx >= last) setParam(String(years[0]!.annee)); setPlaying(!playing); }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink hover:opacity-90 cursor-pointer">{playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{playing ? t.pause : t.play}</button>
          <label className="flex min-w-56 flex-1 items-center gap-3 text-sm"><span className="font-medium">{t.year}</span>
            <input type="range" min={0} max={last} value={idx} data-testid="city-year" aria-valuetext={String(year.annee)} className="flex-1 accent-[var(--accent)]" onChange={(e) => { setPlaying(false); setParam(String(years[Number(e.target.value)]!.annee)); }} />
            <span className="w-12 font-semibold tabular">{year.annee}</span></label>
        </div>
        {state === "ready" && (
          <div className="flex flex-wrap items-end gap-3">
            {([["over", t.over, Building2], ["walk", t.walk, Footprints]] as const).map(([m, label, Icon]) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => change(m)} data-testid={`city-${m}`}
                className={cn("inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 text-sm cursor-pointer", mode === m ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface hover:border-accent")}><Icon size={16} aria-hidden />{label}</button>
            ))}
            {vr !== "no" && <button type="button" data-testid="city-vr" onClick={() => { setPicked(null); void api.current?.enterVr().catch(() => {}); }} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm hover:border-accent cursor-pointer"><Glasses size={16} aria-hidden />{t.vr}</button>}
            <div className="min-w-52 flex-1"><Select id="city-pick" label={t.pick} value={picked ?? ""} onChange={(e) => { if (mode === "walk") change("over"); setPicked(e.target.value || null); }} data-testid="city-pick">
              <option value="">{t.none}</option>{[...city.lots].sort((a, b) => a.nom.localeCompare(b.nom, "fr")).map((l) => <option key={l.key} value={l.key}>{l.nom}</option>)}
            </Select></div>
          </div>
        )}
        <p className="text-sm" data-testid="city-total">{fill(t.total, { y: year.annee, n: year.compagnies.length, t: `${n(year.total, 0)} ${t.mdt}` })}</p>
        <div className="max-w-3xl space-y-1 text-xs text-ink-2">
          <p>{mode === "walk" ? t.hintWalk : t.hintOver} {vr === "no" ? t.noVr : t.hintVr}</p>
          <p>{t.scale}</p><p>{t.money}</p>
          {missing.length > 0 && <p data-testid="city-missing">{fill(t.missing, { y: missing.join(", ") })}</p>}
        </div>
        <ChartTable summary={t.table} caption={fill(t.tableCaption, { y: year.annee })} exportLabel={d.exportLabel} filename={`ville-${year.annee}`}
          columns={[{ label: t.rang, numeric: true }, { label: t.societe }, { label: `${t.primes} (${t.mdt})`, numeric: true }, { label: `${t.part} (%)`, numeric: true }, { label: `${t.growth} (%)`, numeric: true }]}
          rows={year.compagnies.map((p) => [{ raw: p.rang, text: String(p.rang) }, { raw: p.nom, text: p.nom }, { raw: p.primes, text: n(p.primes, 1) }, { raw: p.part, text: n(p.part, 2) }, { raw: p.croissance ?? "", text: growth(p.croissance) }])} />
        <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(year.url, year.page)} page={year.page} />
      </div>
    </Card>
  );
}
