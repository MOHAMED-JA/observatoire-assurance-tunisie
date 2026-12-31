"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { chercherTermes, chercherTextes, demande, type ArticleVu, type Renvoi, type TermeVu, type TexteVu } from "@/lib/cours/lexique";
import type { Locale } from "@/lib/format";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const LIEN = "inline-flex min-h-11 items-center text-[15px] text-accent underline underline-offset-4";

export const Renvois = ({ ou, locale }: { ou: Renvoi[]; locale: Locale }) => (
  <p className="flex flex-wrap gap-x-5" lang="fr" dir="ltr">{ou.map((o) => <a key={o.lien} href={`${BASE}/${locale}/${PATHS.learn}cours/${o.lien}`} className={LIEN}><span>{o.n} {o.titre}</span></a>)}</p>
);

/** Un terme : ses trois noms, sa définition dans le livre, et les sections qui en parlent. */
export const Terme = ({ x, locale }: { x: TermeVu; locale: Locale }) => (
  <li id={x.id} className="scroll-mt-24 py-4" dir="ltr">
    <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
      <b lang="fr" className="text-lg font-semibold leading-snug">{x.fr}</b>
      <span lang="en" className="text-base text-ink-2">{x.en}</span>
      <span lang="ar" dir="rtl" className="text-base text-ink-2">{x.ar}{x.usage && " •"}</span>
    </p>
    {x.def && <p lang="fr" className="mt-1 max-w-[70ch] text-base leading-relaxed">{x.def}</p>}
    <Renvois ou={x.ou} locale={locale} />
  </li>
);

export function Articles({ xs, locale }: { xs: ArticleVu[]; locale: Locale }) {
  const t = getCoursDict(locale);
  return (
    <ul className="divide-y divide-line">
      {xs.map((a) => (
        <li key={a.n} className="grid gap-x-5 py-1 sm:grid-cols-[9rem_1fr]" dir="ltr">
          {a.page ? <a href={`${BASE}/${locale}/${a.page}`} className="inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4"><span dir="auto">{t.article.replace("{n}", a.n)}</span></a> : <span dir="auto" className="inline-flex min-h-11 items-center font-semibold">{t.article.replace("{n}", a.n)}</span>}
          <Renvois ou={a.ou} locale={locale} />
        </li>
      ))}
    </ul>
  );
}

