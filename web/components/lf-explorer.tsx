"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, FileText, RotateCcw, Search } from "lucide-react";
import { Badge } from "./ui/badge";
import { Card } from "./ui/card";
import { Select } from "./ui/select";
import { colon, pctSign, fmtNumber, type Locale } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLfDict } from "@/lib/i18n-lf";
import {
  LF_NO_FILTER, LF_STATUTS, comparisonRows, counterpart, countByStatut, filterRows, followUpOf, withoutFollowUp,
  type LfArticle, type LfFilter, type LfLoi, type LfStatut, type LoisFinances,
} from "@/lib/lois-finances";
import { PATHS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { trLabel } from "@/lib/data-labels";

const STATUT_CLASS: Record<LfStatut, string> = {
  proche: "border-good/30 bg-good/12 text-good-ink",
  voisin: "border-accent/30 bg-accent/10 text-ink",
  meme_disposition: "border-warning/40 bg-warning/25 text-ink",
  nouveau: "border-line bg-surface-2 text-ink-2",
};

function StatutBadge({ statut, locale, short }: { statut: LfStatut; locale: Locale; short?: boolean }) {
  const L = getLfDict(locale);
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap", STATUT_CLASS[statut])}
      data-statut={statut}>
      {(short ? L.statutsShort : L.statuts)[statut]}
    </span>
  );
}

const dirOf = (langue: string) => (langue === "ar" ? "rtl" : "ltr");

/** Texte officiel, dans le sens de lecture de sa langue quelle que soit celle de la page. */
function OfficialText({ text, langue = "ar", className }: { text: string; langue?: string; className?: string }) {
  return <p lang={langue} dir={dirOf(langue)} className={cn("text-[0.95rem] whitespace-pre-line", langue === "ar" ? "leading-loose" : "leading-relaxed", className)}>{text}</p>;
}

function ArticleHead({ a, locale, annee, langue = "ar" }: { a: LfArticle; locale: Locale; annee: number; langue?: string }) {
  const L = getLfDict(locale);
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="font-semibold">{t(L.article, { n: a.n })}</span>
      <span className="text-xs text-ink-2">{t(L.law, { y: annee })}</span>
      {a.titre ? <span lang={langue} dir={dirOf(langue)} className="text-sm text-ink">{a.titre}</span>
        : <span className="text-sm text-ink-2">{L.untitled}</span>}
    </div>
  );
}

function Categories({ a, data, locale }: { a: LfArticle; data: LoisFinances; locale: Locale }) {
  if (!a.assurance.length) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {a.assurance.map((c) => <Badge key={c} variant="outline">{data.categories[c] ? trLabel(data.categories[c], locale) : c}</Badge>)}
    </span>
  );
}

function Targets({ a, locale }: { a: LfArticle; locale: Locale }) {
  const L = getLfDict(locale);
  if (!a.cibles.length) return null;
  return (
    <p className="text-xs text-ink-2">
      <span className="font-medium">{L.targets}{colon(locale)}{" "}</span>
      <span lang="fr">{a.cibles.map((c) => c.fr).join(" · ")}</span>
    </p>
  );
}

function InsuranceArticles({ data, loi, locale }: { data: LoisFinances; loi: LfLoi; locale: Locale }) {
  const L = getLfDict(locale);
  const arts = loi.articles.filter((a) => a.assurance.length > 0);
  const c = data.comparaison;
  if (!arts.length) return <Card><p className="text-ink-2" data-testid="lf-none">{L.noneForLaw}</p></Card>;
  return (
    <ol className="space-y-4" data-testid="lf-assurance-list">
      {arts.map((a) => {
        const back = counterpart(data, loi.annee, a.n);
        const fwd = followUpOf(data, loi.annee, a.n);
        return (
          <li key={a.n}>
            <Card className="space-y-3 p-5" data-testid={`lf-art-${loi.annee}-${a.n}`}>
              <ArticleHead a={a} locale={locale} annee={loi.annee} langue={loi.langue} />
              {a.partie && <p lang={loi.langue} dir={dirOf(loi.langue)} className="text-xs text-ink-2">{a.partie}</p>}
              <Categories a={a} data={data} locale={locale} />
              <OfficialText text={a.texte} langue={loi.langue} />
              <Targets a={a} locale={locale} />
              {back && c && (
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm" data-testid={`lf-back-${a.n}`}>
                  <span className="text-ink-2">{t(L.inPrevious, { y: c.precedente })}{colon(locale)}</span>
                  {back.ancien ? (
                    <><StatutBadge statut={back.ligne.statut} locale={locale} /><span>{t(L.article, { n: back.ancien.n })}</span></>
                  ) : <span className="text-ink-2">{t(L.noCounterpart, { y: c.precedente })}</span>}
                </div>
              )}
              {c && c.precedente === loi.annee && (
                <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-sm" data-testid={`lf-fwd-${a.n}`}>
                  <span className="text-ink-2">{t(L.inNext, { y: c.recente })}{colon(locale)}</span>
                  {fwd ? <><StatutBadge statut={fwd.statut} locale={locale} /><span>{t(L.article, { n: fwd.n })}</span></>
                    : <span className="text-ink-2">{t(L.noCounterpart, { y: c.recente })}</span>}
                </div>
              )}
            </Card>
          </li>
        );
      })}
    </ol>
  );
}

