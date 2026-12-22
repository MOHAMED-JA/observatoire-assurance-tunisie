"use client";

import { Users } from "lucide-react";
import { useEffect, useState } from "react";
import { VISITS_SINCE, VISITS_URL, parseVisits } from "@/lib/analytics";
import { fmtDate, fmtNumber, type SiteLocale, colon } from "@/lib/format";

type Labels = { title: string; since: string; note: string; na: string; loading: string };

/** Nombre de visiteurs publié par GoatCounter ; « non disponible » si le service ne répond pas. */
export function VisitCounter({ locale, l }: { locale: SiteLocale; l: Labels }) {
  const [n, setN] = useState<number | null | undefined>(undefined);
  useEffect(() => {
    const ctrl = new AbortController();
    fetch(VISITS_URL, { signal: ctrl.signal, cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: unknown) => setN(parseVisits(j)))
      .catch(() => { if (!ctrl.signal.aborted) setN(null); });
    return () => ctrl.abort();
  }, []);
  const value = n === undefined ? l.loading : n === null ? l.na : (fmtNumber(n, locale, 0) ?? l.na);
  return (
    <p data-testid="visit-counter" className="mt-8 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-center text-sm text-ink-2">
      <Users size={15} aria-hidden />
      <span>{l.title}{colon(locale)}</span>
      <span className="tabular font-semibold text-ink" aria-live="polite">{value}</span>
      <span>{l.since.replace("{date}", fmtDate(VISITS_SINCE, locale) ?? VISITS_SINCE)}</span>
      <span className="basis-full text-xs">{l.note}</span>
    </p>
  );
}
