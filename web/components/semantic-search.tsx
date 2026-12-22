"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Brain, Search } from "lucide-react";
import { Card } from "./ui/card";
import { Select } from "./ui/select";
import { pageUrl } from "./report-search";
import { fmtNumber, type Locale } from "@/lib/format";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { PATHS } from "@/lib/nav";
import { blockAnchor } from "@/lib/reglementation";
import { VoiceInput } from "./speech";
import {
  SEMANTIC_MODEL, SEMANTIC_MODEL_MB, SemVectors, cleanText, closeness, topK,
  type SemHit, type SemIndex,
} from "@/lib/semantic";
import type { RegBlock } from "@/lib/types";
import { textLang } from "@/lib/data-labels";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export interface SemDocInfo { titre: string; url?: string }

type Embed = (q: string) => Promise<Float32Array>;
interface Loaded { embed: Embed; index: SemIndex; vectors: SemVectors }
interface Result extends SemHit { extrait: string; titre: string; href: string; external: boolean; unit: number }

export function SemanticSearch({ locale, regTitles, reports }: {
  locale: Locale;
  /** slug → titre (dans la langue de la page) */
  regTitles: Record<string, string>;
  /** slug → titre et adresse du PDF */
  reports: Record<string, SemDocInfo>;
}) {
  const t = getPlusDict(locale).semantic;
  const [state, setState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [progress, setProgress] = useState<string>("");
  const [q, setQ] = useState("");
  const [scope, setScope] = useState("all");
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);
  const loaded = useRef<Loaded | null>(null);
  const texts = useRef(new Map<string, Promise<unknown>>());

  async function activate() {
    setState("loading");
    try {
      const [{ pipeline, env }, index, buf] = await Promise.all([
        import("@huggingface/transformers"),
        fetch(`${BASE}/semantique/index.json`).then((r) => { if (!r.ok) throw new Error("index"); return r.json() as Promise<SemIndex>; }),
        fetch(`${BASE}/semantique/vectors.bin`).then((r) => { if (!r.ok) throw new Error("vectors"); return r.arrayBuffer(); }),
      ]);
      setProgress(fill(t.loadingIndex, { n: fmtNumber(index.nb, locale, 0) ?? "" }));
      env.allowLocalModels = false;
      const files = new Map<string, [number, number]>();
      const extractor = await pipeline("feature-extraction", SEMANTIC_MODEL, {
        dtype: "q8",
        progress_callback: (e: { status: string; file?: string; loaded?: number; total?: number }) => {
          if (e.status !== "progress" || !e.file) return;
          files.set(e.file, [e.loaded ?? 0, e.total ?? 0]);
          let a = 0, b = 0;
          for (const [l, tot] of files.values()) { a += l; b += tot; }
          if (b) setProgress(fill(t.loadingModel, { p: Math.round((a / b) * 100) }));
        },
      });
      const embed: Embed = async (text) => {
        const out = await extractor(`query: ${text}`, { pooling: "mean", normalize: true });
        return out.data as Float32Array;
      };
      loaded.current = { embed, index, vectors: new SemVectors(buf, index.dim) };
      setProgress(fill(t.ready, { n: fmtNumber(index.nb, locale, 0) ?? "" }));
      setState("ready");
    } catch (err) {
      console.error(err);
      setState("error");
    }
  }

  function load(path: string): Promise<unknown> {
    let p = texts.current.get(path);
    if (!p) {
      p = fetch(`${BASE}/${path}`).then((r) => r.json());
      texts.current.set(path, p);
    }
    return p;
  }

  async function run(e: React.FormEvent) {
    e.preventDefault();
    const L = loaded.current;
    if (!L || !q.trim()) return;
    setBusy(true);
    try {
      const qv = await L.embed(q.trim());
      const hits = topK(L.vectors, L.index, qv, 15, (p) => scope === "all" || p[0] === scope);
      const out = await Promise.all(hits.map(async (h): Promise<Result> => {
        const [type, slug, lang, unit, start, len] = h.passage;
        if (type === "r") {
          const doc = (await load(`textes/${slug}.${lang}.json`)) as { blocs: RegBlock[] };
          const b = doc.blocs[unit];
          const text = cleanText(String(b?.x ?? ""));
          return {
            ...h, unit, external: false,
            extrait: `${start > 0 ? "… " : ""}${text.slice(start, start + len)}${start + len < text.length ? " …" : ""}`,
            titre: regTitles[slug] ?? slug,
            href: `/${locale}/${PATHS.regulation}${slug}/?langue=${lang}${b ? `#${blockAnchor(b, unit)}` : ""}`,
          };
        }
        const rep = (await load(`rapports/${slug}.json`)) as { pages: string[] };
        const text = cleanText(String(rep.pages[unit] ?? ""));
        const info = reports[slug];
        return {
          ...h, unit, external: true,
          extrait: `${start > 0 ? "… " : ""}${text.slice(start, start + len)}${start + len < text.length ? " …" : ""}`,
          titre: info?.titre ?? slug,
          href: info?.url ? pageUrl(info.url, unit + 1) : "#",
        };
      }));
      setResults(out);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5" data-testid="semantic">
      {state !== "ready" && (
        <Card className="space-y-3">
          <p className="text-sm text-ink-2">{fill(t.activateHint, { mb: SEMANTIC_MODEL_MB })}</p>
          {state === "error" ? (
            <p role="alert" className="text-sm text-[var(--critical-ink)]">{t.error}</p>
          ) : (
            <button type="button" onClick={activate} disabled={state === "loading"} data-testid="semantic-activate"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink enabled:hover:opacity-90 disabled:opacity-60 cursor-pointer">
              <Brain size={18} aria-hidden />{state === "loading" ? (progress || "…") : t.activate}
            </button>
          )}
          {state === "loading" && <p className="text-xs text-ink-2" aria-live="polite">{progress}</p>}
        </Card>
      )}

      {state === "ready" && (
        <form onSubmit={run} className="flex flex-wrap items-end gap-3" role="search">
          <label className="flex min-w-0 flex-1 basis-72 flex-col gap-1 text-xs font-medium text-ink-2" htmlFor="sem-q">
            {t.title}
            <input id="sem-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.placeholder} data-testid="semantic-q"
              className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink hover:border-accent focus-visible:border-accent" />
          </label>
          <VoiceInput locale={locale} className="size-10" onText={(text) => setQ(text)} />
          <Select id="sem-scope" label={t.scope} value={scope} onChange={(e) => setScope(e.target.value)} data-testid="semantic-scope" className="w-56">
            {Object.entries(t.scopes).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
          <button type="submit" disabled={busy || !q.trim()} data-testid="semantic-go"
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-medium text-accent-ink enabled:hover:opacity-90 disabled:opacity-50 cursor-pointer">
            <Search size={17} aria-hidden />{busy ? t.searching : t.search}
          </button>
          <p className="basis-full text-xs text-ink-2" aria-live="polite">{progress}</p>
        </form>
      )}

      {results && (
        <section aria-live="polite" className="space-y-3">
          <p className="text-sm text-ink-2">{results.length ? fill(t.results, { n: results.length }) : t.none}</p>
          <ol className="space-y-3" data-testid="semantic-results">
            {results.map((r) => (
              <li key={r.k}>
                <Card className="space-y-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <span className="font-medium">
                      <span className="text-ink-2">{r.passage[0] === "r" ? t.regText : t.report} · </span><span lang={textLang(r.titre)}>{r.titre}</span>
                      {r.passage[0] === "p" && <span className="text-ink-2"> · {fill(t.page, { p: r.unit + 1 })}</span>}
                    </span>
                    <span className="tabular text-xs text-ink-2">{fill(t.closeness, { p: closeness(r.score) })}</span>
                  </div>
                  <p className="text-sm leading-relaxed" dir="auto" lang={textLang(r.extrait)}>{r.extrait}</p>
                  {r.external ? (
                    <a href={r.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                      {t.open}<ArrowUpRight size={14} aria-hidden />
                    </a>
                  ) : (
                    <Link href={r.href} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                      {t.open}<ArrowUpRight size={14} aria-hidden className="rtl:-scale-x-100" />
                    </Link>
                  )}
                </Card>
              </li>
            ))}
          </ol>
          <p className="text-xs text-ink-2">{t.caution}</p>
        </section>
      )}
    </div>
  );
}
