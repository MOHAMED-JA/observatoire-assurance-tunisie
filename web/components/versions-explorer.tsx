"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, FileText, RotateCcw, Search } from "lucide-react";
import { sourceLabel } from "./source-note";
import { Card } from "./ui/card";
import { Select } from "./ui/select";
import { colon, fmtDate, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getVersionsDict } from "@/lib/i18n-versions";
import { oneOf, useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";
import {
  comparisonId, condense, countStatuts, filterArticles, STATUTS, versionLabel,
  type ComparedArticle, type RegComparison, type Segment, type Statut, type VersionRef,
} from "@/lib/versions";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PAGE = 20;

/** Texte à comparer, préparé par la page : intitulé, adresse du lecteur et repère de chaque article. */
export interface ComparisonItem { comparison: RegComparison; title: string; titleLang: "fr" | "ar"; reader: string; anchors: Record<number, string> }

const STATUT_CLASS: Record<Statut, string> = {
  modifie: "border-warning/40 bg-warning/25 text-ink",
  abroge: "border-critical/40 bg-critical/10 text-ink",
  absent: "border-critical/40 bg-critical/10 text-ink",
  ajoute: "border-good/30 bg-good/12 text-ink",
  apres_fin: "border-good/30 bg-good/12 text-ink",
  graphie: "border-line bg-surface-2 text-ink-2",
  non_repere: "border-line bg-surface-2 text-ink-2",
  identique: "border-line bg-surface-2 text-ink-2",
};

/** Passage supprimé (barré) ou ajouté (souligné) : la couleur n'est jamais le seul signe, et le lecteur d'écran l'annonce. */
function Part({ part, locale }: { part: Segment | "gap"; locale: Locale }) {
  const v = getVersionsDict(locale);
  if (part === "gap") return <span className="text-ink-2" title={v.gap}><span aria-hidden>[…]</span><span className="sr-only">({v.gap})</span> </span>;
  const [sign, text] = part;
  if (sign === 0) return <>{text} </>;
  const label = <span className="sr-only" lang={locale}>{sign < 0 ? v.removed : v.added} </span>;
  const cls = "box-decoration-clone rounded px-1 py-0.5 decoration-1 text-ink";
  return (
    <>
      {sign < 0
        ? <del className={cn(cls, "bg-critical/15 line-through decoration-critical-ink")}>{label}{text}</del>
        : <ins className={cn(cls, "bg-good/20 underline decoration-good-ink underline-offset-4")}>{label}{text}</ins>}{" "}
    </>
  );
}

function Article({ a, item, locale }: { a: ComparedArticle; item: ComparisonItem; locale: Locale }) {
  const v = getVersionsDict(locale);
  const r = getDict(locale).regulation;
  const [full, setFull] = useState(false);
  const { segments, cut } = useMemo(() => condense(a.segments), [a]);
  const lang = item.comparison.langue;
  // un article entier propre à une version : le texte seul, sans le souligner ni le barrer d'un bout à l'autre
  const whole = a.statut === "ajoute" || a.statut === "apres_fin" || a.statut === "absent";
  const anchor = a.bloc === null ? undefined : item.anchors[a.bloc];
  return (
    <li id={`v-${a.num.replace(/\s+/g, "-")}`} data-testid="version-article" data-num={a.num} data-statut={a.statut}
      className="rounded-2xl border border-line bg-surface p-5 shadow-panel [content-visibility:auto] [contain-intrinsic-size:auto_14rem]">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold">{t(v.article, { n: a.num })}</h2>
        <span className={cn("rounded-full border px-2 py-0.5 text-xs font-medium", STATUT_CLASS[a.statut])}>{v.statutOne[a.statut]}</span>
      </div>
      <p lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} data-testid="version-text"
        className={cn("mt-3 max-w-[85ch] whitespace-pre-line text-[0.95rem]", lang === "ar" ? "leading-loose" : "leading-relaxed")}>
        {whole ? a.segments.map((s) => s[1]).join(" ") : (full ? a.segments : segments).map((p, i) => <Part key={i} part={p} locale={locale} />)}
      </p>
      {cut && !whole && (
        <button type="button" onClick={() => setFull(!full)} aria-expanded={full} className="mt-1 min-h-11 text-sm text-accent underline underline-offset-2 cursor-pointer">
          {full ? v.short : v.full}
        </button>
      )}
      {!!a.actes?.length && (
        <p className="mt-2 text-sm" data-testid="version-acts">
          <span className="text-ink-2">{v.acts} </span>
          {a.actes.map((x) => t(r.amendment, { type: r.types[x.type] ?? r.types.autre!, num: x.numero, y: x.annee })).join(locale === "ar" ? "، " : ", ")}
        </p>
      )}
      {!!a.mentions?.length && (
        <details className="mt-2 text-sm">
          <summary className="min-h-8 cursor-pointer py-1 text-ink-2">{v.mentions} ({a.mentions.length})</summary>
          <ul lang={lang} dir={lang === "ar" ? "rtl" : "ltr"} className="list-disc space-y-1 ps-5 leading-relaxed">
            {a.mentions.map((m) => <li key={m}>{m}</li>)}
          </ul>
        </details>
      )}
      {anchor && (
        <p className="mt-2 text-sm">
          <Link href={`${item.reader}#${anchor}`} className="inline-flex min-h-8 items-center gap-1 text-accent underline underline-offset-2" data-testid="version-read">
            <BookOpen size={14} aria-hidden />{t(v.read, { n: a.num })}
          </Link>
        </p>
      )}
    </li>
  );
}

