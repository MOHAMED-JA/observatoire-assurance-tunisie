"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CompanyLogo } from "./company-logo";
import { DuelRows, duelStyle, useDuel } from "./duel-board";
import { PrintButton } from "./print-button";
import type { Benchmark } from "@/lib/benchmark";
import { buildDuel, duelSources, verdict } from "@/lib/duel";
import { colon, fmtDate, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getDuelDict } from "@/lib/i18n-duel";
import { fill } from "@/lib/i18n-plus";
import { PATHS, localeHref } from "@/lib/nav";

/** Feuille A4 du duel : mêmes chiffres que la page, sur une seule page, à enregistrer en PDF depuis le navigateur. */
export function DuelSheet({ locale, data: bm, site, generated }: { locale: SiteLocale; data: Benchmark; site: string; generated: string }) {
  const t = getDuelDict(locale);
  const d = getDict(locale);
  const { a, b, year } = useDuel(bm);
  const duel = useMemo(() => (year === null ? null : buildDuel(bm, a, b, year)), [bm, a, b, year]);
  const [query, setQuery] = useState("");
  useEffect(() => { setQuery(window.location.search); }, []);
  const h = "mb-1 font-display text-[11px] font-semibold uppercase tracking-wide text-accent rtl:tracking-normal";
  return (
    <>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
        <Link href={`${localeHref(locale, PATHS.duel)}${query}`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline"><ArrowLeft size={14} className="rtl:rotate-180" aria-hidden />{t.duel.back}</Link>
        <PrintButton label={t.duel.print} />
        <p className="w-full text-xs text-ink-2">{t.duel.printNote}</p>
      </div>
      {!duel || year === null ? <p>{t.duel.noYear}</p> : (
        <div className="fiche-wrap overflow-x-auto pb-2" tabIndex={0} role="region" aria-label={fill(t.duel.sheet, { a: a.nom, b: b.nom, y: year })}>
          <article className="fiche duel-scope mx-auto" style={duelStyle(a, b)} data-testid="duel-sheet">
            <header className="mb-3 items-center justify-between gap-4 border-b border-line pb-3">
              <h1 className="font-display text-lg font-semibold leading-tight">{fill(t.duel.sheet, { a: a.nom, b: b.nom, y: year })}</h1>
              <p className="shrink-0 text-end text-[10px] text-ink-2">{d.site}</p>
            </header>
            <div className="mb-2 grid grid-cols-2 gap-3">
              {([["a", a], ["b", b]] as const).map(([side, e]) => (
                <div key={side} className="flex items-center gap-3 rounded-lg border-2 px-3 py-2" style={{ borderColor: `var(--duel-${side})` }}>
                  <CompanyLogo nom={e.nom} cle={e.cle} logo={e.logo} size="sm" />
                  <span className="min-w-0 flex-1 text-[12px] font-semibold leading-tight">{e.nom}</span>
                  <span className="text-center"><span className="block font-display text-xl font-semibold tabular leading-none">{duel.score[side]}</span><span className="text-[9px] text-ink-2">{t.duel.count}</span></span>
                </div>
              ))}
            </div>
            <p className="mb-3 text-center text-[13px] font-semibold">{verdict(duel, a, b, t)}</p>
            <div className="grid grid-cols-2 gap-x-6 gap-y-3">
              {duel.themes.map((x) => <section key={x.id}><h2 className={h}>{t.duel.themes[x.id]}</h2><DuelRows rows={x.rows} a={a} b={b} locale={locale} t={t} compact /></section>)}
            </div>
            <section className="mt-3"><h2 className={h}>{t.duel.branches}</h2><DuelRows rows={duel.branches} a={a} b={b} locale={locale} t={t} compact strip /></section>
            {a.categorie !== b.categorie && a.type === "societe" && b.type === "societe" && (
              <p className="mt-2 text-[10px]">{fill(t.duel.categories, { a: `${a.nom} : ${t.duel.cat[a.categorie] ?? a.categorie}`, b: `${b.nom} : ${t.duel.cat[b.categorie] ?? b.categorie}` })}</p>
            )}
            <footer className="mt-3 border-t border-line pt-2 text-[9.5px] leading-snug text-ink-2">
              <p>{t.duel.rule}</p>
              <p className="mt-1">{t.duel.sources}{colon(locale)} {duelSources(bm, [a, b], duel.themes.flatMap((x) => x.rows.map((r) => r.ind)), year).map((s) => `${s.nom} (${s.noms.join(", ")})`).filter((x, i, l) => l.indexOf(x) === i).join(" · ")}. {fill(t.duel.generated, { d: fmtDate(generated, locale) ?? "" })}. <span dir="ltr">{site}</span></p>
            </footer>
          </article>
        </div>
      )}
    </>
  );
}
