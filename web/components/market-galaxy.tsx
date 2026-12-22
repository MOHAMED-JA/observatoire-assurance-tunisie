"use client";

import { Pause, Play, RotateCw } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { pageUrl } from "@/lib/analysis";
import { colon, pctSign, fmtNumber, type Locale } from "@/lib/format";
import { growthColor, orbitRadius, planetRadius, seedAngle, type GalaxyYear, type Planet } from "@/lib/galaxy";
import { getDict } from "@/lib/i18n";
import { getGalaxyDict } from "@/lib/i18n-galaxie";
import { fill } from "@/lib/i18n-plus";
import { useUrlState } from "@/lib/url-state";

interface Live { r: number; s: number; a: number; alpha: number; p: Planet }

/** Étoiles du fond, toujours les mêmes (générateur à graine). */
function stars(n: number) {
  let x = 20261218;
  const rnd = () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296);
  return Array.from({ length: n }, () => ({ x: rnd(), y: rnd(), z: rnd(), p: rnd() * 6.28 }));
}
const STARS = stars(240);

export function MarketGalaxy({ locale, years, missing }: { locale: Locale; years: GalaxyYear[]; missing: number[] }) {
  const t = getGalaxyDict(locale);
  const d = getDict(locale);
  const last = years.length - 1;
  const [yearParam, setYearParam] = useUrlState("annee", String(years[last]?.annee ?? ""), (r) => (years.some((y) => String(y.annee) === r) ? r : undefined));
  const idx = Math.max(0, years.findIndex((y) => String(y.annee) === yearParam));
  const year = years[idx]!;
  const [playing, setPlaying] = useState(false);
  const [spin, setSpin] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [hover, setHover] = useState<{ key: string; x: number; y: number } | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef(new Map<string, Live>());
  const hit = useRef<{ key: string; x: number; y: number; r: number }[]>([]);
  const state = useRef({ year, spin, hover: null as string | null });
  state.current = { year, spin: spin && !reduced, hover: hover?.key ?? null };
  const n = (v: number | null, dg: number) => fmtNumber(v, locale, dg) ?? d.na;

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  // lecture automatique des années
  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      const i = years.findIndex((y) => y.annee === state.current.year.annee);
      if (i >= last) { setPlaying(false); return; }
      setYearParam(String(years[i + 1]!.annee));
    }, 1400);
    return () => window.clearInterval(id);
  }, [playing, years, last, setYearParam]);

  // boucle de dessin
  useEffect(() => {
    const cv = canvas.current, box = wrap.current;
    if (!cv || !box) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    let raf = 0, prev = performance.now(), clock = 0, W = 0, H = 0;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = box.clientWidth; H = Math.round(Math.max(360, Math.min(640, W * 0.6)));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
      const { year: y, spin: sp, hover: hv } = state.current;
      if (sp) clock += dt;
      const L = live.current;
      const nb = y.planetes.length;
      const maxPart = Math.max(...y.planetes.map((p) => p.part), 1);
      const target = new Map(y.planetes.map((p) => [p.key, p]));
      for (const p of y.planetes) if (!L.has(p.key)) L.set(p.key, { r: orbitRadius(p.rang, nb), s: 0, a: seedAngle(p.key), alpha: 0, p });
      const ease = 1 - Math.pow(0.002, dt); // glissement doux vers la nouvelle année
      for (const [k, v] of L) {
        const p = target.get(k);
        if (p) { v.p = p; v.r += (orbitRadius(p.rang, nb) - v.r) * ease; v.s += (p.part / maxPart - v.s) * ease; v.alpha += (1 - v.alpha) * ease; }
        else { v.alpha += (0 - v.alpha) * ease; if (v.alpha < 0.02) L.delete(k); }
        if (sp) v.a += dt * 0.16 / Math.pow(0.35 + v.r, 1.5);
      }

      // fond : nuit profonde, nébuleuse, étoiles
      const cx = W / 2, cy = H / 2, RX = W * 0.46, RY = H * 0.4, tilt = 0.9;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.7);
      g.addColorStop(0, "#0d1d47"); g.addColorStop(0.55, "#060f2a"); g.addColorStop(1, "#020613");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const neb = ctx.createRadialGradient(W * 0.78, H * 0.25, 0, W * 0.78, H * 0.25, W * 0.4);
      neb.addColorStop(0, "rgba(231,0,19,0.10)"); neb.addColorStop(1, "rgba(231,0,19,0)");
      ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
      for (const s of STARS) {
        const tw = 0.55 + 0.45 * Math.sin(clock * (0.6 + s.z) + s.p);
        ctx.globalAlpha = (0.15 + 0.6 * s.z) * tw; ctx.fillStyle = s.z > 0.94 ? "#ffd6da" : "#cfe0ff";
        ctx.beginPath(); ctx.arc(s.x * W, s.y * H, 0.4 + s.z * 1.3, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      // orbites
      const rings = [...new Set(y.planetes.map((p) => orbitRadius(p.rang, nb)))];
      ctx.strokeStyle = "rgba(143,178,255,0.13)"; ctx.lineWidth = 1;
      for (const r of rings) { ctx.beginPath(); ctx.ellipse(cx, cy, RX * r, RY * r * tilt, 0, 0, 6.283); ctx.stroke(); }

      const pos = [...L.values()].map((v) => {
        const depth = Math.sin(v.a);
        return { v, x: cx + Math.cos(v.a) * RX * v.r, y: cy + depth * RY * v.r * tilt, depth };
      }).sort((a, b) => a.depth - b.depth);
      const maxPx = Math.max(10, Math.min(W, H) * 0.075);
      const drawPlanet = (o: (typeof pos)[number]) => {
        const k = 0.82 + 0.18 * (o.depth + 1) / 2;
        const rad = planetRadius(o.v.s * 12, maxPx) * k;
        const col = growthColor(o.v.p.croissance);
        ctx.globalAlpha = o.v.alpha * (0.75 + 0.25 * (o.depth + 1) / 2);
        ctx.shadowColor = col; ctx.shadowBlur = rad * 1.4;
        const pg = ctx.createRadialGradient(o.x - rad * 0.35, o.y - rad * 0.4, rad * 0.1, o.x, o.y, rad);
        pg.addColorStop(0, "#ffffff"); pg.addColorStop(0.25, col); pg.addColorStop(1, "#050b1f");
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(o.x, o.y, rad, 0, 6.283); ctx.fill();
        ctx.shadowBlur = 0;
        if (o.v.p.croissance === null) { ctx.strokeStyle = "rgba(220,226,240,0.7)"; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.2; ctx.stroke(); ctx.setLineDash([]); }
        if (hv === o.v.p.key) { ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(o.x, o.y, rad + 5, 0, 6.283); ctx.stroke(); }
        ctx.globalAlpha = 1;
        return rad;
      };
      const drawSun = () => {
        const sr = Math.max(26, Math.min(W, H) * 0.085);
        const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, sr * 2.6);
        sg.addColorStop(0, "rgba(255,240,214,1)"); sg.addColorStop(0.22, "rgba(255,190,120,0.95)"); sg.addColorStop(0.45, "rgba(231,0,19,0.35)"); sg.addColorStop(1, "rgba(231,0,19,0)");
        ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(cx, cy, sr * 2.6, 0, 6.283); ctx.fill();
      };
      const hits: typeof hit.current = [];
      const labels: { x: number; y: number; r: number; text: string; a: number; rang: number }[] = [];
      let sunDone = false;
      for (const o of pos) {
        if (!sunDone && o.depth > 0) { drawSun(); sunDone = true; }
        const rad = drawPlanet(o);
        hits.push({ key: o.v.p.key, x: o.x, y: o.y, r: Math.max(rad, 9) });
        if (o.v.p.rang <= 8 || hv === o.v.p.key) labels.push({ x: o.x, y: o.y, r: rad, text: o.v.p.nom, a: o.v.alpha, rang: hv === o.v.p.key ? -1 : o.v.p.rang });
      }
      if (!sunDone) drawSun();
      // le total du secteur, au-dessus de tout : une planète qui passe devant ne le cache pas
      ctx.textAlign = "center"; ctx.lineJoin = "round"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(255,236,206,0.9)"; ctx.fillStyle = "#1a0b02";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.strokeText(t.sector.toUpperCase(), cx, cy - 4); ctx.fillText(t.sector.toUpperCase(), cx, cy - 4);
      ctx.font = "800 15px system-ui, sans-serif";
      const tot = `${n(y.total, 0)} ${t.mdt}`;
      ctx.strokeText(tot, cx, cy + 14); ctx.fillText(tot, cx, cy + 14);
      const tw = ctx.measureText(tot).width;
      ctx.font = "600 12px system-ui, sans-serif";
      // étiquettes sans chevauchement : la plus grande compagnie d'abord, les autres seulement s'il reste de la place
      const placed: { x0: number; x1: number; y0: number; y1: number }[] = [{ x0: cx - tw / 2 - 4, x1: cx + tw / 2 + 4, y0: cy - 18, y1: cy + 18 }];
      const maxLabels = W < 640 ? 3 : 8;
      labels.sort((a, b) => a.rang - b.rang);
      const shown = labels.filter((l) => {
        if (placed.length > maxLabels && l.rang !== -1) return false;
        const w = ctx.measureText(l.text).width, y = l.y - l.r - 7;
        const box = { x0: l.x - w / 2 - 3, x1: l.x + w / 2 + 3, y0: y - 12, y1: y + 3 };
        if (placed.some((q) => box.x0 < q.x1 && box.x1 > q.x0 && box.y0 < q.y1 && box.y1 > q.y0)) return false;
        placed.push(box); return true;
      });
      for (const l of shown) {
        ctx.globalAlpha = l.a; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.strokeStyle = "rgba(2,6,19,0.85)"; ctx.fillStyle = "#eef3fb";
        ctx.strokeText(l.text, l.x, l.y - l.r - 7); ctx.fillText(l.text, l.x, l.y - l.r - 7);
      }
      ctx.globalAlpha = 1;
      // l'année, en grand dans le coin
      ctx.textAlign = "start"; ctx.font = "700 34px system-ui, sans-serif"; ctx.fillStyle = "rgba(238,243,251,0.9)";
      ctx.fillText(String(y.annee), 18, 46);
      hit.current = hits.reverse(); // les plus proches d'abord
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    // les valeurs changeantes passent par state.current
  }, []);

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - b.left, y = e.clientY - b.top;
    const h = hit.current.find((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 4);
    setHover(h ? { key: h.key, x: h.x, y: h.y } : null);
  };
  const hp = hover ? year.planetes.find((p) => p.key === hover.key) : undefined;
  const yearsLabel = useMemo(() => missing.join(", "), [missing]);

  return (
    <Card className="overflow-hidden p-0" data-testid="galaxy">
      <div ref={wrap} className="relative">
        <canvas ref={canvas} className="block w-full touch-none" role="img" data-testid="galaxy-canvas"
          aria-label={fill(t.canvas, { y: year.annee, n: year.planetes.length, t: `${n(year.total, 1)} ${t.mdt}` })}
          onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHover(null)} />
        {hp && hover && (
          <div role="status" data-testid="galaxy-tip" className="pointer-events-none absolute z-10 min-w-48 rounded-xl border border-white/15 bg-[#071027]/95 px-3 py-2 text-xs text-white shadow-lg"
            style={{ top: 0, left: 0, transform: `translate(${Math.min(hover.x + 14, (wrap.current?.clientWidth ?? 400) - 210)}px, ${Math.max(8, hover.y - 70)}px)` }}>
            <p className="mb-1 text-sm font-semibold">{hp.nom}</p>
            <p>{t.rang}{colon(locale)} {hp.rang}</p>
            <p>{t.primes}{colon(locale)} {n(hp.primes, 1)} {t.mdt}</p>
            <p>{t.part}{colon(locale)} {n(hp.part, 2)}{pctSign(locale)}</p>
            <p>{t.croissance}{colon(locale)} {hp.croissance === null ? `${t.nc} (${t.ncNote})` : `${hp.croissance > 0 ? "+" : ""}${n(hp.croissance, 1)}${pctSign(locale)}`}</p>
          </div>
        )}
      </div>
      <div className="space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { if (!playing && idx >= last) setYearParam(String(years[0]!.annee)); setPlaying(!playing); }}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-sm font-medium text-accent-ink hover:opacity-90" data-testid="galaxy-play">
            {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}{playing ? t.pause : t.play}
          </button>
          <label className="flex min-w-56 flex-1 items-center gap-3 text-sm">
            <span className="font-medium">{t.year}</span>
            <input type="range" min={0} max={last} step={1} value={idx} className="flex-1 accent-[var(--accent)]" data-testid="galaxy-year"
              aria-valuetext={String(year.annee)} onChange={(e) => { setPlaying(false); setYearParam(String(years[Number(e.target.value)]!.annee)); }} />
            <span className="w-12 font-semibold tabular-nums">{year.annee}</span>
          </label>
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={spin && !reduced} disabled={reduced} onChange={(e) => setSpin(e.target.checked)} />
            <RotateCw size={14} aria-hidden />{t.spin}
          </label>
        </div>
        {reduced && <p className="text-xs text-ink-2">{t.reduced}</p>}
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-ink-2" aria-label={t.legend}>
          <li>{t.legendSize}</li>
          <li>{t.legendOrbit}</li>
          <li className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: growthColor(20) }} aria-hidden />{t.legendUp}</li>
          <li className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: growthColor(-20) }} aria-hidden />{t.legendDown}</li>
          <li className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full border border-dashed border-ink-2" style={{ background: growthColor(null) }} aria-hidden />{t.legendNone}</li>
        </ul>
        <p className="text-xs text-ink-2">{t.hint}</p>
        <p className="text-xs text-ink-2"><Badge variant="calc">{d.calculated ?? "calculé"}</Badge> {t.calc}</p>
        {missing.length > 0 && <p className="text-xs text-ink-2" data-testid="galaxy-missing">{fill(t.missing, { y: yearsLabel })}</p>}
        <ChartTable summary={t.table} caption={fill(t.tableCaption, { y: year.annee })} exportLabel={d.exportLabel} filename={`galaxie-${year.annee}`}
          columns={[{ label: t.rang, numeric: true }, { label: t.societe }, { label: `${t.primes} (${t.mdt})`, numeric: true }, { label: `${t.part} (%)`, numeric: true }, { label: `${t.croissance} (%)`, numeric: true }]}
          rows={year.planetes.map((p) => [{ raw: p.rang, text: String(p.rang) }, { raw: p.nom, text: p.nom }, { raw: p.primes, text: n(p.primes, 1) },
            { raw: p.part, text: n(p.part, 2) }, { raw: p.croissance, text: p.croissance === null ? t.nc : n(p.croissance, 1) }])} />
        <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(year.url, year.page)} page={year.page} />
      </div>
    </Card>
  );
}
