"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type { SiteLocale } from "@/lib/format";
import { getLot4Dict } from "@/lib/i18n-lot4";
import { buildScene, parsePolys, project, sceneBox, type View } from "@/lib/map3d";

interface Shape { code: string; d: string; x: number; y: number }

/** Hauteurs animées : elles poussent depuis le sol à l'ouverture et glissent d'une valeur à l'autre (année, société,
 *  mesure). Sans animation si l'utilisateur a demandé moins de mouvement. */
function useTweened(target: Record<string, number>, ms = 650): Record<string, number> {
  const [cur, setCur] = useState<Record<string, number>>(() => Object.fromEntries(Object.keys(target).map((k) => [k, 0])));
  const from = useRef(cur);
  from.current = cur;
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setCur(target); return; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setCur(Object.fromEntries(Object.keys(target).map((c) => [c, (a[c] ?? 0) + ((target[c] ?? 0) - (a[c] ?? 0)) * e])));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return cur;
}

export function AgentsMap3D({ locale, shapes, width, height, metric, fill, label, name, selected, onSelect, onTip, ariaLabel }: {
  locale: SiteLocale; shapes: Shape[]; width: number; height: number;
  metric: (code: string) => number; fill: (code: string) => string; label: (code: string) => string;
  name: (code: string) => string; selected: string | null; onSelect: (code: string) => void;
  onTip: (code: string | null, el?: Element) => void; ariaLabel: string;
}) {
  const t = getLot4Dict(locale).map3d;
  const [deg, setDeg] = useState(-18);
  const maxH = height * 0.22;
  const max = Math.max(1, ...shapes.map((s) => metric(s.code)));
  // clé stable des valeurs, pour ne relancer l'animation que si elles changent vraiment
  const key = shapes.map((s) => metric(s.code)).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const target = useMemo(() => Object.fromEntries(shapes.map((s) => [s.code, 2 + (metric(s.code) / max) * maxH])), [key, maxH]);
  const heights = useTweened(target);
  const view: View = { angle: (deg * Math.PI) / 180, tilt: 0.52, cx: width / 2, cy: height / 2 };
  const faces = buildScene(shapes, heights, view);
  const [bx, by, bw, bh] = sceneBox(shapes, maxH + 2, view, 14);
  // étiquettes des cinq plus hauts, posées au-dessus de leur prisme
  const tops = [...shapes].sort((a, b) => metric(b.code) - metric(a.code)).filter((s) => metric(s.code) > 0).slice(0, 5);
  const centroid = (s: Shape): [number, number] => {
    const pts = parsePolys(s.d).flat();
    return [pts.reduce((x, p) => x + p[0], 0) / pts.length, pts.reduce((y, p) => y + p[1], 0) / pts.length];
  };

  return (
    <div>
      <svg viewBox={`${bx} ${by} ${bw} ${bh}`} className="mx-auto block h-auto w-full max-w-[520px]" role="group" aria-label={ariaLabel} data-testid="agents-map-3d">
        {faces.map((f, i) => f.kind === "wall" ? (
          <polygon key={i} points={f.points} aria-hidden pointerEvents="none" strokeLinejoin="round"
            fill={`color-mix(in oklab, ${fill(f.code)}, #0b1630 ${Math.round(f.shade * 100)}%)`}
            stroke={`color-mix(in oklab, ${fill(f.code)}, #0b1630 ${Math.round(f.shade * 100)}%)`} strokeWidth={0.8} />
        ) : (
          <polygon key={i} points={f.points} data-code={f.code} role="button" tabIndex={0} aria-label={label(f.code)}
            aria-pressed={selected === f.code} fill={fill(f.code)} strokeLinejoin="round"
            stroke={selected === f.code ? "var(--ink)" : "var(--surface)"} strokeWidth={selected === f.code ? 1.6 : 0.6}
            className="cursor-pointer outline-none hover:brightness-110 focus-visible:brightness-110"
            onClick={() => onSelect(f.code)}
            onKeyDown={(e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(f.code); } }}
            onMouseEnter={(e) => onTip(f.code, e.currentTarget)} onMouseLeave={() => onTip(null)}
            onFocus={(e) => onTip(f.code, e.currentTarget)} onBlur={() => onTip(null)} />
        ))}
        {tops.map((s) => {
          const [x, y] = project(centroid(s), (heights[s.code] ?? 0) + 6, view);
          return (
            <text key={s.code} x={x} y={y} textAnchor="middle" fontSize={11} pointerEvents="none" aria-hidden data-label3d={s.code}
              className="font-semibold" style={{ fill: "var(--ink)", stroke: "var(--surface)", strokeWidth: 3, paintOrder: "stroke" }}>
              {name(s.code)}
            </text>
          );
        })}
      </svg>
      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-2">
        <label htmlFor="agents-rotate" className="font-medium">{t.rotate}</label>
        <input id="agents-rotate" type="range" min={-45} max={45} step={1} value={deg} onChange={(e) => setDeg(Number(e.target.value))}
          className="h-2 w-40 cursor-pointer accent-[var(--accent)]" data-testid="agents-rotate" />
        <span className="tabular" dir="ltr">{deg}°</span>
      </div>
      <p className="mt-2 text-xs text-ink-2">{t.hint}</p>
    </div>
  );
}
