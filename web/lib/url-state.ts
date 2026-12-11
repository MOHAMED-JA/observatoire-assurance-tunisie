"use client";

import { useEffect, useRef, useState } from "react";

/** Paramètre de l'adresse (?cle=valeur) lu et réécrit pour qu'un lien partagé rouvre la même vue.
 * Le premier rendu garde la valeur par défaut (HTML statique identique), l'adresse est lue ensuite. */
export function useUrlState<T>(key: string, initial: T, parse: (raw: string) => T | undefined,
  format: (v: T) => string = String): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(initial);
  const initialRaw = useRef(format(initial));
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get(key);
    if (raw === null) return;
    const v = parse(raw);
    if (v !== undefined) setValue(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const write = (v: T) => {
    const p = new URLSearchParams(window.location.search);
    const raw = format(v);
    if (raw === initialRaw.current || raw === "") p.delete(key); else p.set(key, raw);
    const q = p.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${q ? `?${q}` : ""}${window.location.hash}`);
  };
  // accepte aussi une mise à jour fonction de la valeur précédente (lecture animée exercice après exercice)
  const set = (u: T | ((prev: T) => T)) => {
    setValue((prev) => {
      const v = typeof u === "function" ? (u as (p: T) => T)(prev) : u;
      write(v);
      return v;
    });
  };
  return [value, set];
}

export const oneOf = <T extends string>(allowed: readonly T[]) => (raw: string): T | undefined =>
  (allowed as readonly string[]).includes(raw) ? (raw as T) : undefined;

export const intIn = (allowed: readonly number[]) => (raw: string): number | undefined => {
  const n = Number(raw);
  return Number.isInteger(n) && allowed.includes(n) ? n : undefined;
};
