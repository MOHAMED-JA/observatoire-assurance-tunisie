"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** Pastille colorée qui glisse sous le choix actif d'un groupe de boutons (onglets, contrôle segmenté).
 *  Le rail porte `ref={track}` et la classe `relative` ; le bouton choisi porte `data-active="true"`.
 *  Tant que la pastille n'est pas mesurée (premier rendu, page statique), `ready` vaut false : le bouton choisi
 *  garde alors son propre fond, pour ne jamais paraître non sélectionné. Mouvement coupé si « réduire les animations ». */
export function useSlidingPill(active: unknown) {
  const track = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const measure = () => {
      const a = el.querySelector<HTMLElement>('[data-active="true"]');
      setBox(a ? { x: a.offsetLeft, y: a.offsetTop, w: a.offsetWidth, h: a.offsetHeight } : null);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    return () => ro.disconnect();
  }, [active]);
  const pill = box && (
    <span aria-hidden data-testid="sliding-pill"
      className="pointer-events-none absolute left-0 top-0 rounded-[9px] bg-accent shadow-[0_2px_8px_-2px_color-mix(in_srgb,var(--accent)_60%,transparent)] transition-[transform,width,height] duration-300 ease-[var(--ease-apple)] motion-reduce:transition-none"
      style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }} />
  );
  return { track, pill, ready: box !== null };
}

/** Classes d'un bouton de groupe : texte clair sur la pastille quand il est choisi, léger enfoncement au clic. */
export function segmentClass(on: boolean, ready: boolean) {
  return [
    "relative z-[1] transition-[color,background-color,transform] duration-200 active:scale-[0.96] motion-reduce:transition-none motion-reduce:active:scale-100 cursor-pointer",
    on ? `text-accent-ink font-semibold ${ready ? "" : "bg-accent"}` : "text-ink-2 hover:bg-surface/70 hover:text-ink",
  ].join(" ");
}
