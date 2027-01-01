"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Flame, X } from "lucide-react";
import { MON_JOUR, questionDe, repondreJour, serieActuelle, type QuestionJour } from "@/lib/cours/jour";
import { jourDe } from "@/lib/cours/revision";
import type { Locale } from "@/lib/format";
import { getJourDict } from "@/lib/i18n-jour";
import { PATHS } from "@/lib/nav";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Une question par jour, la même pour tous. Réponse, série et semaine restent sur l'appareil. */
export function QuestionDuJour({ locale }: { locale: Locale }) {
  const t = getJourDict(locale);
  const suivi = useSyncExternalStore(MON_JOUR.suivre, MON_JOUR.lire, MON_JOUR.vide);
  const [qs, setQs] = useState<QuestionJour[] | null>(null), [jour, setJour] = useState(0), suite = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let vivant = true;
    const dater = () => setJour(jourDe(new Date()));
    dater();
    fetch(`${BASE}/cours-jour.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((x: QuestionJour[]) => { if (vivant) setQs(x); }).catch(() => { /* hors connexion : la carte ne s'affiche pas */ });
    // la page restée ouverte la nuit passe à la question suivante
    document.addEventListener("visibilitychange", dater);
    return () => { vivant = false; document.removeEventListener("visibilitychange", dater); };
  }, []);
  if (!qs?.length || !jour) return null;
  const e = questionDe(qs, jour), fait = suivi.jours[jour], serie = serieActuelle(suivi, jour);
  const jourNom = (j: number) => new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale, { weekday: "short", timeZone: "UTC" }).format(new Date(j * 86_400_000));
  const repondre = (i: number) => { MON_JOUR.poser(repondreJour(MON_JOUR.lire(), jour, i, i === e.bonne)); requestAnimationFrame(() => suite.current?.focus({ preventScroll: true })); };
  return (
    <section aria-labelledby="jour-titre" data-testid="question-jour" className="mt-5 rounded-xl border border-line bg-surface p-4 sm:p-5 no-print">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <h3 id="jour-titre" className="font-display text-xl font-semibold leading-snug">{t.titre}</h3>
        <p className="flex items-center gap-2 text-base" data-testid="jour-serie"><Flame size={20} aria-hidden className={serie ? "text-accent" : "text-ink-2"} />{serie ? t.serie(serie) : t.debut}{suivi.record > serie && <span className="text-ink-2">{t.record(suivi.record)}</span>}</p>
      </div>
      <div dir="ltr" lang="fr">
        <p className="mt-3 max-w-[65ch] text-lg font-semibold leading-relaxed">{e.q}</p>
        <ul className="mt-3 grid max-w-[65ch] gap-2">
          {e.choix.map((c, i) => {
            const juste = i === e.bonne, mien = fait?.[0] === i;
            return (
              <li key={c}>
                <button type="button" disabled={!!fait} onClick={() => repondre(i)} data-testid={`jour-choix-${i}`} data-verdict={fait ? (juste ? "juste" : mien ? "faux" : undefined) : undefined}
                  className={cn("flex min-h-12 w-full items-center gap-3 rounded-lg border px-4 py-2.5 text-start text-base", !fait && "cursor-pointer border-line bg-surface hover:border-accent hover:bg-accent-soft",
                    fait && (juste ? "border-2 border-good font-semibold" : mien ? "border-2 border-critical" : "border-line text-ink-2"))}>
                  <span className="min-w-0 flex-1">{c}</span>
                  {fait && juste && <><Check size={20} aria-hidden className="shrink-0 text-good-ink" /><span className="sr-only">{t.bonne}</span></>}
                  {fait && mien && !juste && <><X size={20} aria-hidden className="shrink-0 text-critical-ink" /><span className="sr-only">{t.votre}</span></>}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {fait && (
        <div className="mt-4 max-w-[65ch]" data-testid="jour-reponse">
          <p ref={suite} tabIndex={-1} className="text-base font-semibold outline-none">{fait[1] ? t.juste : t.faux}</p>
          <p className="mt-1 text-base leading-relaxed" dir="ltr" lang="fr">{e.pourquoi}</p>
          <a href={`${BASE}/${locale}/${PATHS.learn}cours/${e.c}/#${e.s}`} className="inline-flex min-h-11 items-center text-base font-medium text-accent underline underline-offset-4">{t.lire(e.n)}</a>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-t border-line pt-3">
        <ol className="flex gap-2" aria-label={t.semaine}>
          {Array.from({ length: 7 }, (_, k) => jour - 6 + k).map((j) => {
            const r = suivi.jours[j];
            return <li key={j} className="grid justify-items-center gap-1 text-xs text-ink-2"><span className={cn("grid size-8 place-items-center rounded-full border", r ? (r[1] ? "border-good bg-surface text-good-ink" : "border-line bg-surface-2 text-ink") : "border-dashed border-line", j === jour && "ring-2 ring-accent ring-offset-2 ring-offset-surface")}>
              {r && (r[1] ? <Check size={16} aria-hidden /> : <X size={16} aria-hidden />)}<span className="sr-only">{r ? (r[1] ? t.juste : t.faux) : t.vide}</span></span>{jourNom(j)}</li>;
          })}
        </ol>
        <p className="max-w-[45ch] text-sm text-ink-2">{fait ? t.demain : t.note}</p>
      </div>
    </section>
  );
}
