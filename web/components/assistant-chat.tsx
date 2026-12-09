"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, MessageCircleQuestion, Send } from "lucide-react";
import { answer, type Answer, type Kb } from "@/lib/assistant";
import type { Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";
import { cn } from "@/lib/utils";

/** Questions-réponses calculées dans le navigateur à partir des données publiées (aucun service externe). */
export function AssistantChat({ locale, kb }: { locale: Locale; kb: Kb }) {
  const t = getPlusDict(locale).assistant;
  const [q, setQ] = useState("");
  const [log, setLog] = useState<{ q: string; a: Answer }[]>([]);
  const ask = (question: string) => {
    const s = question.trim();
    if (!s) return;
    setLog((l) => [{ q: s, a: answer(s, kb, locale) }, ...l].slice(0, 20));
    setQ("");
  };
  return (
    <div className="max-w-3xl">
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2">
        <label htmlFor="as-q" className="sr-only">{t.title}</label>
        <input id="as-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.placeholder} dir="auto" autoComplete="off" data-testid="as-input"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink hover:border-accent focus-visible:border-accent" />
        <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink cursor-pointer" data-testid="as-submit">
          <Send size={15} aria-hidden className="rtl:-scale-x-100" />{t.ask}
        </button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2" aria-label={t.examples}>
        <span className="text-xs text-ink-2">{t.examples} :</span>
        {t.ex.map((e) => (
          <button key={e} type="button" onClick={() => ask(e)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2 hover:border-accent hover:text-ink cursor-pointer">{e}</button>
        ))}
      </div>

      <ol className="mt-6 space-y-4" aria-live="polite" data-testid="as-log">
        {log.map(({ q: question, a }, i) => (
          <li key={log.length - i} className="rounded-2xl border border-line bg-surface p-4">
            <p className="flex items-start gap-2 text-sm text-ink-2"><MessageCircleQuestion size={16} className="mt-0.5 shrink-0" aria-hidden /><span dir="auto">{question}</span></p>
            <div className={cn("mt-2 text-[15px] leading-relaxed", !a.ok && "text-ink-2")} data-testid="as-answer">
              {a.ok ? <p dir="auto">{a.text}</p> : <p>{a.source || a.page ? t.noValue : t.notUnderstood}</p>}
              {a.list && <ul className="mt-2 space-y-0.5 text-sm tabular" dir="auto">{a.list.map((x) => <li key={x}>{x}</li>)}</ul>}
            </div>
            {(a.source || a.page) && (
              <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {a.source && (
                  <a href={a.source.page ? `${a.source.url}${/\.pdf($|\?)/i.test(a.source.url) ? `#page=${a.source.page}` : ""}` : a.source.url}
                    target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline" data-testid="as-source">
                    {t.source} : {a.source.label}{a.source.page ? ` (p. ${a.source.page})` : ""}<ArrowUpRight size={12} aria-hidden />
                  </a>
                )}
                {a.page && <Link href={`/${locale}/${a.page}`} className="text-accent hover:underline">{t.seePage}</Link>}
              </p>
            )}
          </li>
        ))}
      </ol>
      <p className="mt-8 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2">{t.how}</p>
    </div>
  );
}
