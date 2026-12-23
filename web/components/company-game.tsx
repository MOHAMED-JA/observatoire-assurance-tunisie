"use client";

import { Award, CircleDashed, Info, Newspaper, Play, RotateCcw, Shuffle, Undo2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Chart } from "./chart";
import { DataTable } from "./data-table";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { colon, fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import type { Runner } from "@/lib/goal";
import { getDict } from "@/lib/i18n";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { fill } from "@/lib/i18n-plus";
import { NEUTRAL, PRICE, YEARS, drawEvents, marketPace, medals, play, type Decision, type Start, type Turn } from "@/lib/manager";
import { oneOf, useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";

export function CompanyGame({ locale, starts, runners }: { locale: SiteLocale; starts: Start[]; runners: Runner[] }) {
  const t = getLab2Dict(locale).manager, d = getDict(locale);
  const [cid, setCid] = useUrlState<string>("c", String(starts[0]!.id), oneOf(starts.map((s) => String(s.id))));
  const [seed, setSeed] = useUrlState<number>("partie", 1, (r) => (/^\d{1,6}$/.test(r) ? Number(r) : undefined));
  const [on, setOn] = useState(false);
  const [past, setPast] = useState<Decision[]>([]);
  const [now, setNow] = useState<Decision>(NEUTRAL);
  const news = useRef<HTMLDivElement>(null);
  const s = starts.find((x) => String(x.id) === cid)!;
  const pace = useMemo(() => marketPace(runners), [runners]);
  const events = useMemo(() => drawEvents(seed), [seed]);
  const turns = useMemo(() => play(s, runners, pace, events, past), [s, runners, pace, events, past]);
  const auto = useMemo(() => play(s, runners, pace, events, Array.from({ length: YEARS }, () => NEUTRAL)), [s, runners, pace, events]);
  const last = turns.at(-1), over = turns.length === YEARS || !!last?.faillite;
  useEffect(() => { if (past.length) news.current?.focus({ preventScroll: false }); }, [past.length]);
  const n = (v: number, dg = 1) => fmtNumber(v, locale, dg)!;
  const m = (v: number) => `${n(v)} ${unitM(locale)}`;
  const pct = (v: number, dg = 1) => `${n(v * 100, dg)}${pctSign(locale)}`;
  const signed = (v: number, f: (x: number) => string) => (/[1-9]/.test(f(Math.abs(v))) ? `${v > 0 ? "+" : "−"}${f(Math.abs(v))}` : f(0));
  const r0 = 1 + runners.filter((r) => r.primes > runners.find((x) => x.id === s.id)!.primes).length;
  const p0 = runners.find((x) => x.id === s.id)!.primes / runners.reduce((x, r) => x + r.primes, 0);
  const cur = last ?? { primes: s.primes, resultat: s.resultat, capitaux: s.capitaux, rang: r0, part: p0, combine: s.sp + s.frais };
  const ref = turns.length > 1 ? turns.at(-2)! : { primes: s.primes, resultat: s.resultat, capitaux: s.capitaux, rang: r0, part: p0, combine: s.sp + s.frais };
  const restart = (newSeed?: number) => { if (newSeed !== undefined) setSeed(newSeed); setPast([]); setNow(NEUTRAL); };
  const set = <K extends keyof Decision>(k: K, v: Decision[K]) => setNow((x) => ({ ...x, [k]: v }));
  const pick = (k: "sales" | "selection" | "cover" | "invest", opts: string[]) => <Segmented label={t[k]} value={String(now[k])} onChange={(v) => set(k, Number(v) as never)} options={opts.map((label, i) => ({ value: String(i), label }))} />;
  const tile = (label: string, v: string, delta: string | null, good: boolean | null) => (
    <li key={label} className="rounded-xl border border-line bg-surface-2 p-3"><p className="text-xs text-ink-2">{label}</p><p className="font-display text-xl font-semibold tabular"><bdi>{v}</bdi></p>
      {delta && <p className={cn("text-xs tabular", good === null || !/^[+−]|→/.test(delta) ? "text-ink-2" : good ? "text-good-ink" : "text-critical-ink")}><bdi>{delta}</bdi></p>}</li>);
  const medal = over ? medals(turns, auto) : null;
  const sum = (x: Turn[]) => x.reduce((a, b) => a + b.resultat, 0);
  const pts = (v: number) => `${n(v * 100)}`;
  return (
    <div className="space-y-6" data-testid="game" data-turn={turns.length}>
      <p role="note" className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm"><Info size={17} aria-hidden className="mt-0.5 shrink-0" />{t.warning}</p>
      {!on ? (
        <Card className="max-w-2xl space-y-4">
          <Select id="game-c" label={t.pick} value={cid} onChange={(e) => setCid(e.target.value)} data-testid="game-c">{starts.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</Select>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{tile(t.primes, m(s.primes), null, null)}{tile(t.result, m(s.resultat), null, null)}{tile(t.equity, m(s.capitaux), null, null)}{tile(t.combined, pct(s.sp + s.frais), null, null)}{tile(t.rank, String(r0), null, null)}{tile(t.share, pct(p0), null, null)}</ul>
          <p className="text-xs"><a href={pageUrl(s.url, s.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{fill(t.base, { y: s.annee })}</a>{s.placAnnee !== s.annee && <span className="block text-ink-2">{fill(t.oldPlac, { y: s.placAnnee })}</span>}</p>
          <Button className="h-11 px-5 text-base" onClick={() => { restart(Math.floor(Math.random() * 999999) + 1); setOn(true); }} data-testid="game-start"><Play size={17} aria-hidden />{t.start}</Button>
        </Card>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-display text-xl font-semibold">{s.nom} <span className="font-sans text-sm font-normal text-ink-2">{over ? t.end : fill(t.turn, { i: turns.length + 1, n: YEARS })}</span></p>
            <Button variant="outline" onClick={() => { setOn(false); restart(); }} data-testid="game-quit"><Undo2 size={15} aria-hidden />{t.quit}</Button>
          </div>
          {last && (
            <div ref={news} tabIndex={-1} className="scroll-mt-24 rounded-2xl border-2 border-accent bg-accent-soft p-5 outline-none" data-testid="game-news">
              <p className="flex items-center gap-2 font-display text-lg font-semibold"><Newspaper size={20} aria-hidden />{last.annee}{colon(locale)} {t.events[last.event]}</p>
              <p className="mt-1 text-sm">{t.eventsWhat[last.event]} {t.growth}{colon(locale)} <bdi>{signed(last.croissance, (x) => pct(x))}</bdi>. {t.result}{colon(locale)} <bdi>{m(last.resultat)}</bdi>.</p>
              {last.faillite && <p className="mt-2 font-semibold">{fill(t.bankrupt, { y: last.annee })}</p>}
            </div>
          )}
          <Card>
            <CardHeader><CardTitle>{t.board}, {last?.annee ?? s.annee}</CardTitle><Badge variant="calc">{last ? d.calculated : "CMF, FTUSA"}</Badge></CardHeader>
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6" data-testid="game-board">
              {tile(t.primes, m(cur.primes), last ? signed(cur.primes / ref.primes - 1, (x) => pct(x)) : null, cur.primes >= ref.primes)}
              {tile(t.result, m(cur.resultat), last ? signed(cur.resultat - ref.resultat, m) : null, cur.resultat >= ref.resultat)}
              {tile(t.equity, m(cur.capitaux), last ? signed(cur.capitaux - ref.capitaux, m) : null, cur.capitaux >= ref.capitaux)}
              {tile(t.combined, pct(cur.combine), last ? signed(cur.combine - ref.combine, pts) : null, cur.combine <= ref.combine)}
              {tile(t.rank, String(cur.rang), last && cur.rang !== ref.rang ? `${ref.rang} → ${cur.rang}` : null, cur.rang <= ref.rang)}
              {tile(t.share, pct(cur.part), last ? signed(cur.part - ref.part, pts) : null, cur.part >= ref.part)}
            </ul>
          </Card>
          {!over ? (
            <Card data-testid="game-decisions">
              <CardHeader><CardTitle>{fill(t.choose, { y: s.annee + turns.length + 1 })}</CardTitle></CardHeader>
              <div className="grid gap-5 md:grid-cols-2">
                <label className="block text-sm md:col-span-2"><span className="flex justify-between font-medium"><span>{t.price}</span><bdi className="tabular">{signed(now.price / 100, (x) => pct(x, 0))}</bdi></span>
                  <input type="range" min={PRICE.min} max={PRICE.max} step={1} value={now.price} onChange={(e) => set("price", Number(e.target.value))} data-testid="game-price" aria-valuetext={`${now.price} %`} className="mt-1 w-full accent-[var(--accent)]" /><span className="text-xs text-ink-2">{t.priceHelp}</span></label>
                {pick("sales", t.salesO)}{pick("selection", t.selectionO)}{pick("cover", t.coverO)}{pick("invest", t.investO)}
              </div>
              <Button className="mt-5 h-11 px-5 text-base" onClick={() => setPast((x) => [...x, now])} data-testid="game-go"><Play size={17} aria-hidden />{t.go}</Button>
            </Card>
          ) : medal && (
            <Card data-testid="game-end">
              <CardHeader><div><CardTitle>{t.end}{colon(locale)} {fill(t.score, { n: medal.count })}</CardTitle><CardDescription>{t.versus}</CardDescription></div></CardHeader>
              <ul className="space-y-2">{(["profit", "share", "equity"] as const).map((k) => <li key={k} className={cn("flex items-center gap-2", medal[k] ? "font-semibold" : "text-ink-2")}>{medal[k] ? <Award size={20} aria-hidden className="shrink-0 text-good-ink" /> : <CircleDashed size={20} aria-hidden className="shrink-0" />}{t.medals[k]} <span className="text-xs font-normal">({medal[k] ? t.won : t.lost})</span></li>)}</ul>
              <div className="mt-5"><Chart kind="bar" trend={false} locale={locale} categories={auto.map((x) => String(x.annee))} unit={unitM(locale)} digits={1} height={240} ariaLabel={t.chart}
                series={[{ name: t.you, data: auto.map((_, i) => (turns[i] ? Math.round(turns[i]!.resultat * 10) / 10 : null)) }, { name: t.auto, hatched: true, data: auto.map((x) => Math.round(x.resultat * 10) / 10) }]} /></div>
              <p className="mt-2 text-sm">{t.cumul}{colon(locale)} {t.you} <strong><bdi>{m(sum(turns))}</bdi></strong>, {t.auto} <bdi>{m(sum(auto))}</bdi>. {t.rank}{colon(locale)} {last!.rang} / {auto.at(-1)!.rang}. {t.equity}{colon(locale)} <bdi>{m(last!.capitaux)}</bdi> / <bdi>{m(auto.at(-1)!.capitaux)}</bdi>.</p>
              <div className="mt-4 flex flex-wrap gap-2"><Button className="h-10" onClick={() => restart()} data-testid="game-again"><RotateCcw size={15} aria-hidden />{t.again}</Button><Button variant="outline" className="h-10" onClick={() => restart(Math.floor(Math.random() * 999999) + 1)}><Shuffle size={15} aria-hidden />{t.fresh}</Button></div>
            </Card>
          )}
          {turns.length > 0 && (
            <Card data-testid="game-log">
              <CardHeader><CardTitle>{t.log}</CardTitle></CardHeader>
              <DataTable caption={t.log} exportLabel={d.exportLabel} filename="journal-de-bord" columns={[{ label: t.year }, { label: t.event }, { label: t.price, numeric: true }, { label: `${t.primes} (${unitM(locale)})`, numeric: true }, { label: t.combined, numeric: true }, { label: `${t.result} (${unitM(locale)})`, numeric: true }, { label: `${t.equity} (${unitM(locale)})`, numeric: true }, { label: t.rank, numeric: true }]}
                rows={turns.map((x) => [{ text: String(x.annee), raw: x.annee }, { text: t.events[x.event]!, raw: t.events[x.event]! }, { text: signed(x.decision.price / 100, (v) => pct(v, 0)), raw: x.decision.price }, { text: n(x.primes), raw: x.primes }, { text: pct(x.combine), raw: x.combine * 100 }, { text: n(x.resultat), raw: x.resultat }, { text: n(x.capitaux), raw: x.capitaux }, { text: String(x.rang), raw: x.rang }])} />
            </Card>
          )}
        </>
      )}
      <details className="max-w-3xl text-sm"><summary className="cursor-pointer font-medium text-accent">{t.rulesTitle}</summary><ul className="mt-2 list-disc space-y-1 ps-5 text-ink-2">{t.rules.map((x) => <li key={x}>{x}</li>)}</ul></details>
    </div>
  );
}
