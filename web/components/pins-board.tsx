"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Download, ExternalLink, FileText, Pin as PinIcon, Plus, Trash2, Upload, X } from "lucide-react";
import { CompanyLogo } from "./company-logo";
import { usePins } from "./pin-button";
import { Button } from "./ui/button";
import { fmtRatio } from "@/lib/analysis";
import { pctSign, fmtDate, fmtNumber, type Locale } from "@/lib/format";
import { getPinsDict, type PinsDict } from "@/lib/i18n-pins";
import { fill } from "@/lib/i18n-plus";
import type { CompanySummary, ExportContext } from "@/lib/selection-export";
import { SelectionExport } from "./selection-export-panel";
import { addPin, mergePins, movePin, pinKey, PINS_MAX, removePin, writePins, type Pin } from "@/lib/pins";

export type { CompanySummary } from "@/lib/selection-export";

function Sparkline({ points, label }: { points: [number, number][]; label: string }) {
  if (points.length < 2) return null;
  const w = 160, h = 40, max = Math.max(...points.map((p) => p[1])), min = Math.min(...points.map((p) => p[1]));
  const x = (i: number) => 2 + (i / (points.length - 1)) * (w - 4);
  const y = (v: number) => h - 4 - ((v - min) / (max - min || 1)) * (h - 10);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[1]).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-10 w-full" style={{ direction: "ltr" }} role="img" aria-label={label}>
      <path d={`${line} L${x(points.length - 1)},${h} L${x(0)},${h} Z`} fill="var(--accent)" opacity="0.1" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(points.length - 1)} cy={y(points.at(-1)![1])} r="3" fill="var(--accent)" />
    </svg>
  );
}

function Order({ k, d, pins, first, last }: { k: string; d: PinsDict; pins: Pin[]; first: boolean; last: boolean }) {
  const btn = "grid h-9 w-9 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-surface-2 hover:text-ink disabled:opacity-30 cursor-pointer disabled:cursor-default";
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" className={btn} disabled={first} onClick={() => writePins(movePin(pins, k, -1))} aria-label={d.up} title={d.up}>
        <ArrowUp size={15} aria-hidden /></button>
      <button type="button" className={btn} disabled={last} onClick={() => writePins(movePin(pins, k, 1))} aria-label={d.down} title={d.down}>
        <ArrowDown size={15} aria-hidden /></button>
      <button type="button" className={`${btn} hover:text-critical-ink`} onClick={() => writePins(removePin(pins, k))} aria-label={d.remove} title={d.remove}
        data-testid="pin-remove"><X size={16} aria-hidden /></button>
    </div>
  );
}

