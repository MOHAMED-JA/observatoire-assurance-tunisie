"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Search, Sparkles } from "lucide-react";
import Link from "next/link";
import { Select } from "./ui/select";
import { PATHS } from "@/lib/nav";
import type { Locale } from "@/lib/format";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { findPassages, type Passage, type ReportText } from "@/lib/report-search";
import type { RapportTexte } from "@/lib/types";
import { VoiceInput } from "./speech";
import { Chart } from "./chart";
import { ChartTable } from "./data-table";
import { getLot3Dict } from "@/lib/i18n-lot3";
import type { DocSummary } from "@/lib/resumes";
import { textLang } from "@/lib/data-labels";

const toneClass = (i: number) => (i >= 10 ? "pos" : i <= -10 ? "neg" : "neu");
const signed = (i: number) => (i > 0 ? `+${i}` : String(i));

export interface ReportSummaries { modeles: { resume: string; tonalite: string } | null; parRapport: Record<string, DocSummary> }

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const LIMIT = 60;

/** Lien vers une page précise : les PDF hébergés directement s'ouvrent à la page (#page=N). */
export function pageUrl(url: string, page: number): string {
  return /\.pdf($|\?)/i.test(url) ? `${url}#page=${page}` : url;
}

export function Highlight({ text, words }: { text: string; words: string[] }) {
  if (!words.length) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  // index des caractères : la décomposition NFKD peut allonger le texte, on travaille donc caractère par caractère
  const map: number[] = [];
  let f = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
    for (let k = 0; k < c.length; k++) map.push(i);
    f += c;
  }
  const marks: [number, number][] = [];
  for (const w of words) {
    let i = f.indexOf(w);
    while (i >= 0) { marks.push([map[i]!, (map[i + w.length - 1] ?? text.length - 1) + 1]); i = f.indexOf(w, i + w.length); }
  }
  marks.sort((a, b) => a[0] - b[0]);
  let pos = 0;
  marks.forEach(([a, b], k) => {
    if (a < pos) return;
    parts.push(text.slice(pos, a));
    parts.push(<mark key={k} className="rounded bg-[color-mix(in_oklab,var(--series-3)_35%,transparent)] px-0.5 text-ink">{text.slice(a, b)}</mark>);
    pos = b;
  });
  parts.push(text.slice(pos));
  return <>{parts}</>;
}

