"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, FileText, MessageCircleQuestion, Send, Trash2 } from "lucide-react";
import type { Answer, Ctx, Kb } from "@/lib/assistant";
import { colon, type Locale } from "@/lib/format";
import { getCopilotDict } from "@/lib/i18n-copilote";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { rankPassages, type Passage, type ReportText } from "@/lib/report-search";
import { cn } from "@/lib/utils";
import { AdvancedCard, ReadAs, guess, resume, useAdvanced } from "./advanced";
import { ReadAloud, VoiceInput } from "./speech";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** Rapports parcourus quand les données ne répondent pas (les plus récents). */
const REPORTS_SEARCHED = 8;

interface Entry { /** question comprise par le modèle de sens */ read?: string; /** question affichée → question posée au moteur */ asks?: Record<string, string>; id: number; q: string; a: Answer; follow: boolean; passages?: (Passage & { url: string; titre: string })[] | null }

/** Questions-réponses calculées dans le navigateur à partir des données publiées (aucun service externe). */
export function AssistantChat({ locale }: { locale: Locale }) {
  const t = getPlusDict(locale).assistant, ai = getCopilotDict(locale).ai;
  const advanced = useAdvanced().state;
  const [kb, setKb] = useState<Kb | null>(null);
  const [q, setQ] = useState("");
  const [log, setLog] = useState<Entry[]>([]);
  const ctx = useRef<Ctx | undefined>(undefined);
  const texts = useRef(new Map<string, ReportText>());
  const pending = useRef<string[]>([]);

  useEffect(() => {
    let alive = true;
    fetch(`${BASE}/donnees/assistant.json`).then((r) => r.json()).then((j: Kb) => { if (alive) setKb(j); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  const searchReports = async (id: number, words: string[], k: Kb) => {
    const reps = k.rapports.slice(0, REPORTS_SEARCHED);
    await Promise.all(reps.filter((r) => !texts.current.has(r.slug)).map(async (r) => {
      try {
        const res = await fetch(`${BASE}/rapports/${r.slug}.json`);
        if (res.ok) texts.current.set(r.slug, { slug: r.slug, pages: ((await res.json()) as { pages: string[] }).pages });
      } catch { /* hors connexion : pas de passage */ }
    }));
    const found = rankPassages(words, reps.map((r) => texts.current.get(r.slug)).filter((x): x is ReportText => !!x), 3)
      .map((p) => { const r = reps.find((x) => x.slug === p.slug)!; return { ...p, url: r.url, titre: r.titre }; });
    setLog((l) => l.map((e) => (e.id === id ? { ...e, passages: found } : e)));
  };

  // une question à la fois : la suivante peut dépendre de la réponse
  const queue = useRef(Promise.resolve());
  const ask = (question: string, as?: string) => {
    const s = question.trim();
    if (!s) return;
    if (!kb) { pending.current.push(s); setQ(""); return; }
    setQ("");
    queue.current = queue.current.then(() => solve(s, kb, as)).catch(() => {});
  };
  const solve = async (s: string, kb: Kb, as?: string) => {
    const [{ reply, questionLang }, { json }] = await Promise.all([import("@/lib/copilot-brain"), import("@/lib/copilot-engine")]);
    const prev = ctx.current;
    const go = (x: string, l = questionLang(x, locale)) => reply(x, { kb, locale: l, prev, load: (n) => json(n, BASE) });
    let r = as ? await go(as, locale) : await go(s), read: string | undefined, asks: Record<string, string> | undefined;
    if (!r.ok && !r.text) {                                      // aucune règle ne comprend : le modèle de sens, s'il est activé
      const g = await guess(s, { kb, locale, prev });
      if (g?.kind === "sure") { const x = await go(g.question.ask, locale); if (x.ok || x.text) { r = x; read = fill(ai.read, { q: g.question.show }); } }
      else if (g?.kind === "maybe") { r = { ok: false, text: ai.maybe, sources: [], search: r.search, suggestions: g.questions.map((x) => x.show) }; asks = Object.fromEntries(g.questions.map((x) => [x.show, x.ask])); }
    }
    const a: Answer = { ...r, sources: r.sources.map((x) => (x.url.startsWith("/") ? { ...x, url: BASE + x.url } : x)) };
    const follow = !!prev && a.ok && !!a.ctx && (a.ctx.metric === prev.metric || JSON.stringify(a.ctx.companies) === JSON.stringify(prev.companies)) && s.split(/\s+/).length <= 5;
    if (a.ok || a.ctx) ctx.current = a.ctx;
    const id = Date.now() + Math.random();
    setLog((l) => [{ id, q: s, a, read, asks, follow, passages: a.search ? undefined : null }, ...l].slice(0, 30));
    if (a.search) void searchReports(id, a.search, kb);
  };

  // questions posées pendant le chargement des données
  useEffect(() => {
    if (!kb || !pending.current.length) return;
    pending.current.splice(0).forEach((x) => ask(x));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kb]);

  return (
    <div className="max-w-3xl">
      <form onSubmit={(e) => { e.preventDefault(); ask(q); }} className="flex gap-2">
        <label htmlFor="as-q" className="sr-only">{t.title}</label>
        <input id="as-q" value={q} onChange={(e) => setQ(e.target.value)} onFocus={resume} placeholder={t.placeholder} dir="auto" autoComplete="off" data-testid="as-input"
          className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 text-[15px] text-ink hover:border-accent focus-visible:border-accent" />
        <VoiceInput locale={locale} onText={(text, final) => { if (final) ask(text); else setQ(text); }} />
        <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink cursor-pointer" data-testid="as-submit">
          <Send size={15} aria-hidden className="rtl:-scale-x-100" />{t.ask}
        </button>
      </form>
      <div className="mt-3 flex flex-wrap items-center gap-2" aria-label={t.examples}>
        <span className="text-xs text-ink-2">{t.examples}{colon(locale)}</span>
        {t.ex.map((e) => (
          <button key={e} type="button" onClick={() => ask(e)} className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-2 hover:border-accent hover:text-ink cursor-pointer">{e}</button>
        ))}
      </div>
      {!kb && <p className="mt-4 text-sm text-ink-2" data-testid="as-loading">{t.loading}</p>}
      {log.length > 0 && (
        <button type="button" onClick={() => { setLog([]); ctx.current = undefined; }} className="mt-4 inline-flex items-center gap-1 text-xs text-ink-2 hover:text-ink cursor-pointer">
          <Trash2 size={13} aria-hidden />{t.clear}
        </button>
      )}

      <ol className="mt-4 space-y-4" aria-live="polite" data-testid="as-log">
        {log.map((e) => <AnswerCard key={e.id} e={e} locale={locale} onAsk={ask} />)}
      </ol>
      <AdvancedCard locale={locale} hint={advanced === "off" && !!log[0] && !log[0].a.ok && !log[0].a.text} className="mt-8 border border-line" testId="as-ai"
        onReady={() => { const x = log[0]; if (x && !x.a.ok && !x.a.text) { setLog((l) => l.filter((y) => y.id !== x.id)); ask(x.q); } }} />
      <p className="mt-3 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2">{t.how}</p>
    </div>
  );
}

function AnswerCard({ e, locale, onAsk }: { e: Entry; locale: Locale; onAsk: (q: string, as?: string) => void }) {
  const t = getPlusDict(locale).assistant;
  const { a } = e;
  const fallback = !a.ok && !a.text;
  return (
    <li className="rounded-2xl border border-line bg-surface p-4">
      <p className="flex items-start gap-2 text-sm text-ink-2">
        <MessageCircleQuestion size={16} className="mt-0.5 shrink-0" aria-hidden /><span dir="auto">{e.q}</span>
        {e.follow && <span className="ms-auto shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px]">{t.followUp}</span>}
      </p>
      <div className={cn("mt-2 text-[15px] leading-relaxed", !a.ok && "text-ink-2")} data-testid="as-answer">
        {e.read && <ReadAs text={e.read} testId="as-read" />}
        {a.text ? <p dir="auto" className="whitespace-pre-line">{a.text}</p>
          : fallback && e.passages === undefined ? <p>{t.searching}</p>
          : fallback && e.passages?.length ? <p>{t.fromReports}</p>
          : <p>{a.page ? t.noValue : t.notUnderstood}</p>}
        {a.text && (
          <ReadAloud locale={locale} lang={/[\u0600-\u06FF]/.test(a.text) ? "ar" : locale === "en" ? "en" : "fr"} className="mt-2"
            getParts={() => [a.text!, ...(a.list ?? [])]} />
        )}
        {a.list && a.list.length > 0 && <ul className="mt-2 space-y-0.5 text-sm tabular" dir="auto">{a.list.map((x) => <li key={x}>{x}</li>)}</ul>}
        {a.table && (
          <div className="mt-3 overflow-x-auto">
            <table className="tbl w-full min-w-[18rem] text-sm tabular" data-testid="as-table">
              <thead><tr className="border-b border-line text-xs text-ink-2">{a.table.head.map((h, i) => <th key={i} scope="col" className="px-2 py-1 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody>{a.table.rows.map((r, i) => (
                <tr key={i} className="border-b border-line last:border-0">{r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="px-2 py-1 text-start font-medium text-ink">{c}</th> : <td key={j} className="px-2 py-1">{c}</td>))}</tr>
              ))}</tbody>
            </table>
          </div>
        )}
        {a.text && !!e.passages?.length && <p className="mt-3 text-sm">{t.fromReports}</p>}
        {e.passages && e.passages.length > 0 && (
          <ul className="mt-3 space-y-3" data-testid="as-passages">
            {e.passages.map((p) => (
              <li key={`${p.slug}-${p.page}`} className="rounded-xl border border-line bg-surface-2 p-3 text-sm text-ink">
                <a href={`${p.url}${/\.pdf($|\?)/i.test(p.url) ? `#page=${p.page}` : ""}`} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline" data-testid="as-source">
                  <FileText size={12} aria-hidden /><span lang="fr">{p.titre}</span> – {fill(t.page, { p: p.page })}<ArrowUpRight size={12} aria-hidden />
                </a>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-2" dir="auto" lang="fr">{p.extrait}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      {(a.sources.length > 0 || a.page) && (
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          {a.sources.filter((s) => s.url).map((s) => (
            <a key={s.url + s.label} href={s.page && /\.pdf($|\?)/i.test(s.url) ? `${s.url}#page=${s.page}` : s.url}
              target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline" data-testid="as-source">
              {t.source}{colon(locale)} {s.label}{s.page ? ` (p. ${s.page})` : ""}<ArrowUpRight size={12} aria-hidden />
            </a>
          ))}
          {a.page && <Link href={`/${locale}/${a.page}`} className="text-accent hover:underline">{t.seePage}</Link>}
        </p>
      )}
      {a.suggestions && a.suggestions.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-ink-2">{t.tryAlso}{colon(locale)}</span>
          {a.suggestions.slice(0, 3).map((s) => (
            <button key={s} type="button" onClick={() => onAsk(s, e.asks?.[s])} data-testid="as-suggest" className="rounded-full border border-line px-2.5 py-0.5 text-xs text-ink-2 hover:border-accent hover:text-ink cursor-pointer" dir="auto">{s}</button>
          ))}
        </div>
      )}
    </li>
  );
}
