"use client";

import Link from "next/link";
import { Minus, Plus, RotateCcw, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "./ui/card";
import { colon, type Locale } from "@/lib/format";
import { getGrapheDict } from "@/lib/i18n-graphe";
import { fill } from "@/lib/i18n-plus";
import { KG_KINDS, neighbours, type KgEdge, type KgKind, type KgNode } from "@/lib/knowledge-graph";
import { fold } from "@/lib/nav";
import { useUrlState } from "@/lib/url-state";
import { textLang, trLabel } from "@/lib/data-labels";

const W = 1000, H = 720, MX = 120, MY = 50;
/** Une teinte par sorte de nœud, lisible sur fond clair et sombre ; la forme et la légende la doublent. */
const COLORS: Record<KgKind, string> = {
  cga: "#d0343a", company: "#2f6fde", group: "#8a4fd6", type: "#0f8f7a", docs: "#d07a12", theme: "#c43d7a", text: "#7a8494",
};
const HUBS = new Set<KgKind>(["cga", "group", "type", "docs", "theme"]);

function Shape({ n, r, fill: f }: { n: KgNode; r: number; fill: string }) {
  if (n.kind === "cga") return <rect x={-r} y={-r} width={2 * r} height={2 * r} transform="rotate(45)" fill={f} />;
  if (HUBS.has(n.kind)) return <rect x={-r} y={-r} width={2 * r} height={2 * r} rx={r * 0.35} fill={f} />;
  return <circle r={r} fill={f} />;
}

export function KnowledgeGraph({ locale, nodes, edges, year }: { locale: Locale; nodes: KgNode[]; edges: KgEdge[]; year: number | null }) {
  const t = getGrapheDict(locale);
  const ids = useMemo(() => new Set(nodes.map((n) => n.id)), [nodes]);
  const [sel, setSel] = useUrlState<string | null>("n", null, (raw) => (ids.has(raw) ? raw : undefined), (v) => v ?? "");
  const [shown, setShown] = useState<Set<KgKind>>(() => new Set([...KG_KINDS, "cga"]));
  const [query, setQuery] = useState("");
  const [view, setView] = useState({ k: 1, x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null);

  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const label = (n: KgNode) => (n.kind === "text" ? n.label[locale === "ar" ? "ar" : "fr"] : trLabel(n.label, locale));
  const langOf = (n: KgNode) => (n.kind === "text" ? textLang(label(n)) : undefined);
  const visible = (n: KgNode) => shown.has(n.kind);
  const vNodes = nodes.filter(visible);
  const vEdges = edges.filter((e) => visible(byId.get(e.a)!) && visible(byId.get(e.b)!));
  const near = useMemo(() => (sel ? neighbours(sel, edges) : []), [sel, edges]);
  const nearIds = new Set(near.map((x) => x.id));
  const px = (n: KgNode) => MX + ((n.x + 1) / 2) * (W - 2 * MX);
  const py = (n: KgNode) => MY + 16 + ((n.y + 1) / 2) * (H - 2 * MY - 16);
  const radius = (n: KgNode) => (n.kind === "text" ? 4.5 : n.kind === "company" ? 5 + n.weight * 3.2 : 6 + n.weight * 3);

  // zoom à la molette autour du pointeur (écouteur non passif : la page ne défile pas pendant le zoom)
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const box = svg.getBoundingClientRect();
      const mx = ((e.clientX - box.left) / box.width) * W, my = ((e.clientY - box.top) / box.height) * H;
      setView((v) => {
        const k = Math.min(6, Math.max(0.6, v.k * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
        return { k, x: mx - ((mx - v.x) * k) / v.k, y: my - ((my - v.y) * k) / v.k };
      });
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, []);
  const zoom = (f: number) => setView((v) => {
    const k = Math.min(6, Math.max(0.6, v.k * f));
    return { k, x: W / 2 - ((W / 2 - v.x) * k) / v.k, y: H / 2 - ((H / 2 - v.y) * k) / v.k };
  });
  const scale = () => { const b = svgRef.current?.getBoundingClientRect(); return b ? W / b.width : 1; };

  const matches = useMemo(() => {
    const q = fold(query.trim());
    if (!q) return [];
    return nodes.filter((n) => fold(`${n.label.fr} ${n.label.ar}`).includes(q)).slice(0, 8);
  }, [query, nodes]);
  const choose = (id: string) => {
    setSel(id);
    const n = byId.get(id)!;
    setShown((s) => (s.has(n.kind) ? s : new Set([...s, n.kind])));
  };
  const current = sel ? byId.get(sel) : undefined;
  const counts = Object.fromEntries([...KG_KINDS, "cga"].map((k) => [k, nodes.filter((n) => n.kind === k).length])) as Record<KgKind, number>;
  const href = (n: KgNode) => (n.href === null ? null : `/${locale}/${n.href}`);
  const rel = (x: { rel: KgEdge["rel"]; out: boolean }) => (x.rel === "cite" && !x.out ? t.citedBy : t.rels[x.rel]);
  const fontK = 1 / Math.sqrt(view.k);
  const short = (n: KgNode) => (label(n).length > 40 ? `${label(n).slice(0, 38)}…` : label(n));
  // étiquettes sans chevauchement : le nœud choisi et ses voisins d'abord, puis les pôles, puis les compagnies les plus grosses
  const labelled = (() => {
    const rank = (n: KgNode) => (n.id === sel ? 0 : nearIds.has(n.id) ? 1 : n.kind === "cga" ? 2 : HUBS.has(n.kind) ? 3 : n.kind === "company" ? 4 : 9);
    const boxes: (readonly number[])[] = [];
    const hit = (b: readonly number[], o: readonly number[]) => b[0]! < o[2]! && b[2]! > o[0]! && b[1]! < o[3]! && b[3]! > o[1]!;
    const dot = (n: KgNode) => { const r = radius(n) * Math.sqrt(view.k), cx = px(n) * view.k + view.x, cy = py(n) * view.k + view.y; return [cx - r, cy - r, cx + r, cy + r] as const; };
    // les pôles (carrés) ne sont jamais couverts par une étiquette ; les petits disques peuvent l'être
    const hubs = vNodes.filter((n) => HUBS.has(n.kind) || n.kind === "cga").map((n) => ({ id: n.id, b: dot(n) }));
    const out = new Map<string, "up" | "down">();
    for (const n of [...vNodes].sort((a, b) => rank(a) - rank(b) || b.weight - a.weight)) {
      const rk = rank(n);
      if (rk === 9 || (sel !== null && rk > 2)) continue;
      const fs = (HUBS.has(n.kind) ? 13 : 11.5) * Math.sqrt(view.k);
      const w = short(n).length * fs * 0.62, h = fs * 1.4;
      const d = dot(n), cx = (d[0] + d[2]) / 2, gap = 4;
      const up = [cx - w / 2, d[1] - gap - h, cx + w / 2, d[1] - gap], down = [cx - w / 2, d[3] + gap, cx + w / 2, d[3] + gap + h];
      const free = (b: number[]) => !boxes.some((o) => hit(b, o)) && !hubs.some((o) => o.id !== n.id && hit(b, o.b));
      const pos = free(up) ? "up" : free(down) ? "down" : rk <= 1 ? "up" : null;
      if (!pos) continue;
      boxes.push(pos === "up" ? up : down); out.set(n.id, pos);
    }
    return out;
  })();

  return (
    <div className="space-y-4" data-testid="knowledge-graph">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t.filters}>
        <span className="text-sm text-ink-2">{t.filters}{colon(locale)}</span>
        {KG_KINDS.map((k) => (
          <button key={k} type="button" aria-pressed={shown.has(k)} data-testid={`kg-kind-${k}`}
            onClick={() => setShown((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; })}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${shown.has(k) ? "border-line bg-surface-2" : "border-dashed border-line text-ink-2 opacity-70"}`}>
            <span aria-hidden className={`size-2.5 ${k === "company" || k === "text" ? "rounded-full" : "rounded-[3px]"}`} style={{ background: COLORS[k] }} />
            {t.kinds[k]} <span className="tabular-nums text-ink-2">{counts[k]}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Card className="relative overflow-hidden p-0">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(55%_60%_at_50%_45%,color-mix(in_oklab,var(--accent)_12%,transparent),transparent_75%)]" />
          <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="relative block h-auto w-full cursor-grab touch-none select-none active:cursor-grabbing"
            role="img" aria-label={fill(t.chart, { n: nodes.length, e: edges.length })} data-testid="kg-svg"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }; }}
            onPointerMove={(e) => {
              const d = drag.current; if (!d) return;
              const dx = e.clientX - d.x, dy = e.clientY - d.y;
              if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
              if (d.moved) { const s = scale(); setView((v) => ({ ...v, x: d.vx + dx * s, y: d.vy + dy * s })); }
            }}
            onPointerUp={(e) => {
              const d = drag.current; drag.current = null;
              if (d && !d.moved) {
                const id = (document.elementFromPoint(e.clientX, e.clientY) as Element | null)?.closest("[data-node]")?.getAttribute("data-node");
                setSel(id ?? null);
              }
            }}
            onPointerCancel={() => { drag.current = null; }}>
            <g transform={`translate(${view.x} ${view.y}) scale(${view.k})`}>
              <g strokeLinecap="round">
                {vEdges.map((e, i) => {
                  const a = byId.get(e.a)!, b = byId.get(e.b)!;
                  const on = sel !== null && (e.a === sel || e.b === sel);
                  const dim = sel !== null && !on;
                  return <line key={i} x1={px(a)} y1={py(a)} x2={px(b)} y2={py(b)} stroke={on ? COLORS[(e.a === sel ? b : a).kind] : "currentColor"}
                    strokeWidth={(on ? 2 : e.rel === "cite" ? 1.2 : 0.8) / view.k} strokeDasharray={e.rel === "controle" ? `${3 / view.k} ${4 / view.k}` : undefined}
                    className={on ? "" : dim ? "text-ink-2/10" : e.rel === "controle" ? "text-ink-2/20" : "text-ink-2/35"} />;
                })}
              </g>
              {vNodes.map((n) => {
                const on = n.id === sel, close = nearIds.has(n.id);
                const dim = sel !== null && !on && !close;
                const r = radius(n) / Math.sqrt(view.k) * (on ? 1.25 : 1);
                return (
                  <g key={n.id} data-node={n.id} transform={`translate(${px(n)} ${py(n)})`} className="cursor-pointer transition-opacity duration-300"
                    opacity={dim ? 0.18 : 1}>
                    {on && <circle r={r + 7 / view.k} fill={COLORS[n.kind]} opacity="0.25" className="motion-safe:animate-pulse" />}
                    <g stroke="var(--surface)" strokeWidth={2 / view.k}><Shape n={n} r={r} fill={COLORS[n.kind]} /></g>
                    <title lang={langOf(n)}>{label(n)}</title>
                  </g>
                );
              })}
              <g className="pointer-events-none">
                {vNodes.filter((n) => labelled.has(n.id)).map((n) => {
                  const r = radius(n) / Math.sqrt(view.k) * (n.id === sel ? 1.25 : 1);
                  const down = labelled.get(n.id) === "down";
                  return (
                    <text key={n.id} x={px(n)} y={down ? py(n) + r + 4 / view.k : py(n) - r - 4 / view.k} dominantBaseline={down ? "hanging" : "auto"} textAnchor="middle" fontSize={(HUBS.has(n.kind) ? 13 : 11.5) * fontK}
                      fontWeight={HUBS.has(n.kind) || n.id === sel ? 600 : 500} className="fill-ink" paintOrder="stroke" stroke="var(--surface)"
                      strokeWidth={3 * fontK} strokeLinejoin="round" lang={langOf(n)}>{short(n)}</text>
                  );
                })}
              </g>
            </g>
          </svg>
          <div className="absolute bottom-3 end-3 flex flex-col gap-1.5">
            {[[t.zoomIn, Plus, () => zoom(1.3), "kg-zoom-in"], [t.zoomOut, Minus, () => zoom(1 / 1.3), "kg-zoom-out"], [t.reset, RotateCcw, () => setView({ k: 1, x: 0, y: 0 }), "kg-reset"]].map(([l, Icon, f, id]) => {
              const I = Icon as typeof Plus;
              return <button key={id as string} type="button" onClick={f as () => void} aria-label={l as string} title={l as string} data-testid={id as string}
                className="grid size-11 place-items-center rounded-full border border-line bg-surface/90 shadow-sm backdrop-blur hover:bg-surface-2"><I size={18} aria-hidden /></button>;
            })}
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="p-4">
            <label className="block text-sm font-medium" htmlFor="kg-search">{t.search}</label>
            <input id="kg-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPh} data-testid="kg-search"
              className="mt-2 w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm" autoComplete="off" />
            {query.trim() !== "" && (matches.length ? (
              <ul className="mt-2 space-y-1">
                {matches.map((n) => (
                  <li key={n.id}><button type="button" onClick={() => { choose(n.id); setQuery(""); }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-surface-2">
                    <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: COLORS[n.kind] }} />
                    <span className="truncate" lang={langOf(n)}>{label(n)}</span><span className="ms-auto shrink-0 text-xs text-ink-2">{t.kinds[n.kind]}</span>
                  </button></li>
                ))}
              </ul>
            ) : <p className="mt-2 text-sm text-ink-2">{t.noMatch}</p>)}
          </Card>

          <Card className="p-4" data-testid="kg-panel" aria-live="polite">
            {!current ? <p className="text-sm text-ink-2">{t.pick}</p> : (
              <div className="space-y-3 motion-safe:animate-[tile-in_.4s_ease-out]">
                <div className="flex items-start gap-2">
                  <span aria-hidden className="mt-1.5 size-3 shrink-0 rounded-full" style={{ background: COLORS[current.kind] }} />
                  <div className="min-w-0">
                    <p className="text-xs text-ink-2">{t.kinds[current.kind]}</p>
                    <h2 className="font-semibold leading-snug" data-testid="kg-selected" lang={langOf(current)}>{label(current)}</h2>
                  </div>
                  <button type="button" onClick={() => setSel(null)} aria-label={t.close} className="ms-auto grid size-8 shrink-0 place-items-center rounded-full hover:bg-surface-2"><X size={16} aria-hidden /></button>
                </div>
                {href(current) && <Link href={href(current)!} className="inline-block text-sm font-medium text-accent hover:underline" data-testid="kg-open">{t.open}</Link>}
                <p className="text-xs font-medium text-ink-2">{fill(t.links, { n: near.length })}</p>
                <ul className="max-h-80 space-y-1 overflow-y-auto pe-1">
                  {near.map((x) => {
                    const n = byId.get(x.id)!;
                    return (
                      <li key={`${x.id}-${x.rel}-${x.out}`}>
                        <button type="button" onClick={() => choose(x.id)} className="flex w-full items-baseline gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-surface-2">
                          <span aria-hidden className="size-2 shrink-0 translate-y-[-1px] rounded-full" style={{ background: COLORS[n.kind] }} />
                          <span className="min-w-0 flex-1">
                            <span className="block" lang={langOf(n)}>{label(n)}</span>
                            <span className="block text-xs text-ink-2">{rel(x)}{x.n ? ` · ${fill(t.docsN, { n: x.n })}` : ""}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </Card>
        </div>
      </div>

      <p className="text-xs text-ink-2">{fill(t.legend, { y: year ?? "—" })}</p>
      <p className="text-xs text-ink-2">{t.note}</p>

      <details className="rounded-xl border border-line p-4" data-testid="kg-list">
        <summary className="cursor-pointer text-sm font-medium">{t.list}</summary>
        <div className="mt-3 space-y-4">
          {(["cga", ...KG_KINDS] as KgKind[]).map((k) => (
            <section key={k}>
              <h3 className="mb-1 text-sm font-semibold">{t.kinds[k]}</h3>
              <ul className="space-y-1 text-sm">
                {nodes.filter((n) => n.kind === k).map((n) => (
                  <li key={n.id}>
                    {href(n) ? <Link href={href(n)!} className="text-accent underline underline-offset-2" lang={langOf(n)}>{label(n)}</Link> : <span>{label(n)}</span>}
                    <span className="text-ink-2">{colon(locale)} {neighbours(n.id, edges).map((x, i) => <span key={`${x.id}-${x.rel}-${x.out}`}>{i ? (locale === "fr" ? " ; " : locale === "ar" ? "؛ " : "; ") : ""}{rel(x)} <span lang={langOf(byId.get(x.id)!)}>{label(byId.get(x.id)!)}</span>{x.n ? ` (${x.n})` : ""}</span>)}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </details>
    </div>
  );
}