export function ReportSearch({ locale, rapports, summaries }: { locale: Locale; rapports: RapportTexte[]; summaries?: ReportSummaries }) {
  const t = getPlusDict(locale).search;
  const ts = getLot3Dict(locale).sum;
  const sums = summaries?.parRapport ?? {};
  const tones = useMemo(() => {
    const years = [...new Set(rapports.filter((r) => sums[r.slug]?.ton).map((r) => r.annee))].sort((a, b) => a - b);
    const val = (src: string, y: number) => { const r = rapports.find((x) => x.annee === y && x.source_id.startsWith(src)); return r ? (sums[r.slug]?.ton?.indice ?? null) : null; };
    return { years, cga: years.map((y) => val("cga", y)), ftusa: years.map((y) => val("ftusa", y)) };
  }, [rapports, sums]);
  const readable = useMemo(() => rapports.filter((r) => r.fichier).sort((a, b) => b.annee - a.annee || a.source_id.localeCompare(b.source_id)), [rapports]);
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState("all");
  const [texts, setTexts] = useState<Map<string, ReportText>>(new Map());
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  // le texte des rapports (≈ 0,2 à 1 Mo chacun) n'est téléchargé qu'à la première recherche
  useEffect(() => {
    if (!query || started.current) return;
    started.current = true;
    setLoading(true);
    let alive = true;
    (async () => {
      for (const r of readable) {
        try {
          const res = await fetch(`${BASE}/${r.fichier}`);
          if (!res.ok) continue;
          const j = (await res.json()) as { pages: string[] };
          if (!alive) return;
          setTexts((m) => new Map(m).set(r.slug, { slug: r.slug, pages: j.pages }));
        } catch { /* rapport indisponible hors connexion */ }
      }
      if (alive) setLoading(false);
    })();
    return () => { alive = false; started.current = false; };
  }, [query, readable]);

  const scope = readable.filter((r) => only === "all" || r.slug === only);
  const { words, passages } = useMemo(() => findPassages(query, scope.map((r) => texts.get(r.slug)).filter((x): x is ReportText => !!x)),
    [query, scope, texts]);
  const bySlug = new Map(readable.map((r) => [r.slug, r]));
  const nReports = new Set(passages.map((p) => p.slug)).size;

  return (
    <div>
      <p className="mb-3 text-sm">
        <Link href={`/${locale}/${PATHS.search}`} className="inline-flex items-center gap-1.5 text-accent hover:underline">
          <Sparkles size={15} aria-hidden />{getPlusDict(locale).semantic.title}
        </Link>
      </p>
      <form role="search" onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }} className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium text-ink-2" htmlFor="rs-q">
          {t.title}
          <span className="relative">
            <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
            <input id="rs-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.placeholder} data-testid="rs-input"
              className="h-10 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm text-ink hover:border-accent focus-visible:border-accent" />
          </span>
        </label>
        <VoiceInput locale={locale} className="size-10" onText={(text, final) => { setQ(text); if (final) setQuery(text.trim()); }} />
        <Select id="rs-only" label={t.allReports} value={only} onChange={(e) => setOnly(e.target.value)} className="w-64">
          <option value="all">{t.allReports}</option>
          {readable.map((r) => <option key={r.slug} value={r.slug} lang={textLang(r.titre)}>{r.titre}</option>)}
        </Select>
        <button type="submit" className="h-10 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink cursor-pointer" data-testid="rs-submit">
          <Search size={15} className="me-1 inline" aria-hidden />{t.title.split(" ")[0]}
        </button>
      </form>

      {query && (
        <div className="mt-5" aria-live="polite">
          <p className="mb-3 text-sm text-ink-2" data-testid="rs-count">
            {loading && passages.length === 0 ? t.searching : passages.length ? fill(t.results, { n: passages.length, r: nReports }) : loading ? t.searching : t.none}
            {passages.length > LIMIT && ` ${t.limit}`}
          </p>
          <ul className="space-y-3" data-testid="rs-results">
            {passages.slice(0, LIMIT).map((p: Passage) => {
              const r = bySlug.get(p.slug)!;
              return (
                <li key={`${p.slug}-${p.page}-${p.start}`} className="rounded-2xl border border-line bg-surface px-4 py-3">
                  <p className="text-xs text-ink-2"><span lang={textLang(r.titre)}>{r.titre}</span> · {fill(t.page, { p: p.page })}</p>
                  <p className="mt-1 text-sm leading-relaxed" dir="auto" lang={textLang(p.extrait)}><Highlight text={p.extrait} words={words} /></p>
                  <a href={pageUrl(r.url, p.page)} target="_blank" rel="noopener" className="mt-1 inline-flex items-center gap-1 text-xs text-accent hover:underline">
                    {t.openPage}<ArrowUpRight size={12} aria-hidden />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {tones.years.length > 1 && summaries?.modeles && (
        <section className="mt-8" aria-labelledby="rs-tone" data-testid="rs-tone">
          <h2 id="rs-tone" className="font-display text-lg font-semibold">{ts.toneTitle}</h2>
          <p className="mt-1 max-w-3xl text-sm text-ink-2">{fill(ts.toneHint, { model: summaries.modeles.tonalite })}</p>
          <div className="mt-3 rounded-2xl border border-line bg-surface p-3">
            <Chart kind="line" locale={locale} categories={tones.years.map(String)} digits={0} height={240} ariaLabel={ts.toneTitle}
              series={[{ name: ts.series.cga, data: tones.cga, slot: 0 }, { name: ts.series.ftusa, data: tones.ftusa, slot: 1 }]} />
            <ChartTable summary={ts.index} filename="tonalite-rapports" caption={ts.toneTitle} exportLabel="CSV"
              columns={[{ label: ts.year }, { label: ts.series.cga }, { label: ts.series.ftusa }]}
              rows={tones.years.map((y, i) => [{ text: String(y), raw: y }, ...[tones.cga[i] ?? null, tones.ftusa[i] ?? null].map((v) => ({ text: v === null ? "–" : signed(v), raw: v }))])} />
          </div>
        </section>
      )}

      <section className="mt-8" aria-labelledby="rs-summaries">
        <h2 id="rs-summaries" className="flex items-center gap-2 font-display text-lg font-semibold"><Sparkles size={18} aria-hidden />{t.summary}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">{t.summaryHint}</p>
        <ul className="mt-4 space-y-2" data-testid="rs-summary-list">
          {[...rapports].sort((a, b) => b.annee - a.annee || a.source_id.localeCompare(b.source_id)).map((r) => (
            <li key={r.slug}>
              <details className="group rounded-2xl border border-line bg-surface px-4 py-3">
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm font-medium">
                  <span className="min-w-0 flex-1" lang={textLang(r.titre)}>{r.titre}</span>
                  <span className="text-xs font-normal text-ink-2">{r.lisible ? fill(t.pages, { n: r.nb_pages }) : t.unreadable}</span>
                </summary>
                {r.synthese.length > 0 ? (
                  <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-relaxed">
                    {r.synthese.map((s, i) => (
                      <li key={i} dir="auto">{s.texte} <a href={pageUrl(r.url, s.page)} target="_blank" rel="noopener" className="whitespace-nowrap text-xs text-accent hover:underline">({fill(t.page, { p: s.page })})</a></li>
                    ))}
                  </ul>
                ) : <p className="mt-2 text-sm text-ink-2">{t.unreadable}</p>}
                {sums[r.slug]?.resume?.length ? (
                  <div className="mt-4 rounded-xl border border-line bg-surface-2 p-3" data-testid="rs-semantic-summary">
                    <h3 className="text-sm font-semibold">{ts.title}</h3>
                    <p className="mt-0.5 text-xs text-ink-2">{fill(ts.hint, { model: summaries?.modeles?.resume ?? "" })}</p>
                    <ul className="mt-2 list-disc space-y-1.5 ps-5 text-sm leading-relaxed">
                      {sums[r.slug]!.resume!.map((s, i) => (
                        <li key={i} dir="auto"><span lang={textLang(s.x)}>{s.x}</span> <a href={pageUrl(r.url, s.unite + 1)} target="_blank" rel="noopener" className="whitespace-nowrap text-xs text-accent hover:underline">({fill(ts.page, { p: s.unite + 1 })})</a></li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {sums[r.slug]?.ton && (() => {
                  const tn = sums[r.slug]!.ton!;
                  return (
                    <details className="mt-3 text-sm" data-testid="rs-tone-item">
                      <summary className="cursor-pointer select-none">
                        <span className="font-medium">{fill(ts.tone, { i: signed(tn.indice) })}</span> · {ts.toneClass[toneClass(tn.indice)]}
                        <span className="ms-2 text-xs text-ink-2">{fill(ts.toneCounts, { n: tn.phrases, p: tn.positives, g: tn.negatives })}</span>
                      </summary>
                      {([["examplesPos", tn.exemples.positives], ["examplesNeg", tn.exemples.negatives]] as const).map(([k, list]) => list.length > 0 && (
                        <div key={k} className="mt-2">
                          <p className="text-xs font-medium text-ink-2">{ts[k]}</p>
                          <ul className="mt-1 list-disc space-y-1 ps-5">
                            {list.map((s, i) => <li key={i} dir="auto"><span lang={textLang(s.x)}>{s.x}</span> <a href={pageUrl(r.url, s.unite + 1)} target="_blank" rel="noopener" className="whitespace-nowrap text-xs text-accent hover:underline">({fill(ts.page, { p: s.unite + 1 })})</a></li>)}
                          </ul>
                        </div>
                      ))}
                    </details>
                  );
                })()}
                <a href={r.url} target="_blank" rel="noopener" className="mt-3 inline-flex items-center gap-1 text-xs text-accent hover:underline">PDF<ArrowUpRight size={12} aria-hidden /></a>
              </details>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