export function PinsBoard({ locale, companies, context }: { locale: Locale; companies: CompanySummary[]; context: ExportContext }) {
  const d = getPinsDict(locale);
  const pins = usePins();
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!note) return;
    const t = window.setTimeout(() => setNote(null), 5000);
    return () => window.clearTimeout(t);
  }, [note]);

  if (!ready) return <div className="h-40 animate-pulse rounded-2xl bg-surface-2" aria-hidden />;

  const byId = new Map(companies.map((c) => [c.id, c]));
  const companyPins = pins.filter((p): p is Extract<Pin, { kind: "company" }> => p.kind === "company" && byId.has(p.id));
  const viewPins = pins.filter((p): p is Extract<Pin, { kind: "view" }> => p.kind === "view");
  const free = companies.filter((c) => !companyPins.some((p) => p.id === c.id)).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const na = d.na;
  const pct = (v: number | null, digits = 1) => (v === null ? na : `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtNumber(Math.abs(v * 100), locale, digits)}${pctSign(locale)}`);

  const exportPins = () => {
    const blob = new Blob([JSON.stringify({ format: "oat-pins", version: 1, exporte_le: new Date().toISOString(), pins }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mon-tableau-de-bord-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const importPins = async (f: File | undefined) => {
    if (!f) return;
    try {
      const merged = mergePins(pins, JSON.parse(await f.text()));
      writePins(merged);
      setNote(fill(d.imported, { n: merged.length - pins.length }));
    } catch { setNote(d.importError); }
    if (file.current) file.current.value = "";
  };

  return (
    <div className="space-y-6" data-testid="pins-board">
      <div className="flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <label className="flex min-w-64 flex-col gap-1 text-sm">
          <span className="text-ink-2">{d.add}</span>
          <span className="flex items-center gap-2">
            <Plus size={16} aria-hidden className="text-accent" />
            <select className="h-10 flex-1 rounded-xl border border-line bg-surface px-2" value="" data-testid="pin-add"
              disabled={pins.length >= PINS_MAX}
              onChange={(e) => { const id = Number(e.target.value); if (id) writePins(addPin(pins, { kind: "company", id, at: new Date().toISOString() })); }}>
              <option value="">{d.addPlaceholder}</option>
              {free.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-2 tabular" data-testid="pin-count">{fill(d.count, { n: pins.length, max: PINS_MAX })}</span>
          <Button variant="outline" size="sm" onClick={exportPins} disabled={pins.length === 0}><Download size={14} aria-hidden />{d.export}</Button>
          <Button variant="outline" size="sm" onClick={() => file.current?.click()}><Upload size={14} aria-hidden />{d.import}</Button>
          <input ref={file} type="file" accept="application/json,.json" className="hidden" data-testid="pin-import"
            onChange={(e) => importPins(e.target.files?.[0])} />
          <Button variant="ghost" size="sm" disabled={pins.length === 0}
            onClick={() => { if (window.confirm(d.clearConfirm)) writePins([]); }}><Trash2 size={14} aria-hidden />{d.clear}</Button>
        </div>
        {/* place réservée : le message n'apparaît ni ne disparaît en décalant les cartes */}
        <p role="status" aria-live="polite" className="min-h-5 w-full text-sm text-accent" data-testid="pins-status">{note}</p>
      </div>

      {pins.length === 0 && (
        <div className="rounded-2xl border border-dashed border-line p-8 text-center" data-testid="pins-empty">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-accent-soft text-accent"><PinIcon size={22} aria-hidden /></span>
          <p className="font-display text-lg font-semibold">{d.emptyTitle}</p>
          <p className="mx-auto mt-1 max-w-[60ch] text-sm text-ink-2">{d.emptyBody}</p>
        </div>
      )}

      {companyPins.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">{fill(d.companies, { n: companyPins.length })}</h2>
          <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {companyPins.map((p, i) => {
              const c = byId.get(p.id)!;
              return (
                <li key={pinKey(p)} className="pop-in flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-4" data-testid="pin-card">
                  <div className="flex items-start justify-between gap-2">
                    <Link href={`/${locale}/compagnies/${c.id}/`} className="flex min-w-0 items-center gap-3 hover:underline">
                      <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="sm" />
                      <span className="truncate font-semibold">{c.nom}</span>
                    </Link>
                    <Order k={pinKey(p)} d={d} pins={pins} first={i === 0} last={i === companyPins.length - 1} />
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-2 text-sm [&_dd]:break-words [&_dt]:break-words">
                    <div><dt className="text-[11px] text-ink-2">{fill(d.primes, { y: c.annee ?? "" })}</dt>
                      <dd className="font-semibold tabular">{c.primes === null ? na : `${fmtNumber(c.primes, locale, 1)} MDT`}</dd></div>
                    <div><dt className="text-[11px] text-ink-2">{fill(d.share, { y: c.annee ?? "" })}</dt>
                      <dd className="font-semibold tabular">{c.part === null ? na : `${fmtNumber(c.part, locale, 2)}${pctSign(locale)}`}</dd></div>
                    <div><dt className="text-[11px] text-ink-2">{fill(d.rank, { y: c.annee ?? "" })}</dt>
                      <dd className="font-semibold tabular">{c.rang === null ? na : `${c.rang} / ${c.n}`}</dd></div>
                    <div><dt className="text-[11px] text-ink-2">{d.growth}</dt>
                      <dd className={`font-semibold tabular ${c.croissance === null ? "" : c.croissance >= 0 ? "text-good-ink" : "text-critical-ink"}`}>
                        {pct(c.croissance)}</dd></div>
                    <div><dt className="text-[11px] text-ink-2">{fill(d.roe, { y: c.exercice ?? "" })}</dt>
                      <dd className="font-semibold tabular">{fmtRatio("roe", c.roe, locale) ?? na}</dd></div>
                    <div><dt className="text-[11px] text-ink-2">{fill(d.combined, { y: c.exercice ?? "" })}</dt>
                      <dd className="font-semibold tabular">{fmtRatio("combine", c.combine, locale) ?? na}</dd></div>
                  </dl>
                  {c.trend.length > 1 && (
                    <div className="mt-3">
                      <p className="text-[11px] text-ink-2">{fill(d.trend, { a: c.trend[0]![0], b: c.trend.at(-1)![0] })}</p>
                      <Sparkline points={c.trend} label={fill(d.trend, { a: c.trend[0]![0], b: c.trend.at(-1)![0] })} />
                    </div>
                  )}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3 text-xs text-ink-2">
                    <span>{fill(d.pinnedOn, { d: fmtDate(p.at, locale) ?? "" })}</span>
                    <span className="flex gap-3">
                      <Link href={`/${locale}/compagnies/${c.id}/`} className="inline-flex items-center gap-1 text-accent hover:underline">
                        <ExternalLink size={12} aria-hidden />{d.openPage}</Link>
                      <Link href={`/${locale}/compagnies/${c.id}/fiche/`} className="inline-flex items-center gap-1 text-accent hover:underline">
                        <FileText size={12} aria-hidden />{d.openSheet}</Link>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-ink-2">{d.sources}</p>
        </section>
      )}

      {viewPins.length > 0 && (
        <section>
          <h2 className="mb-3 font-display text-lg font-semibold">{fill(d.views, { n: viewPins.length })}</h2>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
            {viewPins.map((p, i) => (
              <li key={pinKey(p)} className="pop-in flex items-center justify-between gap-3 px-4 py-2.5" data-testid="pin-view-row">
                <Link href={`/${locale}/${p.path}`} className="group min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-medium group-hover:underline">
                    <PinIcon size={14} aria-hidden className="shrink-0 text-accent" /><span className="truncate">{p.title}</span>
                  </span>
                  <span className="block truncate text-xs text-ink-2" dir="ltr">/{locale}/{p.path}</span>
                </Link>
                <span className="hidden text-xs text-ink-2 sm:inline">{fill(d.pinnedOn, { d: fmtDate(p.at, locale) ?? "" })}</span>
                <Order k={pinKey(p)} d={d} pins={pins} first={i === 0} last={i === viewPins.length - 1} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {companyPins.length > 0 && <SelectionExport locale={locale} companies={companyPins.map((p) => byId.get(p.id)!)} context={context} />}

      <p className="text-xs text-ink-2">{d.local}</p>
    </div>
  );
}