/** Lexique et index des textes de loi : un seul champ pour les deux. */
export function LexiqueCours({ termes, textes, locale }: { termes: TermeVu[]; textes: TexteVu[]; locale: Locale }) {
  const t = getCoursDict(locale);
  const [q, setQ] = useState(""), [ouverts, setOuverts] = useState<readonly string[]>([]);
  const champ = useRef<HTMLInputElement>(null);
  const tard = useDeferredValue(q.trim());
  const r = useMemo(() => (tard.length >= 2 ? { termes: demande(tard).article ? [] : chercherTermes(termes, tard), textes: chercherTextes(textes, tard) } : null), [tard, termes, textes]);
  // une adresse qui finit par « #texte-ca » ouvre ce texte
  useEffect(() => {
    const aller = () => { const id = location.hash.slice(1); if (!id.startsWith("texte-")) return; setQ(""); setOuverts((o) => [...new Set([...o, id.slice(6)])]); requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()); };
    aller();
    window.addEventListener("hashchange", aller);
    return () => window.removeEventListener("hashchange", aller);
  }, []);
  const lettres = useMemo(() => {
    const out = new Map<string, TermeVu[]>();
    for (const x of r ? r.termes : termes) { const l = r ? "" : x.fr.normalize("NFD")[0]!.toUpperCase(); out.set(l, [...(out.get(l) ?? []), x]); }
    return [...out];
  }, [r, termes]);
  const vus = r ? r.textes : textes, n = r ? r.termes.length + r.textes.length : 0;
  const basculer = (id: string, x: boolean) => setOuverts((o) => (x === o.includes(id) ? o : x ? [...o, id] : o.filter((y) => y !== id)));

  return (
    <div data-sans-mots data-testid="cours-lexique">
      <form role="search" onSubmit={(e) => { e.preventDefault(); champ.current?.blur(); }} className="rounded-xl border border-line bg-surface p-4">
        <label htmlFor="cours-lexique-q" className="block text-base font-semibold">{t.lexiqueChercher}</label>
        <div className="relative mt-2">
          <Search size={18} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" />
          <input ref={champ} id="cours-lexique-q" type="text" enterKeyHint="search" autoComplete="off" value={q} placeholder={t.lexiqueExemple} onChange={(e) => setQ(e.target.value)}
            className="h-12 w-full rounded-lg border border-line bg-surface ps-10 pe-12 text-base text-ink placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
          {q && <button type="button" aria-label={t.effacer} onClick={() => { setQ(""); champ.current?.focus(); }} className="absolute end-1 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:text-ink"><X size={18} aria-hidden /></button>}
        </div>
        <p aria-live="polite" className="mt-2 text-[15px] text-ink-2" data-testid="lexique-total">{r && (n ? t.lexiqueTrouves.replace("{n}", String(n)) : t.lexiqueAucun)}</p>
        {!r && <p className="flex flex-wrap gap-x-6"><a href="#mots" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{t.mots}</a><a href="#textes" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{t.textes}</a></p>}
      </form>

      {vus.length > 0 && (
        <section aria-labelledby="textes" className="mt-10">
          <h2 id="textes" className="scroll-mt-24 font-display text-2xl font-bold leading-snug tracking-tight">{t.textes}</h2>
          <p className="mt-2 max-w-[70ch] text-base">{t.textesNote}</p>
          <div className="mt-4 divide-y divide-line border-y border-line">
            {vus.map((x) => (
              <details key={x.id} id={`texte-${x.id}`} open={r ? vus.length <= 6 : ouverts.includes(x.id)} onToggle={(e) => { if (!r) basculer(x.id, e.currentTarget.open); }} className="group scroll-mt-24">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden" dir="ltr">
                  <h3 lang="fr" className="flex-1 font-display text-lg font-semibold leading-snug">{x.nom}</h3>
                  {x.articles.length > 0 && <span className="text-[15px] tabular-nums text-ink-2">{x.articles.length}</span>}
                  <ChevronDown size={20} aria-hidden className="shrink-0 text-ink-2 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
                </summary>
                <div className="pb-4">
                  {x.page && <a href={`${BASE}/${locale}/${x.page}`} className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{t.lireTexte}</a>}
                  <Articles xs={x.articles} locale={locale} />
                  {x.ou.length > 0 && <div className="mt-2">{x.articles.length > 0 && <p className="text-[15px] text-ink-2">{t.texteEntier}</p>}<Renvois ou={x.ou} locale={locale} /></div>}
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {lettres.length > 0 && (
        <section aria-labelledby="mots" className="mt-12">
          <h2 id="mots" className="scroll-mt-24 font-display text-2xl font-bold leading-snug tracking-tight">{t.mots}</h2>
          {!r && <p className="mt-2 max-w-[70ch] text-base">{t.usage}</p>}
          {!r && <nav aria-label={t.mots} className="mt-3 flex flex-wrap gap-1" dir="ltr">{lettres.map(([l]) => <a key={l} href={`#lettre-${l}`} className="inline-flex size-11 items-center justify-center rounded-lg border border-line font-semibold text-accent hover:bg-surface-2">{l}</a>)}</nav>}
          {lettres.map(([l, xs]) => (
            <div key={l} className="mt-6 [content-visibility:auto] [contain-intrinsic-size:auto_1200px]">
              {l && <h3 id={`lettre-${l}`} dir="ltr" className="scroll-mt-24 border-b border-line pb-1 font-display text-xl font-bold">{l}</h3>}
              <ul className="divide-y divide-line">{xs.map((x) => <Terme key={x.id} x={x} locale={locale} />)}</ul>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
