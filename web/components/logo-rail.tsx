"use client";

import { ArrowLeft, ArrowRight, ArrowUpRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { monogram } from "@/components/company-logo";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { pctSign } from "@/lib/format";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const TILE = 200;            // largeur d'une tuile + espacement (px) : toutes les tuiles ont la même taille
const SPEED = 38;            // vitesse de croisière (px/s)

export type RailCompany = {
  id: number; nom: string; cle: string; logo: string | null; site_web: string | null; part: string | null;
};

/**
 * Bandeau des logos : défilement continu et sans fin, qui ralentit en douceur au survol, se met en pause au
 * clavier ou par le bouton, et peut être tiré à la souris ou au doigt. Le compteur « 07 / 25 » remplace les
 * points des carrousels classiques. Chaque tuile ouvre le site officiel (adresse donnée par la CGA) ou, à
 * défaut, la fiche de la société. Sans animation si le système le demande.
 */
export function LogoRail({ locale, companies }: { locale: SiteLocale; companies: RailCompany[] }) {
  const d = getDict(locale);
  const n = companies.length;
  const loop = n * TILE;
  const track = useRef<HTMLDivElement>(null);
  const offset = useRef(0);                 // position courante (px), dans [0, loop)
  const velocity = useRef(SPEED);           // vitesse actuelle, qui rejoint la cible en douceur
  const target = useRef<number | null>(null); // destination d'un pas (flèches)
  const hover = useRef(false);
  const dragged = useRef(false);            // le dernier geste était un glissement, pas un clic
  const drag = useRef<{ x: number; start: number; moved: boolean } | null>(null);
  const [playing, setPlaying] = useState(true);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  // La position n'est ramenée dans [0, loop) qu'à l'affichage : un pas ou un glissement vise une position
  // « dépliée », que l'animation peut toujours atteindre, même au passage de la dernière à la première tuile.
  const paint = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const pos = ((offset.current % loop) + loop) % loop;
    el.style.transform = `translate3d(${-pos}px,0,0)`;
    setIndex((i) => {
      const next = Math.round(pos / TILE) % n;
      return next === i ? i : next;
    });
  }, [loop, n]);

  /** Recale position (et destination) dans la première copie, sans mouvement visible. */
  const rebase = useCallback(() => {
    const shift = Math.floor(offset.current / loop) * loop;
    if (!shift) return;
    offset.current -= shift;
    if (target.current !== null) target.current -= shift;
    if (drag.current) drag.current.start -= shift;
  }, [loop]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag.current) {
        if (target.current !== null) {
          const gap = target.current - offset.current;
          offset.current += gap * Math.min(1, dt * 9);
          if (Math.abs(gap) < 0.5) { offset.current = target.current; target.current = null; }
        } else {
          const want = playing && !hover.current ? SPEED : 0;
          velocity.current += (want - velocity.current) * Math.min(1, dt * 3);
          offset.current += velocity.current * dt;
          rebase();
        }
        paint();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, paint, rebase]);

  const step = (dir: 1 | -1) => {
    const base = target.current ?? offset.current;
    const snapped = Math.round(base / TILE) * TILE;
    target.current = snapped + dir * TILE;   // position dépliée : peut sortir de [0, loop)
  };

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, start: offset.current, moved: false };
    dragged.current = false;
    target.current = null;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    const dx = e.clientX - g.x;
    if (Math.abs(dx) > 4 && !g.moved) {
      g.moved = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    if (g.moved) { offset.current = g.start - dx; paint(); }
  };
  const onPointerUp = () => {
    const g = drag.current;
    drag.current = null;
    if (g?.moved) { dragged.current = true; target.current = Math.round(offset.current / TILE) * TILE; }
  };
  // un glissement ne doit pas ouvrir le lien sous le pointeur
  const onClickCapture = (e: React.MouseEvent) => {
    if (dragged.current) { e.preventDefault(); dragged.current = false; }
  };

  const tiles = (copy: number) => companies.map((c, i) => {
    const external = Boolean(c.site_web);
    const href = c.site_web ?? `/${locale}/compagnies/${c.id}/`;
    const inner = (
      <>
        <span className="relative grid h-[92px] place-items-center rounded-xl bg-white px-5 ring-1 ring-black/5 transition-[box-shadow,transform] duration-300 group-hover/tile:-translate-y-1 group-hover/tile:shadow-[0_14px_30px_-12px_rgba(10,26,63,0.45)] group-focus-visible/tile:-translate-y-1">
          {c.logo ? (
            // eslint-disable-next-line @next/next/no-img-element -- export statique
            <img src={`${BASE}/${c.logo}`} alt="" loading="lazy" decoding="async" draggable={false}
              className="h-14 w-36 object-contain" />
          ) : (
            <span aria-hidden className="font-display text-2xl font-semibold tracking-tight text-[#0a1a3f]">{monogram(c.cle)}</span>
          )}
          <span aria-hidden className="rail-sweep pointer-events-none absolute inset-x-5 bottom-2 h-px origin-left scale-x-0 bg-accent transition-transform duration-500 group-hover/tile:scale-x-100 group-focus-visible/tile:scale-x-100" />
          {external && (
            <ArrowUpRight aria-hidden className="absolute end-2 top-2 size-3.5 text-[#0a1a3f]/40 opacity-0 transition-opacity group-hover/tile:opacity-100 group-focus-visible/tile:opacity-100" />
          )}
        </span>
        <span aria-hidden className="mt-2 flex items-baseline justify-between gap-2 px-1 font-mono text-[11px] text-ink-3">
          <span className="truncate">{String(i + 1).padStart(2, "0")} · {c.cle}</span>
          {c.part && <span className="tabular shrink-0 text-ink-2">{c.part}{pctSign(locale)}</span>}
        </span>
        <span className="sr-only">{c.nom}{external ? ` (${d.ui.railNewTab})` : ""}</span>
      </>
    );
    const cls = "group/tile block shrink-0 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent";
    const props = { key: `${copy}-${c.id}`, className: cls, style: { width: TILE - 16 }, tabIndex: copy ? -1 : undefined,
      "aria-hidden": copy ? true : undefined, onFocus: copy ? undefined : () => {
        // la copie de la tuile la plus proche : pas de retour en arrière sur toute la liste
        target.current = i * TILE + Math.round((offset.current - i * TILE) / loop) * loop;
      },
      draggable: false } as const;
    return external
      ? <a {...props} href={href} target="_blank" rel="noopener noreferrer">{inner}</a>
      : <Link {...props} href={href}>{inner}</Link>;
  });

  return (
    <section aria-labelledby="rail-title" data-testid="logo-rail" className="mb-10">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="rail-title" className="font-display text-xl font-semibold tracking-tight">{d.ui.railTitle}</h2>
          <p className="mt-1 text-sm text-ink-2">{d.ui.railSub}</p>
        </div>
        <div className="flex items-center gap-3" dir="ltr">
          <span className="tabular font-mono text-xs text-ink-3" aria-hidden>
            <span className="text-ink">{String(index + 1).padStart(2, "0")}</span> / {String(n).padStart(2, "0")}
          </span>
          <span className="relative hidden h-1 w-24 overflow-hidden rounded-full bg-line sm:block" aria-hidden>
            <span className="absolute inset-y-0 rounded-full bg-accent transition-[left] duration-300"
              style={{ width: `${100 / n}%`, left: `${(index * 100) / n}%` }} />
          </span>
          <div className="flex gap-1">
            <button type="button" onClick={() => step(-1)} aria-label={d.ui.railPrev} data-testid="rail-prev"
              className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-2 transition hover:border-accent hover:text-accent">
              <ArrowLeft className="size-4" aria-hidden />
            </button>
            <button type="button" onClick={() => setPlaying((p) => !p)} aria-pressed={!playing} data-testid="rail-pause"
              aria-label={playing ? d.ui.railPause : d.ui.railPlay}
              className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-2 transition hover:border-accent hover:text-accent">
              {playing ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
            </button>
            <button type="button" onClick={() => step(1)} aria-label={d.ui.railNext} data-testid="rail-next"
              className="grid size-9 place-items-center rounded-full border border-line bg-surface text-ink-2 transition hover:border-accent hover:text-accent">
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        </div>
      </div>
      <div className="rail-mask relative -mx-2 overflow-hidden px-2 py-2" dir="ltr"
        onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}>
        <div ref={track} role="list" aria-label={d.ui.railTitle}
          className="flex w-max cursor-grab touch-pan-y select-none gap-4 will-change-transform active:cursor-grabbing"
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp} onClickCapture={onClickCapture}>
          {tiles(0).map((t) => <div role="listitem" key={t.key} className="contents">{t}</div>)}
          {tiles(1)}
        </div>
      </div>
    </section>
  );
}
