"use client";

import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Bot, ChevronDown, ChevronUp, Hash, Link2, ListTree, Search, X } from "lucide-react";
import type { Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { blockAnchors, blockMatches, findRanges, foldWithMap, queryTerms, splitRanges, textLangFor, type Folded } from "@/lib/reglementation";
import type { MachineTranslation, RegBlock, RegDocument } from "@/lib/types";
import { getLot3Dict } from "@/lib/i18n-lot3";
import { cn } from "@/lib/utils";
import { segmentClass, useSlidingPill } from "./ui/sliding";
import { ReadAloud } from "./speech";

/** Amène un article en haut de la page. Les blocs hors écran ont une hauteur estimée (content-visibility) : elle change
 * quand ils s'affichent, donc la position est corrigée jusqu'à ce qu'elle soit stable. Un geste du lecteur arrête tout. */
function scrollToBlock(el: HTMLElement): () => void {
  const gestures = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  let frame = 0, still = 0, last = NaN;
  const end = performance.now() + 1500;
  const stop = () => {
    cancelAnimationFrame(frame);
    gestures.forEach((g) => window.removeEventListener(g, stop));
  };
  const fix = () => {
    el.scrollIntoView({ block: "start", behavior: "instant" });
    const top = Math.round(el.getBoundingClientRect().top);
    still = top === last ? still + 1 : 0;
    last = top;
    if (still < 10 && performance.now() < end) frame = requestAnimationFrame(fix);
    else stop();
  };
  gestures.forEach((g) => window.addEventListener(g, stop, { passive: true }));
  fix();
  return stop;
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
type Lang = "fr" | "ar";

interface Prepared { b: RegBlock; i: number; anchor: string; folded: Folded }

function prepare(blocks: RegBlock[]): Prepared[] {
  const anchors = blockAnchors(blocks);
  return blocks.map((b, i) => ({ b, i, anchor: anchors[i]!, folded: foldWithMap(b.x) }));
}

/** Texte d'un bloc, occurrences surlignées ; `first` = numéro global de la première occurrence du bloc. */
const Highlighted = memo(function Highlighted({ text, ranges, first, current }: { text: string; ranges: [number, number][]; first: number; current: number }) {
  if (!ranges.length) return <>{text}</>;
  let k = first;
  return (
    <>
      {splitRanges(text, ranges).map((seg, j) => seg.hit ? (
        <mark key={j} data-hit={k} className={cn("rounded-[3px] px-0.5 text-ink", k++ === current ? "bg-[color-mix(in_oklab,var(--accent)_45%,transparent)] ring-2 ring-accent" : "bg-[color-mix(in_oklab,var(--accent)_20%,transparent)]")}>{seg.s}</mark>
      ) : <span key={j}>{seg.s}</span>)}
    </>
  );
});

const NO_MT: Partial<Record<Lang, MachineTranslation>> = {};

export function TextReader({ locale, doc, machine = NO_MT }: { locale: Locale; doc: RegDocument; machine?: Partial<Record<Lang, MachineTranslation>> }) {
  const d = getDict(locale);
  const r = d.regulation;
  const mt = getLot3Dict(locale).mt;
  const available = (["fr", "ar"] as const).filter((l) => doc.versions[l]?.fichier || machine[l]);
  const official = (["fr", "ar"] as const).filter((l) => doc.versions[l]?.fichier);
  const first = textLangFor(locale);
  // langue d'affichage : le texte officiel d'abord, la traduction automatique seulement si on la choisit
  const [lang, setLang] = useState<Lang>(official.includes(first) ? first : (official[0] ?? available[0] ?? first));
  const auto = !doc.versions[lang]?.fichier ? machine[lang] : undefined;
  const langPill = useSlidingPill(lang);
  const [cache, setCache] = useState<Partial<Record<Lang, RegBlock[] | "error">>>({});
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [current, setCurrent] = useState(0);
  const [onlyMatches, setOnlyMatches] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [goTo, setGoTo] = useState("");
  const [reading, setReading] = useState<number | null>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Langue demandée dans l'adresse (?langue=ar) : lien partagé vers une version précise.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search).get("langue");
    if ((p === "fr" || p === "ar") && (doc.versions[p]?.fichier || machine[p])) setLang(p);
    const q = new URLSearchParams(window.location.search).get("q");
    if (q) setQuery(q);
  }, [doc, machine]);

  useEffect(() => {
    const file = doc.versions[lang]?.fichier ?? machine[lang]?.fichier;
    if (!file || cache[lang]) return;
    let alive = true;
    fetch(`${BASE}/${file}`).then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((j: { blocs: RegBlock[] }) => { if (alive) setCache((c) => ({ ...c, [lang]: j.blocs })); })
      .catch(() => { if (alive) setCache((c) => ({ ...c, [lang]: "error" })); });
    return () => { alive = false; };
  }, [lang, doc, cache, machine]);

  const raw = cache[lang];
  const blocks = useMemo(() => (Array.isArray(raw) ? prepare(raw) : []), [raw]);
  const terms = useMemo(() => queryTerms(deferred), [deferred]);

  // Occurrences : seulement dans les blocs qui contiennent tous les termes.
  const { ranges, firsts, total, matched } = useMemo(() => {
    const ranges = new Map<number, [number, number][]>();
    const firsts = new Map<number, number>();
    let total = 0;
    let matched = 0;
    if (terms.length) {
      for (const p of blocks) {
        if (!blockMatches(p.folded, terms)) continue;
        const rs = findRanges(p.folded, terms);
        if (!rs.length) continue;
        matched++;
        ranges.set(p.i, rs);
        firsts.set(p.i, total);
        total += rs.length;
      }
    }
    return { ranges, firsts, total, matched };
  }, [blocks, terms]);

  useEffect(() => { setCurrent(0); }, [deferred, lang]);

  // Faire défiler jusqu'à l'occurrence courante.
  useEffect(() => {
    if (!total) return;
    const el = textRef.current?.querySelector<HTMLElement>(`[data-hit="${current}"]`);
    el?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [current, total, onlyMatches]);

  // Ancre de l'adresse (#art-12) une fois le texte chargé.
  useEffect(() => {
    if (!blocks.length || !window.location.hash) return;
    const el = document.getElementById(decodeURIComponent(window.location.hash.slice(1)));
    return el ? scrollToBlock(el) : undefined;
  }, [blocks]);

  const step = useCallback((delta: number) => {
    if (!total) return;
    setCurrent((c) => (c + delta + total) % total);
  }, [total]);

  const visible = useMemo(() => {
    if (!onlyMatches || !terms.length) return blocks;
    // garder le titre qui précède chaque passage trouvé, pour le contexte
    const keep = new Set<number>();
    let lastHead: number | null = null;
    for (const p of blocks) {
      if (p.b.t === "h") lastHead = p.i;
      if (ranges.has(p.i)) { keep.add(p.i); if (lastHead !== null) keep.add(lastHead); }
    }
    return blocks.filter((p) => keep.has(p.i));
  }, [blocks, onlyMatches, terms, ranges]);

  const toc = useMemo(() => blocks.filter((p) => p.b.t === "h"), [blocks]);
  const nbArticles = useMemo(() => blocks.filter((p) => p.b.t === "a").length, [blocks]);
  const textDict = getDict(lang).regulation;

  const jump = (anchor: string) => {
    const el = document.getElementById(anchor);
    if (!el) return;
    scrollToBlock(el);
    window.history.replaceState(null, "", `#${anchor}`);
    el.focus({ preventScroll: true });
  };
  const goArticle = (e: React.FormEvent) => {
    e.preventDefault();
    const n = goTo.trim().toLowerCase().replace(/\s+/g, "-");
    if (!n) return;
    setOnlyMatches(false);
    const target = blocks.find((p) => p.b.t === "a" && (p.anchor === `art-${n}` || p.b.num?.toLowerCase().replace(/\s+/g, "-") === n));
    if (target) requestAnimationFrame(() => jump(target.anchor));
  };
  const copyLink = async (anchor: string) => {
    const url = `${window.location.origin}${window.location.pathname}?langue=${lang}#${anchor}`;
    try { await navigator.clipboard.writeText(url); } catch { /* presse-papiers indisponible */ }
    window.history.replaceState(null, "", `?langue=${lang}#${anchor}`);
    setCopied(anchor);
    setTimeout(() => setCopied(null), 1800);
  };

  if (!available.length) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_minmax(0,1fr)]" data-testid="reader">
      <aside className="order-2 min-w-0 lg:order-1 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto" aria-label={r.toc}>
        <details className="group rounded-2xl border border-line bg-surface p-4 lg:open:block" open>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold">
            <ListTree size={16} aria-hidden />{r.toc}
            <span className="ms-auto text-xs font-normal text-ink-2">{t(r.articles, { n: nbArticles })}</span>
          </summary>
          <form onSubmit={goArticle} className="mt-3 flex gap-2">
            <label className="flex-1">
              <span className="sr-only">{r.goArticle}</span>
              <input value={goTo} onChange={(e) => setGoTo(e.target.value)} placeholder={`${r.goArticle} (${r.goArticlePh})`} inputMode="text" data-testid="reader-goto"
                className="h-9 w-full rounded-lg border border-line bg-surface px-2.5 text-sm outline-none hover:border-accent focus-visible:border-accent" />
            </label>
            <button type="submit" className="grid size-9 place-items-center rounded-lg border border-line hover:border-accent cursor-pointer" aria-label={r.goArticle}><Hash size={15} aria-hidden /></button>
          </form>
          {toc.length > 0 && (
            <nav className="mt-3 text-sm [overflow-wrap:anywhere]" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
              <ul className="space-y-0.5">
                {toc.map((p) => (
                  <li key={p.anchor}>
                    <a href={`#${p.anchor}`} onClick={(e) => { e.preventDefault(); setOnlyMatches(false); requestAnimationFrame(() => jump(p.anchor)); }}
                      className={cn("block rounded-md px-2 py-1 leading-snug text-ink-2 hover:bg-surface-2 hover:text-ink", (p.b.n ?? 1) === 2 && "ps-4", (p.b.n ?? 1) >= 3 && "ps-6 text-[13px]")}>
                      {p.b.x}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </details>
      </aside>

      <div className="order-1 min-w-0 lg:order-2">
        <div className="sticky top-16 z-10 -mx-1 mb-4 space-y-2 rounded-2xl border border-line bg-surface/95 p-3 shadow-panel backdrop-blur md:top-20">
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative min-w-0 basis-full sm:basis-auto sm:min-w-[12rem] sm:flex-1">
              <span className="sr-only">{r.readerSearch}</span>
              <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
              <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={r.readerSearch} data-testid="reader-search"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); step(e.shiftKey ? -1 : 1); } if (e.key === "Escape") setQuery(""); }}
                aria-describedby="reader-hint"
                className="h-10 w-full rounded-xl border border-line bg-surface ps-9 pe-9 text-sm outline-none [&::-webkit-search-cancel-button]:hidden transition-colors placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
              {query && (
                <button type="button" onClick={() => { setQuery(""); searchRef.current?.focus(); }} aria-label={r.clear}
                  className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-ink-2 hover:text-ink cursor-pointer"><X size={15} aria-hidden /></button>
              )}
            </label>
            <span className="me-auto min-w-[6.5rem] text-sm tabular text-ink-2 sm:me-0 sm:text-center" aria-live="polite" data-testid="reader-count">
              {terms.length ? (total ? t(r.matches, { i: current + 1, n: total }) : r.noMatch) : ""}
            </span>
            <button type="button" onClick={() => step(-1)} disabled={!total} aria-label={r.prev} className="grid size-9 place-items-center rounded-lg border border-line enabled:hover:border-accent disabled:opacity-40 cursor-pointer"><ChevronUp size={16} aria-hidden /></button>
            <button type="button" onClick={() => step(1)} disabled={!total} aria-label={r.next} data-testid="reader-next" className="grid size-9 place-items-center rounded-lg border border-line enabled:hover:border-accent disabled:opacity-40 cursor-pointer"><ChevronDown size={16} aria-hidden /></button>
            {available.length > 1 && (
              <div role="radiogroup" aria-label={r.readIn} ref={langPill.track} className="relative inline-flex rounded-xl border border-line bg-surface-2 p-1">
                {langPill.pill}
                {available.map((l) => (
                  <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)} data-testid={`reader-lang-${l}`} data-active={lang === l}
                    className={cn("h-8 rounded-[9px] px-3 text-sm", segmentClass(lang === l, langPill.ready))}>
                    <span lang={l}>{l === "fr" ? "Français" : "العربية"}</span>
                    {!doc.versions[l]?.fichier && <Bot size={13} className="ms-1 inline -mt-0.5" aria-label={mt.badge} />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ReadAloud locale={locale} lang={lang}
              getParts={() => visible.map((p) => (p.b.t === "a" ? `${t(textDict.articleLabel, { n: p.b.num ?? "" })}. ${p.b.x}` : p.b.x))}
              onPart={(i) => {
                const p = i === null ? null : visible[i];
                setReading(p ? p.i : null);
                if (p) document.getElementById(p.anchor)?.scrollIntoView({ block: "center", behavior: "smooth" });
              }} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
            <span id="reader-hint">{terms.length && total ? t(r.matchArticles, { n: matched }) : r.readerSearchHint}</span>
            <label className={cn("flex items-center gap-1.5", terms.length ? "cursor-pointer" : "opacity-50")}>
              <input type="checkbox" checked={onlyMatches} disabled={!terms.length} onChange={(e) => setOnlyMatches(e.target.checked)} className="size-3.5 accent-[var(--accent)]" data-testid="reader-only" />
              {r.onlyMatches}
            </label>
          </div>
        </div>

        {auto && (
          <div role="note" data-testid="reader-machine" className="mb-4 space-y-1.5 rounded-2xl border border-[color-mix(in_oklab,var(--accent)_40%,var(--line))] bg-[color-mix(in_oklab,var(--accent)_7%,var(--surface))] p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold"><Bot size={16} aria-hidden />{mt.badge}</p>
            <p>{t(mt.banner, { src: mt.langs[lang === "fr" ? "ar" : "fr"], model: auto.modele })}</p>
            {auto.segments_non_traduits > 0 && <p className="text-ink-2">{t(mt.kept, { n: auto.segments_non_traduits, t: auto.segments })}</p>}
            {official.length > 0 && (
              <button type="button" onClick={() => setLang(official[0]!)} className="font-medium text-accent hover:underline cursor-pointer">{mt.official}</button>
            )}
          </div>
        )}
        {raw === "error" ? <p className="text-ink-2">{r.loadError}</p> : !Array.isArray(raw) ? (
          <p className="text-ink-2" aria-busy="true">{r.loading}</p>
        ) : (
          <div ref={textRef} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} data-testid="reader-text"
            className={cn("space-y-4 rounded-2xl border border-line bg-surface p-5 leading-relaxed [overflow-wrap:anywhere] md:p-8", lang === "ar" ? "text-[17px] leading-loose" : "text-[15.5px]")}>
            {visible.map((p) => {
              const rs = ranges.get(p.i) ?? [];
              const first = firsts.get(p.i) ?? 0;
              const body = <Highlighted text={p.b.x} ranges={rs} first={first} current={current} />;
              const readingCls = reading === p.i ? "rounded-lg bg-[color-mix(in_oklab,var(--accent)_10%,transparent)] ring-1 ring-accent/40" : "";
              if (p.b.t === "h") {
                const lvl = p.b.n ?? 1;
                const Tag = lvl <= 1 ? "h2" : lvl === 2 ? "h3" : "h4";
                return (
                  <Tag key={p.anchor} id={p.anchor} tabIndex={-1} className={cn(readingCls, "scroll-mt-48 text-balance font-semibold tracking-tight outline-none",
                    lvl <= 1 ? "pt-4 text-xl" : lvl === 2 ? "pt-2 text-lg" : "text-base")}>{body}</Tag>
                );
              }
              if (p.b.t === "a") {
                return (
                  <article key={p.anchor} id={p.anchor} tabIndex={-1} data-reading={reading === p.i || undefined} className={cn(readingCls, "group scroll-mt-48 rounded-xl outline-none [content-visibility:auto] [contain-intrinsic-size:auto_6rem] focus-visible:ring-2 focus-visible:ring-accent")} data-testid="reader-article">
                    <header className="mb-1 flex items-center gap-2">
                      <h5 className="text-sm font-semibold text-accent">{t(textDict.articleLabel, { n: p.b.num ?? "" })}</h5>
                      <button type="button" onClick={() => copyLink(p.anchor)} aria-label={`${r.copyLink} ${p.b.num ?? ""}`}
                        className="grid size-7 place-items-center rounded-md text-ink-2 opacity-60 transition-opacity hover:text-accent group-hover:opacity-100 focus-visible:opacity-100 cursor-pointer">
                        <Link2 size={14} aria-hidden />
                      </button>
                      {copied === p.anchor && <span className="text-xs text-ink-2" role="status">{r.copied}</span>}
                    </header>
                    {p.b.note && <p className="mb-1 text-xs italic text-ink-2">({p.b.note})</p>}
                    <p className="whitespace-pre-line text-pretty">{body}</p>
                  </article>
                );
              }
              return <p key={p.anchor} id={p.anchor} data-reading={reading === p.i || undefined} className={cn(readingCls, "whitespace-pre-line text-pretty [content-visibility:auto] [contain-intrinsic-size:auto_3rem]")}>{body}</p>;
            })}
          </div>
        )}
      </div>
    </div>
  );
}