function Comparison({ data, locale }: { data: LoisFinances; locale: Locale }) {
  const L = getLfDict(locale);
  const c = data.comparaison!;
  const rows = useMemo(() => comparisonRows(data), [data]);
  const [f, setF] = useState<LfFilter>(LF_NO_FILTER);
  const shown = useMemo(() => filterRows(rows, f), [rows, f]);
  const counts = useMemo(() => countByStatut(rows), [rows]);
  const set = (patch: Partial<LfFilter>) => setF((cur) => ({ ...cur, ...patch }));
  const active = JSON.stringify(f) !== JSON.stringify(LF_NO_FILTER);
  return (
    <div className="space-y-4" data-testid="lf-compare">
      <div className="flex flex-wrap items-end gap-3">
        <label className="relative block min-w-56 flex-1">
          <span className="mb-1 block text-xs font-medium text-ink-2">{L.search}</span>
          <Search size={16} className="pointer-events-none absolute start-3 bottom-3.5 text-ink-2" aria-hidden />
          <input type="search" value={f.q} onChange={(e) => set({ q: e.target.value })} placeholder={L.searchPh} data-testid="lf-search"
            className="h-11 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm shadow-xs outline-none transition-colors placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
        </label>
        <Select id="lf-statut" label={L.statut} value={f.statut} onChange={(e) => set({ statut: e.target.value as LfFilter["statut"] })} data-testid="lf-statut">
          <option value="tous">{L.statuts.tous} ({rows.length})</option>
          {LF_STATUTS.map((s) => <option key={s} value={s}>{L.statuts[s]} ({counts[s]})</option>)}
        </Select>
        <label className="flex h-11 cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={f.assurance} onChange={(e) => set({ assurance: e.target.checked })} data-testid="lf-only-insurance"
            className="size-4 accent-[var(--accent)]" />
          {L.onlyInsurance}
        </label>
        {active && (
          <button type="button" onClick={() => setF(LF_NO_FILTER)} className="inline-flex h-11 items-center gap-1.5 text-sm text-accent hover:underline cursor-pointer">
            <RotateCcw size={14} aria-hidden />{L.reset}
          </button>
        )}
      </div>
      <p className="text-sm text-ink-2" aria-live="polite" data-testid="lf-count">{t(L.results, { n: shown.length })}</p>
      {!shown.length ? <Card><p className="text-ink-2">{L.noResult}</p></Card> : (
        <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-panel" data-testid="lf-compare-list">
          {shown.map(({ ligne, recent, ancien }) => (
            <li key={ligne.n} className="p-4" data-testid={`lf-row-${ligne.n}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
                <span className="tabular font-semibold">{t(L.colRecent, { y: c.recente })} · {recent.n}</span>
                <StatutBadge statut={ligne.statut} locale={locale} />
                {ancien && <span className="tabular text-ink-2">{t(L.colOld, { y: c.precedente })} · {ancien.n}</span>}
                {ligne.score !== null && (
                  <span className="tabular text-xs text-ink-2">{L.similarity}{colon(locale)} {fmtNumber(ligne.score * 100, locale, 0)}{pctSign(locale)}</span>
                )}
                {ligne.chiffres_differents && (
                  <span className="inline-flex items-center rounded-full border border-warning/40 bg-warning/25 px-2 py-0.5 text-xs font-medium text-ink"
                    title={L.numbersHint} data-testid="lf-numbers">{L.numbers}</span>
                )}
              </div>
              <details className="group mt-2">
                <summary className="cursor-pointer list-none">
                  <span lang="ar" dir="rtl" className="block text-sm">{recent.titre || recent.texte.slice(0, 110) + (recent.texte.length > 110 ? "…" : "")}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-1">
                    <Categories a={recent} data={data} locale={locale} />
                    <span className="text-xs text-accent group-open:hidden">{L.showTexts}</span>
                  </span>
                </summary>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  <div className="min-w-0 rounded-xl border border-line p-3">
                    <ArticleHead a={recent} locale={locale} annee={c.recente} />
                    <OfficialText text={recent.texte} className="mt-2" />
                    <Targets a={recent} locale={locale} />
                  </div>
                  <div className="min-w-0 rounded-xl border border-line p-3">
                    {ancien ? (
                      <>
                        <ArticleHead a={ancien} locale={locale} annee={c.precedente} />
                        <OfficialText text={ancien.texte} className="mt-2" />
                        <Targets a={ancien} locale={locale} />
                      </>
                    ) : <p className="text-sm text-ink-2">{t(L.noCounterpart, { y: c.precedente })}</p>}
                  </div>
                </div>
                {ligne.cibles_communes.length > 0 && (
                  <p className="mt-2 text-xs text-ink-2">
                    {t(L.sharedTargets, { list: "" })}<span lang="fr">{recent.cibles.filter((x) => ligne.cibles_communes.includes(x.cle)).map((x) => x.fr).join(" · ")}</span>
                  </p>
                )}
              </details>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function LfExplorer({ data, locale }: { data: LoisFinances; locale: Locale }) {
  const L = getLfDict(locale);
  const years = data.lois.map((l) => String(l.annee));
  const [year, setYear] = useState(years[0] ?? "");
  const loi = data.lois.find((l) => String(l.annee) === year) ?? data.lois[0]!;
  const dropped = useMemo(() => withoutFollowUp(data), [data]);
  const c = data.comparaison;
  const regHref = (slug: string) => `/${locale}/${PATHS.regulation}${slug}/`;
  return (
    <div className="space-y-12">
      <section aria-labelledby="lf-assurance" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-3xl">
            <h2 id="lf-assurance" className="text-lg font-semibold tracking-tight">{L.assuranceTitle}</h2>
            <p className="mt-1 text-sm text-ink-2">{L.assuranceSub}</p>
          </div>
          {years.length > 1 && (
            <Select id="lf-year" label={L.year} value={year} onChange={(e) => setYear(e.target.value)} data-testid="lf-year">
              {years.map((y) => <option key={y} value={y}>{y}</option>)}
            </Select>
          )}
        </div>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          {loi.slug && (
            <Link href={regHref(loi.slug)} className="inline-flex items-center gap-1.5 text-accent hover:underline" data-testid="lf-reader-link">
              <BookOpen size={15} aria-hidden />{L.readFull}
            </Link>
          )}
          <a href={loi.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 text-accent hover:underline">
            <FileText size={15} aria-hidden />{loi.source_id === "jort_lapresse" ? L.pressPdf : L.pdf}
          </a>
          <span className="text-xs text-ink-2" data-testid="lf-source-note">{loi.source_id === "jort_lapresse" ? L.pressNote : loi.langue === "fr" ? L.frenchOnly : L.arabicOnly}</span>
        </p>
        <InsuranceArticles data={data} loi={loi} locale={locale} />
      </section>

      {c && (
        <section aria-labelledby="lf-cmp" className="space-y-3">
          <h2 id="lf-cmp" className="text-lg font-semibold tracking-tight">{t(L.compareTitle, { a: c.recente, b: c.precedente })}</h2>
          <p className="max-w-3xl text-sm text-ink-2">{t(L.compareSub, { a: c.recente, b: c.precedente })}</p>
          <Comparison data={data} locale={locale} />
        </section>
      )}

      {c && dropped.length > 0 && (
        <section aria-labelledby="lf-dropped" className="space-y-3">
          <details className="group rounded-2xl border border-line bg-surface p-5 shadow-panel" data-testid="lf-dropped">
            <summary className="cursor-pointer">
              <h2 id="lf-dropped" className="inline text-base font-semibold tracking-tight">
                {t(L.dropped, { a: c.recente, b: c.precedente, n: dropped.length })}
              </h2>
            </summary>
            <p className="mt-2 max-w-3xl text-sm text-ink-2">{L.droppedSub}</p>
            <ul className="mt-4 space-y-2">
              {dropped.map((a) => (
                <li key={a.n} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line pt-2 text-sm">
                  <span className="tabular font-medium">{t(L.article, { n: a.n })}</span>
                  <span lang="ar" dir="rtl">{a.titre || a.texte.slice(0, 120) + (a.texte.length > 120 ? "…" : "")}</span>
                  <Categories a={a} data={data} locale={locale} />
                </li>
              ))}
            </ul>
          </details>
        </section>
      )}

      <section aria-labelledby="lf-method">
        <h2 id="lf-method" className="text-base font-semibold tracking-tight">{L.method}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          {t(L.methodText, { p: fmtNumber(data.methode.seuil_proche * 100, locale, 0) ?? "", v: fmtNumber(data.methode.seuil_voisin * 100, locale, 0) ?? "" })}
        </p>
      </section>
    </div>
  );
}
