"use client";

// Nuage de points en SVG : une société par point, le secteur en losange, la zone où les objectifs du cours sont
// atteints, et la droite de tendance. Survol, focus clavier et toucher affichent la valeur ; Entrée ou un clic
// ouvre la fiche de la société. Les étiquettes qui se chevaucheraient sont masquées (le tableau donne tout).
import { useEffect, useMemo, useRef, useState } from "react";
import type { Regression } from "@/lib/analysis-tools";
import { colon, type SiteLocale } from "@/lib/format";

export interface ScatterPoint { id: number; short: string; name: string; x: number; y: number }

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = max - min || Math.abs(max) || 1;
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = ([1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)) ?? 10 * mag;
  const out: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) out.push(Math.round(v / step) * step);
  return out;
}

export function ScatterPlot({ points, sector, sectorLabel, xLabel, yLabel, fmtX, fmtY, targetX, targetY, targetLabel,
  reg, onSelect, ariaLabel, openLabel, pointsLabel, trendLabel, locale }: {
  points: ScatterPoint[]; sector?: { x: number; y: number } | null; sectorLabel: string;
  xLabel: string; yLabel: string; fmtX: (v: number) => string; fmtY: (v: number) => string;
  /** objectifs « au-dessus de » sur chaque axe (zone ombrée et lignes en tirets) */
  targetX?: number; targetY?: number; targetLabel: string;
  reg: Regression | null; onSelect: (id: number) => void; ariaLabel: string; openLabel: (name: string) => string;
  pointsLabel: string; trendLabel: string; locale: SiteLocale;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [active, setActive] = useState<number | "s" | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(280, el.clientWidth)));
    ro.observe(el);
    setW(Math.max(280, el.clientWidth));
    return () => ro.disconnect();
  }, []);

  const narrow = w < 520;
  const h = narrow ? 340 : 420;
  const m = { l: 60, r: 14, t: 14, b: 46 };
  const pw = w - m.l - m.r, ph = h - m.t - m.b;

  const { xs, ys, sx, sy } = useMemo(() => {
    const allX = [...points.map((p) => p.x), ...(sector ? [sector.x] : []), ...(targetX !== undefined ? [targetX] : [])];
    const allY = [...points.map((p) => p.y), ...(sector ? [sector.y] : []), ...(targetY !== undefined ? [targetY] : [])];
    const pad = (lo: number, hi: number) => { const d = (hi - lo) * 0.08 || Math.abs(hi) * 0.1 || 0.1; return [lo - d, hi + d] as const; };
    const [x0, x1] = pad(Math.min(...allX), Math.max(...allX));
    const [y0, y1] = pad(Math.min(...allY), Math.max(...allY));
    const xs = niceTicks(x0, x1, narrow ? 4 : 6), ys = niceTicks(y0, y1, 5);
    const xd = [Math.min(x0, xs[0]!), Math.max(x1, xs.at(-1)!)], yd = [Math.min(y0, ys[0]!), Math.max(y1, ys.at(-1)!)];
    return {
      xs, ys,
      sx: (v: number) => m.l + ((v - xd[0]!) / (xd[1]! - xd[0]!)) * pw,
      sy: (v: number) => m.t + ph - ((v - yd[0]!) / (yd[1]! - yd[0]!)) * ph,
    };
  }, [points, sector, targetX, targetY, narrow, pw, ph, m.l, m.t]);

  // étiquettes : à droite, sinon à gauche, au-dessus, en dessous ; masquée si aucune place n'est libre
  const labels = useMemo(() => {
    const placed: { x: number; y: number; w: number; h: number }[] = points.map((p) => ({ x: sx(p.x) - 7, y: sy(p.y) - 7, w: 14, h: 14 }));
    if (sector) placed.push({ x: sx(sector.x) - 8, y: sy(sector.y) - 8, w: 16, h: 16 });
    const hit = (a: { x: number; y: number; w: number; h: number }) =>
      a.x < m.l || a.x + a.w > w - m.r || a.y < m.t - 4 || a.y + a.h > m.t + ph ||
      placed.some((b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y);
    const out = new Map<number, { x: number; y: number; anchor: "start" | "end" | "middle" }>();
    for (const p of [...points].sort((a, b) => a.short.length - b.short.length)) {
      const px = sx(p.x), py = sy(p.y), lw = p.short.length * 6.4 + 2, lh = 13;
      const tries = [
        { r: { x: px + 9, y: py - lh / 2, w: lw, h: lh }, x: px + 9, y: py + 4, anchor: "start" as const },
        { r: { x: px - 9 - lw, y: py - lh / 2, w: lw, h: lh }, x: px - 9, y: py + 4, anchor: "end" as const },
        { r: { x: px - lw / 2, y: py - 9 - lh, w: lw, h: lh }, x: px, y: py - 11, anchor: "middle" as const },
        { r: { x: px - lw / 2, y: py + 9, w: lw, h: lh }, x: px, y: py + 20, anchor: "middle" as const },
      ];
      const ok = tries.find((tr) => !hit(tr.r));
      if (ok) { placed.push(ok.r); out.set(p.id, { x: ok.x, y: ok.y, anchor: ok.anchor }); }
    }
    return out;
  }, [points, sector, sx, sy, w, m.l, m.r, m.t, ph]);

  const tip = active === "s" && sector ? { name: sectorLabel, x: sector.x, y: sector.y }
    : typeof active === "number" ? points.find((p) => p.id === active) : undefined;
  const zone = targetX !== undefined && targetY !== undefined;
  const clip = `clip-${ariaLabel.length}-${points.length}`;

  return (
    <div ref={box} dir="ltr" className="relative w-full select-none">
      <svg width={w} height={h} role="group" aria-label={ariaLabel} className="block overflow-visible">
        <defs><clipPath id={clip}><rect x={m.l} y={m.t} width={pw} height={ph} /></clipPath></defs>
        {zone && (
          <rect x={sx(targetX)} y={m.t} width={Math.max(0, m.l + pw - sx(targetX))} height={Math.max(0, sy(targetY) - m.t)}
            className="fill-good/10" clipPath={`url(#${clip})`} />
        )}
        {ys.map((v) => (
          <g key={`y${v}`}>
            <line x1={m.l} x2={m.l + pw} y1={sy(v)} y2={sy(v)} className="stroke-grid" strokeWidth={1} />
            <text x={m.l - 6} y={sy(v) + 4} textAnchor="end" className="fill-ink-2 text-[11px] tabular">{fmtY(v)}</text>
          </g>
        ))}
        {xs.map((v) => (
          <g key={`x${v}`}>
            <line y1={m.t} y2={m.t + ph} x1={sx(v)} x2={sx(v)} className="stroke-grid" strokeWidth={1} />
            <text x={sx(v)} y={m.t + ph + 16} textAnchor="middle" className="fill-ink-2 text-[11px] tabular">{fmtX(v)}</text>
          </g>
        ))}
        <text x={m.l + pw / 2} y={h - 6} textAnchor="middle" className="fill-ink text-[12px] font-medium">{xLabel}</text>
        <text transform={`translate(11 ${m.t + ph / 2}) rotate(-90)`} textAnchor="middle" className="fill-ink text-[12px] font-medium">{yLabel}</text>
        {targetX !== undefined && <line x1={sx(targetX)} x2={sx(targetX)} y1={m.t} y2={m.t + ph} className="stroke-good-ink" strokeDasharray="4 4" strokeWidth={1.5} />}
        {targetY !== undefined && <line x1={m.l} x2={m.l + pw} y1={sy(targetY)} y2={sy(targetY)} className="stroke-good-ink" strokeDasharray="4 4" strokeWidth={1.5} />}
        {reg && (() => {
          const xa = Math.min(...points.map((p) => p.x)), xb = Math.max(...points.map((p) => p.x));
          return <line x1={sx(xa)} y1={sy(reg.pente * xa + reg.ordonnee)} x2={sx(xb)} y2={sy(reg.pente * xb + reg.ordonnee)}
            className="stroke-ink-2" strokeWidth={2} clipPath={`url(#${clip})`} data-testid="scatter-trend" />;
        })()}
        {points.map((p) => {
          const lab = labels.get(p.id);
          const on = active === p.id;
          return (
            <g key={p.id} role="button" tabIndex={0} aria-label={`${p.name}${colon(locale)} ${xLabel} ${fmtX(p.x)}, ${yLabel} ${fmtY(p.y)}. ${openLabel(p.name)}`}
              className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-accent" data-testid="scatter-point"
              onMouseEnter={() => setActive(p.id)} onMouseLeave={() => setActive(null)} onFocus={() => setActive(p.id)} onBlur={() => setActive(null)}
              onClick={() => onSelect(p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(p.id); } }}>
              <circle cx={sx(p.x)} cy={sy(p.y)} r={14} fill="transparent" />
              <circle cx={sx(p.x)} cy={sy(p.y)} r={on ? 8 : 6} fill="var(--series-1)" className="stroke-surface" strokeWidth={2} />
              {lab && <text x={lab.x} y={lab.y} textAnchor={lab.anchor} className="pointer-events-none fill-ink stroke-surface text-[11px] font-medium" strokeWidth={3} style={{ paintOrder: "stroke" }}>{p.short}</text>}
            </g>
          );
        })}
        {sector && (
          <g role="img" tabIndex={0} aria-label={`${sectorLabel}${colon(locale)} ${xLabel} ${fmtX(sector.x)}, ${yLabel} ${fmtY(sector.y)}`} className="outline-none"
            onMouseEnter={() => setActive("s")} onMouseLeave={() => setActive(null)} onFocus={() => setActive("s")} onBlur={() => setActive(null)}>
            <rect x={sx(sector.x) - 7} y={sy(sector.y) - 7} width={14} height={14} transform={`rotate(45 ${sx(sector.x)} ${sy(sector.y)})`}
              fill="var(--series-2)" className="stroke-surface" strokeWidth={2} />
          </g>
        )}
      </svg>
      {tip && (
        <div role="status" className="pointer-events-none absolute z-10 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-panel"
          style={{
            left: Math.min(Math.max(sx(tip.x) + 12, 4), w - 190),
            top: Math.max(sy(tip.y) - 58, 0),
          }}>
          <span className="block font-semibold text-ink">{tip.name}</span>
          <span className="block text-ink-2">{xLabel}{colon(locale)} <span className="tabular text-ink">{fmtX(tip.x)}</span></span>
          <span className="block text-ink-2">{yLabel}{colon(locale)} <span className="tabular text-ink">{fmtY(tip.y)}</span></span>
        </div>
      )}
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2" aria-hidden>
        <li className="flex items-center gap-1.5"><span className="size-3 rounded-full" style={{ background: "var(--series-1)" }} />{pointsLabel}</li>
        {sector && <li className="flex items-center gap-1.5"><span className="size-2.5 rotate-45" style={{ background: "var(--series-2)" }} />{sectorLabel}</li>}
        {reg && <li className="flex items-center gap-1.5"><span className="h-0.5 w-4 bg-ink-2" />{trendLabel}</li>}
        {!zone && (targetX !== undefined || targetY !== undefined) && <li className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-good-ink" />{targetLabel}</li>}
        {zone && <li className="flex items-center gap-1.5"><span className="h-3 w-4 rounded-sm bg-good/20 ring-1 ring-good-ink/50 ring-inset" />{targetLabel}</li>}
      </ul>
    </div>
  );
}