function VersionCard({ label, version, locale }: { label: string; version: VersionRef; locale: Locale }) {
  const v = getVersionsDict(locale);
  return (
    <Card className="space-y-1 p-4 text-sm">
      <h2 className="font-semibold">{label}</h2>
      {version.annee && <p>{t(v.integrated, { y: version.annee })}</p>}
      <p className="text-ink-2">{sourceLabel(version.source_id, locale)}</p>
      <p className="text-ink-2">{version.remplacee_le ? t(v.replaced, { date: fmtDate(version.remplacee_le, locale) ?? "" }) : t(v.readOn, { date: fmtDate(version.lue_le, locale) ?? "" })}</p>
      {!version.remplacee_le && (
        <a href={version.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-8 items-center gap-1 text-accent underline underline-offset-2">
          <FileText size={14} aria-hidden />{v.open}
        </a>
      )}
    </Card>
  );
}

export function VersionsExplorer({ items, locale }: { items: ComparisonItem[]; locale: Locale }) {
  const v = getVersionsDict(locale);
  const r = getDict(locale).regulation;
  const ids = items.map((i) => comparisonId(i.comparison));
  const [id, setId] = useUrlState<string>("texte", ids[0]!, oneOf(ids));
  const [statut, setStatut] = useUrlState<Statut | "tous">("statut", "modifie", oneOf([...STATUTS, "tous"]));
  const [q, setQ] = useUrlState<string>("q", "", (x) => x);
  const [actes, setActes] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [loaded, setLoaded] = useState<{ id: string; articles: ComparedArticle[] | null } | null>(null);
  const item = items[ids.indexOf(id)]!;
  const file = item.comparison.fichier;

  useEffect(() => {
    let live = true;
    fetch(`${BASE}/${file}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((j: { articles: ComparedArticle[] }) => { if (live) setLoaded({ id, articles: j.articles }); })
      .catch(() => { if (live) setLoaded({ id, articles: null }); });
    return () => { live = false; };
  }, [id, file]);

  const articles = loaded?.id === id ? loaded.articles : undefined;
  const counts = useMemo(() => (articles ? countStatuts(articles) : item.comparison.statuts), [articles, item]);
  const shown = useMemo(() => filterArticles(articles ?? [], { statut, q, actes }), [articles, statut, q, actes]);
  const change = <T,>(set: (x: T) => void) => (x: T) => { set(x); setLimit(PAGE); };
  const reset = () => { setStatut("tous"); setQ(""); setActes(false); setLimit(PAGE); };
  const c = item.comparison;

  return (
    <div className="space-y-5" data-testid="versions">
      <Select id="v-texte" label={v.pick} value={id} onChange={(e) => change(setId)(e.target.value)} data-testid="version-pick" className="h-11">
        {items.map((i, k) => (
          <option key={ids[k]} value={ids[k]} lang={i.titleLang}>
            {t(v.option, { title: i.title, lang: r[i.comparison.langue], a: versionLabel(i.comparison.ancienne, locale), b: versionLabel(i.comparison.recente, locale) })}
          </option>
        ))}
      </Select>

      <div className="grid gap-4 sm:grid-cols-2">
        <VersionCard label={v.older} version={c.ancienne} locale={locale} />
        <VersionCard label={v.newer} version={c.recente} locale={locale} />
      </div>

      <div role="group" aria-label={v.statut} className="flex flex-wrap gap-2" data-testid="version-statuts">
        {(["tous", ...STATUTS] as const).filter((s) => s === "tous" || counts[s]).map((s) => (
          <button key={s} type="button" aria-pressed={statut === s} onClick={() => change(setStatut)(s)} data-statut={s}
            className={cn("inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm cursor-pointer transition-colors",
              statut === s ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface hover:border-accent")}>
            {s === "tous" ? v.all : v.statuts[s]}<span className="tabular-nums">{s === "tous" ? c.nb_articles : counts[s]}</span>
          </button>
        ))}
      </div>
      {statut !== "tous" && <p className="text-sm text-ink-2" data-testid="version-help">{v.statutHelp[statut]}</p>}

      <div className="flex flex-wrap items-end gap-3">
        <label className="relative block min-w-56 flex-1">
          <span className="mb-1 block text-xs font-medium text-ink-2">{v.search}</span>
          <Search size={16} className="pointer-events-none absolute start-3 bottom-3.5 text-ink-2" aria-hidden />
          <input type="search" value={q} onChange={(e) => change(setQ)(e.target.value)} placeholder={v.searchPh} data-testid="version-search"
            className="h-11 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm shadow-xs outline-none transition-colors placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
        </label>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={actes} onChange={(e) => change(setActes)(e.target.checked)} data-testid="version-only-acts" className="size-4 accent-[var(--accent)]" />
          {v.onlyActs}
        </label>
      </div>

      <p className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-2" data-testid="version-legend">
        <span className="sr-only">{v.legend}{colon(locale)}{" "}</span>
        <span><del className="rounded bg-critical/15 px-1 text-ink line-through decoration-critical-ink">abc</del> {v.legendDel}</span>
        <span><ins className="rounded bg-good/20 px-1 text-ink underline decoration-good-ink underline-offset-4">abc</ins> {v.legendIns}</span>
      </p>

      {articles === undefined ? <p className="text-sm text-ink-2" role="status">{v.loading}</p>
        : articles === null ? <Card><p role="alert">{v.error}</p></Card> : (
          <>
            <p className="text-sm text-ink-2" aria-live="polite" data-testid="version-count">{t(v.results, { n: shown.length })}</p>
            {!shown.length && (
              <Card className="flex flex-wrap items-center gap-4">
                <p>{v.none}</p>
                <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-1.5 text-sm text-accent underline underline-offset-2 cursor-pointer">
                  <RotateCcw size={14} aria-hidden />{v.reset}
                </button>
              </Card>
            )}
            <ol className="space-y-4">
              {shown.slice(0, limit).map((a) => <Article key={`${id}-${a.num}`} a={a} item={item} locale={locale} />)}
            </ol>
            {shown.length > limit && (
              <button type="button" onClick={() => setLimit(limit + PAGE)} data-testid="version-more"
                className="min-h-11 rounded-full border border-line bg-surface px-5 text-sm hover:border-accent cursor-pointer">
                {t(v.more, { n: Math.min(PAGE, shown.length - limit) })}
              </button>
            )}
          </>
        )}
    </div>
  );
}
