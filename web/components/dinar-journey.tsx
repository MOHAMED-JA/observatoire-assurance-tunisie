"use client";

import { Play, RotateCcw, SkipForward } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DataTable } from "./data-table";
import { ReadAloud } from "./speech";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { OUT, coins, totalIn, type Dinar, type DinarData } from "@/lib/dinar";
import { colon, fmtNumber, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getLabDict } from "@/lib/i18n-lab";
import { fill } from "@/lib/i18n-plus";
import { oneOf, useUrlState } from "@/lib/url-state";

type Move = { key: string; text: string; in?: number; out?: number };
const COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)", "var(--series-5)"];
const W = 1000, R = 11, PER = 7, GAP = 25, COLS = 30, TOP = 20;      // piles de 7 pièces de large, caisse de 30

export function DinarJourney({ locale, data, names }: { locale: SiteLocale; data: DinarData; names: Record<number, string> }) {
  const t = getLabDict(locale).dinar, d = getDict(locale);
  const [who, setWho] = useUrlState<string>("c", "m", oneOf(["m", ...data.societes.map((s) => String(s.id))]));
  const list = who === "m" ? data.marche : data.societes.find((s) => String(s.id) === who)!.years;
  const [y, setY] = useUrlState<string>("y", "", (r) => (/^\d{4}$/.test(r) ? r : undefined));
  const x = list.find((v) => String(v.annee) === y) ?? list[0]!;
  const market = data.marche.find((v) => v.annee === x.annee);
  const n = (v: number) => fmtNumber(v, locale, 0)!;
  // pièces entrées, dans l'ordre d'arrivée, puis pile de sortie de chacune
  const { inCoins, outCoins, moves } = useMemo(() => build(x, t.steps, n), [x, t, locale]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [step, setStep] = useState(moves.length);                    // sans animation, le résultat est complet
  const [playing, setPlaying] = useState(false);
  useEffect(() => { setStep(moves.length); setPlaying(false); }, [x, moves.length]);
  useEffect(() => {
    if (!playing) return;
    if (step >= moves.length) { setPlaying(false); return; }
    const id = window.setTimeout(() => setStep((s) => s + 1), step === 0 ? 300 : 1900);
    return () => window.clearTimeout(id);
  }, [playing, step, moves.length]);
  const seen = moves.slice(0, step);
  const nIn = seen.reduce((s, m) => s + (m.in ?? 0), 0), piles = seen.filter((m) => m.out !== undefined).length;
  const last = seen.at(-1);
  const total = inCoins.reduce((s, v) => s + v, 0);
  const title = who === "m" ? t.market : names[Number(who)]!;
  // la caisse en haut, la plus haute pile en bas : juste la place qu'il faut
  const H = TOP + Math.ceil(total / COLS) * GAP + Math.ceil(Math.max(...outCoins) / PER) * GAP + 30;
  const place = (i: number) => {
    let k = 0, before = 0;
    while (k < 4 && i >= before + outCoins[k]!) { before += outCoins[k]!; k++; }
    if (i < nIn && k < piles) {
      const j = i - before;
      return { x: (W / 5) * (k + 0.5) + ((j % PER) - (PER - 1) / 2) * GAP, y: H - 20 - Math.floor(j / PER) * GAP, k };
    }
    const col = i % COLS, row = Math.floor(i / COLS);     // la caisse, en haut
    return { x: W / 2 + (col - (COLS - 1) / 2) * GAP, y: TOP + row * GAP, k: -1 };
  };
  const cell = (v: number) => ({ text: n(v), raw: Math.round(v * 10) / 10 });
  const none = { text: d.na, raw: null };
  const line = (name: string, f: (v: Dinar) => number, hidden = false) => [{ text: name, raw: name }, hidden ? none : cell(f(x)), ...(who !== "m" && market ? [cell(f(market))] : [])];
  return (
    <div className="space-y-6" data-testid="dinar" data-step={step} data-steps={moves.length}>
      <div className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-panel md:grid-cols-[minmax(0,20rem)_auto] md:items-end">
        <Select id="dinar-c" label={t.company} value={who} onChange={(e) => setWho(e.target.value)} data-testid="dinar-c"><option value="m">{t.market}</option>{data.societes.map((s) => <option key={s.id} value={s.id}>{names[s.id]}</option>)}</Select>
        <Segmented label={t.year} value={String(x.annee)} onChange={setY} options={list.map((v) => ({ value: String(v.annee), label: String(v.annee) }))} />
      </div>
      <Card>
        <CardHeader>
          <div><CardTitle>{title}, {x.annee}</CardTitle><CardDescription>{t.coin}</CardDescription></div>
          <div className="flex flex-wrap gap-2">
            <button type="button" data-testid="dinar-play" onClick={() => { setStep(0); setPlaying(true); }} className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink cursor-pointer">{playing ? <RotateCcw size={15} aria-hidden /> : <Play size={15} aria-hidden />}{playing ? t.replay : t.play}</button>
            <button type="button" data-testid="dinar-next" onClick={() => { setPlaying(false); setStep((s) => (s >= moves.length ? 1 : s + 1)); }} className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3 text-sm hover:border-accent cursor-pointer"><SkipForward size={15} aria-hidden className="rtl:-scale-x-100" />{t.next}</button>
          </div>
        </CardHeader>
        <p className="min-h-14 text-lg font-medium" aria-live="polite" data-testid="dinar-text">{last?.text}</p>
        <p className="text-xs text-ink-2">{fill(t.step, { i: Math.max(1, step), n: moves.length })}</p>
        <div dir="ltr">
          <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t.svg} className="mt-2 w-full">
            {Array.from({ length: 5 }, (_, k) => <line key={k} x1={(W / 5) * k + 14} x2={(W / 5) * (k + 1) - 14} y1={H - 4} y2={H - 4} stroke="var(--line)" strokeWidth={2} />)}
            {Array.from({ length: total }, (_, i) => {
              const p = place(i);
              return <circle key={i} r={R} fill={p.k < 0 ? "var(--ink-2)" : COLORS[p.k]} opacity={i < nIn ? 1 : 0} style={{ transform: `translate(${p.x}px, ${p.y}px)`, transition: `transform .9s cubic-bezier(.3,.8,.3,1) ${(i % 40) * 12}ms, opacity .4s, fill .4s` }} />;
            })}
          </svg>
          <ul className="grid grid-cols-5 text-center text-[11px] leading-tight sm:text-sm" data-testid="dinar-piles">
            {OUT.map((k, i) => <li key={k} dir={locale === "ar" ? "rtl" : undefined} className="min-w-0 px-0.5"><span aria-hidden className="mx-auto mb-1 block size-2.5 rounded-full" style={{ background: COLORS[i] }} /><span className="block font-display text-base font-semibold tabular sm:text-2xl">{i >= piles ? "…" : k === "tax" && x.taxHidden ? "–" : n(x.out[k])}</span><span className="break-words text-ink-2 hyphens-auto">{t.out[k]}</span></li>)}
          </ul>
        </div>
        <ReadAloud locale={locale} lang={locale} className="mt-4" getParts={() => moves.map((m) => m.text)} />
        {x.out.claims > 950 && <p className="mt-3 text-xs text-ink-2">{t.life}</p>}
      </Card>
      <Card data-testid="dinar-table">
        <CardHeader><CardTitle>{t.table}</CardTitle></CardHeader>
        <DataTable caption={t.table} exportLabel={d.exportLabel} filename="voyage-d-un-dinar" totalLast
          columns={[{ label: `${t.item} (${t.mill})` }, { label: `${title} ${x.annee}`, numeric: true }, ...(who !== "m" && market ? [{ label: fill(t.marketCol, { y: x.annee }), numeric: true }] : [])]}
          rows={[line(`${t.entries}${colon(locale)} ${t.in.premium}`, () => 1000), line(`${t.entries}${colon(locale)} ${t.in.invest}`, (v) => v.in.invest), line(`${t.entries}${colon(locale)} ${t.in.other}`, (v) => v.in.other), line(`${t.entries}${colon(locale)} ${t.in.loss}`, (v) => v.in.loss),
            ...OUT.map((k) => line(`${t.exits}${colon(locale)} ${t.out[k]}`, (v) => v.out[k], k === "tax" && x.taxHidden)), line(t.total, totalIn)]} />
        {x.taxHidden && <p className="mt-2 text-xs text-ink-2">{t.taxHidden}</p>}
        <p className="mt-2 text-xs text-ink-2">{who === "m" ? fill(t.marketNote, { n: x.n }) : x.url && <a href={pageUrl(x.url, x.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{d.source}{colon(locale)} CMF, {title} {x.annee}{x.page ? ` (p. ${x.page})` : ""}</a>}</p>
      </Card>
      <p className="max-w-3xl text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge> {t.method}</p>
    </div>
  );
}

function build(x: Dinar, s: Record<string, string>, n: (v: number) => string) {
  const inCoins = coins([1000, x.in.invest, x.in.other, x.in.loss]);
  const all = inCoins.reduce((a, b) => a + b, 0);
  const outCoins = coins(OUT.map((k) => x.out[k]));
  outCoins[0]! += all - outCoins.reduce((a, b) => a + b, 0);         // arrondi : au plus une pièce, sur la plus grande pile
  const moves: Move[] = [{ key: "start", text: s.start!, in: inCoins[0] }];
  (["invest", "other", "loss"] as const).forEach((k, i) => { if (Math.round(x.in[k]) > 0) moves.push({ key: k, text: fill(s[k]!, { v: n(x.in[k]) }), in: inCoins[i + 1] }); else moves[0]!.in! += inCoins[i + 1]!; });
  OUT.forEach((k, i) => {
    if (k === "tax" && x.taxHidden) { moves.push({ key: "out-tax", text: s.noTax!, out: i }); return; }
    const text = k === "profit" && Math.round(x.out.profit) <= 0 ? s.noProfit! : fill(s[k === "other" ? "otherOut" : k]!, { v: n(x.out[k]) });
    moves.push({ key: `out-${k}`, text, out: i });
  });
  return { inCoins, outCoins, moves };
}
