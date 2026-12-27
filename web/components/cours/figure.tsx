"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { typo } from "@/lib/cours/typo";
import { FIGURES } from "./figures";

/** Largeur réelle d'un élément, en pixels entiers (`depart` au premier rendu, avant la mesure). */
export function useLargeur(depart = 640): [RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(depart);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const mesure = () => { if (el.clientWidth) setW(Math.round(el.clientWidth)); };
    mesure();
    const ro = new ResizeObserver(mesure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}
export const corpsEcran = (w: number): number => (w < 420 ? 12 : w < 560 ? 13 : 14);

export function Legende({ id, data }: { id: string; data?: unknown }) {
  const f = FIGURES[id]?.legende, l = typeof f === "function" ? f(data) : f;
  if (!l?.length) return null;
  return <ul className="c-legende">{l.map((x) => <li key={x.t}><i className={x.cle} aria-hidden="true" />{typo(x.t)}</li>)}</ul>;
}

/** Figure à l'écran : redessinée à la largeur disponible, avec lecture au survol ou au doigt quand la figure la prévoit. */
export function FigureEcran({ id, data }: { id: string; data?: unknown }) {
  const [ref, w] = useLargeur();
  const [actif, setActif] = useState<number | null>(null);
  const v = FIGURES[id]!.valeurs?.(data);
  return (
    <>
      <div ref={ref} className="c-dessin">{FIGURES[id]!.dessin({ w, corps: corpsEcran(w), data, actif, onActif: setActif })}</div>
      {v && (
        <details className="c-valeurs">
          <summary>Voir les valeurs</summary>
          <div tabIndex={0} role="region" aria-label="Valeurs de la figure">
            <table>
              <thead><tr>{v.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
              <tbody>{v.rows.map((r) => <tr key={r[0]}>{r.map((x, i) => (i ? <td key={i}>{x}</td> : <th key={i} scope="row">{x}</th>))}</tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </>
  );
}
