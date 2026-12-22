"use client";

import { AlertTriangle, CheckCircle2, Maximize2, Minimize2, Pause, Play, Radio, TrendingDown, TrendingUp } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { withUnit, fmtDate, fmtDateTime, fmtNumber, type Locale } from "@/lib/format";
import { ageHours, type CrKpi, type CrRateChange, type CrTick } from "@/lib/control-room";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getSalleDict } from "@/lib/i18n-salle";
import { sourceLabel } from "./source-note";
import { rateLabel, unitLabel } from "@/lib/data-labels";

const PER = 4, ROTATE_MS = 9000;

export function ControlRoom({ locale, kpis, ticks, rateChanges, revisions, lastCollect }: {
  locale: Locale; kpis: CrKpi[]; ticks: CrTick[]; rateChanges: CrRateChange[];
  revisions: { n: number; companies: number; date: string } | null; lastCollect: string | null;
}) {
  const t = getSalleDict(locale);
  const d = getDict(locale);
  const box = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [paused, setPaused] = useState(false);
  const [page, setPage] = useState(0);
  const [now, setNow] = useState<number | null>(null);
  const pages = Math.max(1, Math.ceil(kpis.length / PER));

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    const onFs = () => setFull(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onFs);
    return () => { window.clearInterval(id); document.removeEventListener("fullscreenchange", onFs); };
  }, []);
  useEffect(() => {
    if (paused || pages < 2) return;
    const id = window.setInterval(() => setPage((p) => (p + 1) % pages), ROTATE_MS);
    return () => window.clearInterval(id);
  }, [paused, pages]);

  const toggleFull = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void box.current?.requestFullscreen?.().catch(() => undefined);
  };
  const u = (x: string) => (locale === "en" ? unitLabel(x, locale) : x);
  const n = (v: number | null, dg: number) => fmtNumber(v, locale, dg) ?? d.na;
  const clock = now === null ? "--:--:--" : new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR",
    { timeZone: "Africa/Tunis", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", numberingSystem: "latn" }).format(now);
  const day = now === null ? "" : new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR",
    { timeZone: "Africa/Tunis", weekday: "long", day: "numeric", month: "long", year: "numeric", numberingSystem: "latn" }).format(now);
  const age = now === null ? null : ageHours(lastCollect, now);
  const late = age !== null && age > 36;
  const shown = kpis.slice(page * PER, page * PER + PER);

  return (
    <div ref={box} data-testid="control-room"
      className="relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-[#030817] p-4 text-[#eef3fb] sm:p-6 [&:fullscreen]:rounded-none [&:fullscreen]:p-8">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_10%_0%,rgba(60,110,255,0.22),transparent_70%),radial-gradient(40%_50%_at_95%_100%,rgba(231,0,19,0.14),transparent_70%)]" />
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:linear-gradient(#8fb0ff_1px,transparent_1px),linear-gradient(90deg,#8fb0ff_1px,transparent_1px)] [background-size:48px_48px]" />

      {/* barre du haut : direct, heure de Tunis, commandes */}
      <header className="relative flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#2bd47a]/40 bg-[#2bd47a]/10 px-3 py-1 text-sm font-medium text-[#7ff0b0]">
          <Radio size={15} aria-hidden className="motion-safe:animate-pulse" />{t.live}
        </p>
        <div>
          <p className="font-mono text-3xl font-semibold tabular-nums tracking-wider sm:text-4xl" data-testid="cr-clock">{clock}</p>
          <p className="text-xs text-[#a9b8d8]">{t.tunis}{day ? ` · ${day}` : ""}</p>
        </div>
        <div className="ms-auto flex items-center gap-2">
          <button type="button" onClick={() => setPaused((p) => !p)} data-testid="cr-pause" aria-label={paused ? t.play : t.pause} title={paused ? t.play : t.pause}
            className="grid size-11 place-items-center rounded-full border border-white/15 hover:bg-white/10">{paused ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}</button>
          <button type="button" onClick={toggleFull} data-testid="cr-full"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#8fb0ff] px-4 text-sm font-semibold text-[#030817] hover:opacity-90">
            {full ? <Minimize2 size={17} aria-hidden /> : <Maximize2 size={17} aria-hidden />}{full ? t.exitFull : t.full}
          </button>
        </div>
      </header>

      <div className="relative grid gap-4 lg:grid-cols-[1fr_22rem] [:fullscreen_&]:flex-1">
        {/* indicateurs : quatre à la fois, l'écran change toutes les 9 secondes */}
        <section aria-labelledby="cr-kpis" className="flex flex-col">
          <div className="mb-2 flex items-center gap-3">
            <h2 id="cr-kpis" className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a9b8d8]">{t.kpis}</h2>
            <p className="text-xs text-[#a9b8d8]" data-testid="cr-page">{fill(t.page, { i: page + 1, n: pages })}</p>
            <div className="flex gap-1.5" role="group" aria-label={t.kpis}>
              {Array.from({ length: pages }, (_, i) => (
                <button key={i} type="button" onClick={() => setPage(i)} aria-label={fill(t.page, { i: i + 1, n: pages })} aria-current={i === page}
                  className={`h-1.5 rounded-full transition-all ${i === page ? "w-8 bg-[#8fb0ff]" : "w-3 bg-white/25 hover:bg-white/40"}`} />
              ))}
            </div>
          </div>
          <div key={page} className="grid flex-1 gap-3 sm:grid-cols-2 motion-safe:animate-[tile-in_.6s_ease-out]" aria-live={paused ? "polite" : "off"}>
            {shown.map((k) => {
              const delta = k.prev !== null && k.prev !== 0 ? (k.value / k.prev - 1) * 100 : null;
              return (
                <article key={k.id} data-testid={`cr-kpi-${k.id}`}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a1430] p-5 shadow-[0_0_40px_-20px_rgba(110,150,255,0.6)]">
                  <h3 className="text-sm font-medium text-[#c5d2ee]">{k.label[locale]}</h3>
                  <p className="font-display text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl [:fullscreen_&]:text-6xl">
                    {n(k.value, k.digits)}<span className={`${locale === "en" && k.unit === "%" ? "" : "ms-1.5 "}text-xl font-medium text-[#a9b8d8]`}>{u(k.unit)}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#a9b8d8]">
                    {delta !== null && Math.abs(delta) >= 0.05 && (
                      <span className={`inline-flex items-center gap-1 font-medium ${delta >= 0 ? "text-[#8fb0ff]" : "text-[#ff8a8e]"}`}>
                        {delta >= 0 ? <TrendingUp size={14} aria-hidden /> : <TrendingDown size={14} aria-hidden />}
                        {fill(t.vs, { v: withUnit(n(k.prev, k.digits), u(k.unit), locale) })}
                      </span>
                    )}
                    <span>{/^\d{4}-\d{2}-\d{2}/.test(k.date) ? fmtDate(k.date, locale) ?? k.date : k.date}</span>
                    <a href={k.url} target="_blank" rel="noopener noreferrer" className="underline decoration-white/30 underline-offset-2 hover:text-white">{sourceLabel(k.sourceId, locale)}</a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* alertes : constats sur les fichiers publiés */}
        <section aria-labelledby="cr-alerts" className="flex flex-col gap-2" data-testid="cr-alerts">
          <h2 id="cr-alerts" className="text-xs font-semibold uppercase tracking-[0.18em] text-[#a9b8d8]">{t.alerts}</h2>
          {lastCollect && (
            <p className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${late ? "border-[#fbb315]/50 bg-[#fbb315]/10 text-[#ffd98a]" : "border-[#2bd47a]/30 bg-[#2bd47a]/10 text-[#9ff2c4]"}`} data-testid="cr-fresh">
              {late ? <AlertTriangle size={17} aria-hidden className="mt-0.5 shrink-0" /> : <CheckCircle2 size={17} aria-hidden className="mt-0.5 shrink-0" />}
              {fill(late ? t.freshLate : t.freshOk, { d: fmtDateTime(lastCollect, locale) ?? lastCollect, h: Math.round(age ?? 0) })}
            </p>
          )}
          {rateChanges.length === 0 && <p className="rounded-xl border border-white/10 p-3 text-sm text-[#a9b8d8]">{t.noAlert}</p>}
          {rateChanges.map((r) => (
            <a key={r.code} href={r.url} target="_blank" rel="noopener noreferrer" data-testid="cr-rate-change"
              className="flex items-start gap-2 rounded-xl border border-[#8fb0ff]/30 bg-[#8fb0ff]/10 p-3 text-sm hover:bg-[#8fb0ff]/15">
              {r.to >= r.from ? <TrendingUp size={17} aria-hidden className="mt-0.5 shrink-0" /> : <TrendingDown size={17} aria-hidden className="mt-0.5 shrink-0" />}
              {fill(t.rateChange, { l: rateLabel(r.code, { libelle_fr: r.label.fr, libelle_ar: r.label.ar }, locale), a: withUnit(n(r.from, 2), u(r.unit), locale), b: withUnit(n(r.to, 2), u(r.unit), locale), d: fmtDate(r.date, locale) ?? r.date })}
            </a>
          ))}
          {revisions && revisions.n > 0 && (
            <p className="flex items-start gap-2 rounded-xl border border-white/10 p-3 text-sm text-[#dbe5f8]">
              <AlertTriangle size={17} aria-hidden className="mt-0.5 shrink-0 text-[#ffd98a]" />
              {fill(t.revisions, { n: revisions.n, c: revisions.companies, d: fmtDate(revisions.date, locale) ?? revisions.date })}
            </p>
          )}
          <p className="mt-auto text-xs text-[#a9b8d8]">{t.note}</p>
        </section>
      </div>

      {/* bandeau défilant : en pause au survol, au clavier, ou sur demande ; immobile si le mouvement est réduit */}
      <section aria-labelledby="cr-ticker" className="relative -mx-4 border-t border-white/10 bg-black/30 sm:-mx-6 [:fullscreen_&]:-mx-8">
        <h2 id="cr-ticker" className="sr-only">{t.ticker}</h2>
        <div className="group flex overflow-hidden py-3 motion-reduce:overflow-x-auto" data-testid="cr-ticker">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 || undefined}
              className={`flex shrink-0 items-center gap-8 pe-8 motion-safe:animate-[cr-marquee_90s_linear_infinite] group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] rtl:motion-safe:animate-[cr-marquee-rtl_90s_linear_infinite] ${paused ? "[animation-play-state:paused]" : ""} ${copy === 1 ? "motion-reduce:hidden" : ""}`}>
              {ticks.map((x) => (
                <li key={x.url} className="flex items-center gap-2 whitespace-nowrap text-sm">
                  <span className="rounded bg-[#e70013] px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-white">{fmtDate(x.date, locale) ?? x.date}</span>
                  <a href={x.url} target="_blank" rel="noopener noreferrer" tabIndex={copy === 1 ? -1 : undefined} className="hover:underline"
                    lang={/[؀-ۿ]/.test(x.text[locale]) ? "ar" : locale === "en" && x.titre ? "fr" : undefined}>{x.text[locale]}</a>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </section>
    </div>
  );
}
