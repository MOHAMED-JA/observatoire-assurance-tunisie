"use client";

import { useDeferredValue, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { preparerReponses, repondre, type Reponse } from "@/lib/cours/recherche";
import type { Locale } from "@/lib/format";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { ReponseCourte } from "./reponse";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Questions-réponses : un champ qui comprend une question entière, puis les thèmes à déplier. */
export function QuestionsCours({ themes, locale }: { themes: { id: string; titre: string; questions: Reponse[] }[]; locale: Locale }) {
  const t = getCoursDict(locale);
  const [q, setQ] = useState("");
  const champ = useRef<HTMLInputElement>(null);
  const tard = useDeferredValue(q.trim());
  const index = useMemo(() => preparerReponses(themes.flatMap((x) => x.questions)), [themes]);
  const r = useMemo(() => (tard.length >= 2 ? repondre(index, tard) : null), [index, tard]);
  const formes = r?.mots.flatMap((m) => m.formes) ?? [];
  return (
    <div data-testid="cours-questions">
      <form role="search" onSubmit={(e) => { e.preventDefault(); champ.current?.blur(); }} className="rounded-xl border border-line bg-surface p-4">
        <label htmlFor="cours-question" className="block text-base font-semibold">{t.questionsChercher}</label>
        <div className="relative mt-2">
          <Search size={18} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" />
          <input ref={champ} id="cours-question" type="text" enterKeyHint="search" autoComplete="off" value={q} placeholder={t.questionsExemple} onChange={(e) => setQ(e.target.value)}
            className="h-12 w-full rounded-lg border border-line bg-surface ps-10 pe-12 text-base text-ink placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
          {q && <button type="button" aria-label={t.effacer} onClick={() => { setQ(""); champ.current?.focus(); }} className="absolute end-1 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:text-ink"><X size={18} aria-hidden /></button>}
        </div>
        <p aria-live="polite" className="mt-2 text-[15px] text-ink-2" data-testid="questions-total">{r && (r.reponses.length ? t.questionsTrouvees.replace("{n}", String(r.reponses.length)) : t.questionsAucune)}</p>
        {r && !r.reponses.length && <a href={`${BASE}/${locale}/${PATHS.learn}#cours`} className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{t.questionsVoirChapitres}</a>}
      </form>
      {r && r.reponses.length > 0 && <ul className="mt-4 divide-y divide-line" data-testid="questions-resultats">{r.reponses.slice(0, 20).map((e) => <ReponseCourte key={e.q} e={e} locale={locale} mots={formes} />)}</ul>}
      <div className={r ? "hidden" : "mt-6 divide-y divide-line border-y border-line"}>
        {themes.map((x) => (
          <details key={x.id} id={x.id} className="group">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden" dir="ltr">
              <h2 lang="fr" className="flex-1 font-display text-lg font-semibold leading-snug">{x.titre}</h2>
              <span className="text-[15px] tabular-nums text-ink-2">{x.questions.length}</span>
              <ChevronDown size={20} aria-hidden className="shrink-0 text-ink-2 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <ul className="divide-y divide-line pb-4">{x.questions.map((e) => <ReponseCourte key={e.q} e={e} locale={locale} />)}</ul>
          </details>
        ))}
      </div>
    </div>
  );
}
