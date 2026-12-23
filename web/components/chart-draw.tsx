"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { X } from "lucide-react";
import { Button } from "./ui/button";
import { Select } from "./ui/select";
import { guessGap, guessRange, type GuessSeries } from "@/lib/chart-guess";
import { fmtNumber, pctSign, withUnit, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getToolsDict } from "@/lib/i18n-tools";

const L = 60, R = 24, T = 20, B = 36;

/** Le visiteur place la fin de la courbe, puis la compare aux valeurs publiées. */
export default function ChartDraw({ locale, title, series, unit, digits, onClose }: {
  locale: SiteLocale; title: string; series: GuessSeries[]; unit?: string; digits: number; onClose: () => void;
}) {
  const t = getToolsDict(locale);
  // ouvert par un clic, donc côté navigateur : dessin à la largeur du téléphone pour que les textes restent lisibles
  const [[W, H]] = useState(() => (window.innerWidth < 640 ? [Math.max(280, window.innerWidth - 56), 270] : [640, 340]) as [number, number]);
  const dlg = useRef<HTMLDialogElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [pick, setPick] = useState(0);
  const s = series[pick]!;
  const k = s.values.length - s.hidden;
  const [guess, setGuess] = useState<number[]>(() => Array(s.hidden).fill(s.values[k - 1]!));
  const [open, setOpen] = useState(false);
  const drag = useRef<number | null>(null);
  useEffect(() => { const d = dlg.current; if (d && !d.open) d.showModal(); }, []);
  const reset = (i = pick) => { const n = series[i]!; setPick(i); setGuess(Array(n.hidden).fill(n.values[n.values.length - n.hidden - 1]!)); setOpen(false); };

  const shownRange = guessRange(s.values.slice(0, k));
  const [lo, hi] = open ? [Math.min(shownRange[0], ...s.values), Math.max(shownRange[1], ...s.values)] : shownRange;
  const x = (i: number) => L + (i * (W - L - R)) / (s.values.length - 1);
  const y = (v: number) => T + ((hi - v) * (H - T - B)) / (hi - lo);
  const line = (pts: [number, number][]) => pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)} ${b.toFixed(1)}`).join("");
  const put = (i: number, v: number) => setGuess((g) => g.map((o, j) => (j === i ? Math.max(lo, Math.min(hi, v)) : o)));
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (drag.current === null || open) return;
    const r = svg.current!.getBoundingClientRect();
    put(drag.current, hi - ((((e.clientY - r.top) * H) / r.height - T) * (hi - lo)) / (H - T - B));
  };
  const grab = (e: PointerEvent<SVGSVGElement>) => {
    if (open) return;
    const r = svg.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) * W) / r.width;
    const near = guess.map((_, i) => Math.abs(x(k + i) - px));
    const i = near.indexOf(Math.min(...near));
    if (near[i]! > (W - L - R) / (s.values.length - 1)) return;
    drag.current = i;
    svg.current!.setPointerCapture(e.pointerId);
    move(e);
  };
  const keys = (i: number) => (e: KeyboardEvent) => {
    const step = (hi - lo) / 50;
    const d = { ArrowUp: step, ArrowRight: step, ArrowDown: -step, ArrowLeft: -step, PageUp: step * 5, PageDown: -step * 5 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    put(i, guess[i]! + d);
  };
  const f = (v: number) => withUnit(fmtNumber(v, locale, digits)!, unit, locale);
  const g = guessGap(guess, s.values.slice(k), unit === "%");
  const verdict = g.relative ? fill(t.drawGapPct, { v: `${fmtNumber(g.gap, locale, 1)}${pctSign(locale)}` })
    : unit === "%" ? fill(t.drawGapPts, { v: fmtNumber(g.gap, locale, 1)! }) : fill(t.drawGapAbs, { v: f(g.gap) });
  const every = Math.ceil(s.x.length / (W < 640 ? 5 : 8));
  const last: [number, number] = [x(k - 1), y(s.values[k - 1]!)];
  return (
    <dialog ref={dlg} onClose={onClose} aria-labelledby="draw-title" data-testid="draw-dialog"
      className="m-auto w-[min(46rem,calc(100vw-1.5rem))] rounded-2xl border border-line bg-surface p-4 text-ink shadow-panel backdrop:bg-black/50 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <h2 id="draw-title" className="font-display text-lg font-semibold">{t.drawTitle}</h2>
        <Button variant="ghost" size="sm" onClick={() => dlg.current?.close()} aria-label={t.close}><X size={18} aria-hidden /></Button>
      </div>
      <p className="text-sm font-medium">{title}</p>
      <p className="mt-1 text-sm text-ink-2">{t.drawIntro}</p>
      {series.length > 1 && (
        <Select id="draw-series" label={t.drawSeries} value={String(pick)} onChange={(e) => reset(Number(e.target.value))} className="mt-1 mb-1">
          {series.map((o, i) => <option key={o.name} value={i}>{o.name}</option>)}
        </Select>
      )}
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} direction="ltr" className="mt-3 w-full touch-none select-none" role="group" aria-label={`${title}, ${s.name}`}
        onPointerDown={grab} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        {[0, 0.25, 0.5, 0.75, 1].map((q) => {
          const v = lo + (hi - lo) * q;
          return <g key={q}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--grid)" /><text x={L - 8} y={y(v) + 5} textAnchor="end" fontSize="13" fill="var(--ink-2)">{fmtNumber(v, locale, hi - lo < 5 ? 1 : 0)}</text></g>;
        })}
        <rect x={x(k - 1)} y={T} width={x(s.values.length - 1) - x(k - 1)} height={H - T - B} fill="var(--accent)" opacity="0.07" />
        {s.x.map((c, i) => ((s.x.length - 1 - i) % every === 0 ? <text key={c} x={x(i)} y={H - 10} textAnchor="middle" fontSize="13" fill="var(--ink-2)">{c}</text> : null))}
        <path d={line(s.values.slice(0, k).map((v, i) => [x(i), y(v)]))} fill="none" stroke="var(--ink)" strokeWidth="3" />
        {open && <path data-testid="draw-real" d={line(s.values.slice(k - 1).map((v, i) => [x(k - 1 + i), y(v)]))} fill="none" stroke="var(--ink)" strokeWidth="3" />}
        <path d={line([last, ...guess.map((v, i): [number, number] => [x(k + i), y(v)])])} fill="none" stroke="var(--accent)" strokeWidth="3" strokeDasharray="7 6" />
        {guess.map((v, i) => (
          <circle key={s.x[k + i]} cx={x(k + i)} cy={y(v)} r="12" fill="var(--surface)" stroke="var(--accent)" strokeWidth="4" tabIndex={open ? -1 : 0} role="slider"
            aria-label={fill(t.drawPoint, { x: s.x[k + i]! })} aria-valuemin={lo} aria-valuemax={hi} aria-valuenow={v} aria-valuetext={f(v)} aria-orientation="vertical" aria-disabled={open}
            onKeyDown={open ? undefined : keys(i)} className={open ? "" : "cursor-ns-resize"} data-testid="draw-point" />
        ))}
      </svg>
      <p role="status" className="min-h-6 text-sm font-semibold" data-testid="draw-verdict">{open ? verdict : ""}</p>
      {open && (
        <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label={t.published}>
          <table className="w-full text-sm tabular">
            <thead><tr className="border-b border-line text-ink-2"><td /><th scope="col" className="py-1 text-end font-medium">{t.yours}</th><th scope="col" className="py-1 text-end font-medium">{t.published}</th></tr></thead>
            <tbody>{guess.map((v, i) => <tr key={s.x[k + i]}><th scope="row" className="py-1 text-start font-medium">{s.x[k + i]}</th><td className="text-end">{f(v)}</td><td className="text-end">{f(s.values[k + i]!)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {!open ? <Button className="h-11 px-5" onClick={() => setOpen(true)} data-testid="draw-reveal">{t.drawReveal}</Button>
          : <Button className="h-11 px-5" onClick={() => reset()}>{t.drawAgain}</Button>}
        <span className="text-xs text-ink-2">{t.drawDisclaimer}</span>
      </div>
    </dialog>
  );
}
