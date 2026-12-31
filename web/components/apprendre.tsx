"use client";

import { Pager } from "./ui/pager";
import Link from "next/link";
import { CheckCircle2, ExternalLink, RefreshCw, Search, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { chercher, juste, lireNombre, serie, type Donnee, type Question, type Source, type Terme, type Text } from "@/lib/apprendre";
import { colon, pctSign, numberFormat, type Locale } from "@/lib/format";
import { getApprendreDict, nbTermes, remplir } from "@/lib/i18n-apprendre";
import { PATHS } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { unitLabel } from "@/lib/data-labels";

export interface Exemple { texte: string; src: Source | null; interne?: { href: string; label: string } }

function SourceLinks({ src, locale }: { src: Source[]; locale: Locale }) {
  const t = getApprendreDict(locale);
  if (!src.length) return null;
  return (
    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-2">
      <span>{t.source}{colon(locale)}</span>
      {src.slice(0, 3).map((s) => {
        const nom = decodeURIComponent(s.url.split("/").pop() ?? s.url);
        return (
          <a key={`${s.url}:${s.page}`} href={s.page ? `${s.url}#page=${s.page}` : s.url} target="_blank" rel="noopener"
            className="inline-flex items-center gap-1 font-medium text-accent hover:underline" data-testid="ap-source">
            <span dir="ltr">{nom}</span>{s.page ? <span>({remplir(t.page, { p: s.page })})</span> : null}<ExternalLink size={12} aria-hidden />
          </a>
        );
      })}
    </p>
  );
}

/** Termes par page. */
const PAGE = 8;

export function Glossaire({ termes, exemples, nav, locale }:
  { termes: Terme[]; exemples: Record<string, Exemple>; nav: Record<string, string>; locale: Locale }) {
  const t = getApprendreDict(locale);
  const [q, setQ] = useState("");
  const liste = useMemo(() => chercher(termes, q, locale), [termes, q, locale]);
  const parId = useMemo(() => new Map(termes.map((x) => [x.id, x])), [termes]);
  const tx = (x: Text) => x[locale];
  const [page, setPage] = useState(0);
  // un lien vers un terme (#terme-…) ouvre la page du glossaire où il se trouve
  useEffect(() => {
    const open = () => {
      const tous = chercher(termes, "", locale), i = tous.findIndex((x) => `terme-${x.id}` === decodeURIComponent(window.location.hash.slice(1)));
      if (i >= 0) { setPage(Math.floor(i / PAGE)); window.setTimeout(() => document.getElementById(`terme-${tous[i]!.id}`)?.scrollIntoView(), 60); }
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, [termes, locale]);
  return (
    <section id="ap-top" aria-labelledby="ap-glossaire" className="scroll-mt-32 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="ap-glossaire" className="text-xl font-semibold tracking-tight">{t.glossaire}</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">{t.glossaireIntro}</p>
        </div>
        <p className="text-sm text-ink-2" aria-live="polite" data-testid="ap-count">{nbTermes(liste.length, locale)}</p>
      </div>
      <label className="relative block max-w-xl">
        <span className="sr-only">{t.chercher}</span>
        <Search size={16} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" aria-hidden />
        <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={t.chercher} data-testid="ap-search"
          className="h-11 w-full rounded-xl border border-line bg-surface ps-9 pe-3 text-sm shadow-xs outline-none transition-colors placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
      </label>
      {liste.length === 0 ? <p className="text-sm text-ink-2">{t.aucun}</p> : (
        <dl className="grid gap-3 md:grid-cols-2" data-testid="ap-terms" data-sans-mots>
          {liste.map((x, i) => {
            const ex = exemples[x.id];
            return (
              <div key={x.id} id={`terme-${x.id}`} hidden={Math.floor(i / PAGE) !== page} className="scroll-mt-32 rounded-2xl border border-line bg-surface p-4 target:border-accent target:ring-2 target:ring-accent/30" data-testid={`ap-term-${x.id}`}>
                <dt className="font-semibold">
                  {tx(x.terme)}{x.sigle ? <span className="ms-2 rounded-md bg-surface-2 px-1.5 py-0.5 text-xs font-medium text-ink-2" dir="ltr">{x.sigle}</span> : null}
                </dt>
                <dd className="mt-1.5 space-y-2 text-sm leading-relaxed text-ink-2">
                  <p>{tx(x.def)}</p>
                  {x.formule ? <p><span className="font-medium text-ink">{t.formule}{colon(locale)}{" "}</span>{tx(x.formule)}</p> : null}
                  {ex ? (
                    <div className="rounded-xl bg-accent-soft/60 p-3 text-ink" data-testid="ap-example">
                      <p><span className="font-medium">{t.exemple}{colon(locale)}{" "}</span>{ex.texte}</p>
                      {ex.src ? <SourceLinks src={[ex.src]} locale={locale} /> : null}
                      {ex.interne ? <p className="mt-2 text-xs text-ink-2">{t.source}{colon(locale)} <Link href={ex.interne.href} className="font-medium text-accent hover:underline">{ex.interne.label}</Link></p> : null}
                    </div>
                  ) : null}
                  <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {x.voir ? <Link href={`/${locale}/${PATHS[x.voir]}`} className="font-medium text-accent hover:underline">{remplir(t.voir, { r: nav[x.voir] ?? x.voir })}</Link> : null}
                    {x.lies?.length ? <span>{t.lies}{colon(locale)} {x.lies.map((id, k) => {
                      const l = parId.get(id);
                      return l ? <span key={id}>{k ? " · " : ""}<a href={`#terme-${id}`} onClick={() => setQ("")} className="text-accent hover:underline">{tx(l.terme)}</a></span> : null;
                    })}</span> : null}
                  </p>
                </dd>
              </div>
            );
          })}
        </dl>
      )}
      <Pager locale={locale} page={page} pages={Math.ceil(liste.length / PAGE)} onPage={setPage} anchor="ap-top" />
    </section>
  );
}

const MDT = (v: number, locale: Locale) => `${numberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v / 1e6)} ${unitLabel("MDT", locale)}`;
const PCT = (v: number, locale: Locale) => `${numberFormat(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v)}${pctSign(locale)}`;

function valeurs(d: Donnee, locale: Locale): Record<string, string | number> {
  switch (d.kind) {
    case "sp": return { nom: d.nom, a: d.annee, pa: MDT(d.pa, locale), cs: MDT(d.cs, locale) };
    case "roe": return { nom: d.nom, a: d.annee, rn: MDT(d.rn, locale), cp: MDT(d.cp, locale) };
    case "croissance": return { nom: d.nom, a: d.annee, a1: d.annee - 1, ca: MDT(d.ca, locale), ca1: MDT(d.ca1, locale) };
    case "part": return { nom: d.nom, a: d.annee, primes: MDT(d.primes, locale), total: MDT(d.total, locale) };
    case "leader": return { a: d.annee };
  }
}

function Exercice({ q, i, locale, onResult }: { q: Question; i: number; locale: Locale; onResult: (ok: boolean) => void }) {
  const t = getApprendreDict(locale);
  const [saisie, setSaisie] = useState("");
  const [etat, setEtat] = useState<"attente" | "juste" | "faux" | "invalide">("attente");
  const v = valeurs(q.donnee, locale);
  const fini = etat === "juste" || etat === "faux";
  const valider = (n: number | null) => {
    if (n === null) { setEtat("invalide"); return; }
    const ok = juste(q, n);
    setEtat(ok ? "juste" : "faux");
    onResult(ok);
  };
  const id = `ap-q-${i}`;
  return (
    <li className="rounded-2xl border border-line bg-surface p-4" data-testid="ap-question" data-kind={q.donnee.kind}>
      <p id={id} className="text-sm font-medium leading-relaxed">{i + 1}. {remplir(t.q[q.donnee.kind], v)}</p>
      {q.choix ? (
        <div role="group" aria-labelledby={id} className="mt-3 flex flex-wrap gap-2">
          {q.choix.map((c, k) => (
            <Button key={c} type="button" variant="outline" disabled={fini} onClick={() => valider(k)} data-testid="ap-choice"
              className={cn(fini && k === q.reponse && "border-good-ink text-good-ink")}>{c}</Button>
          ))}
        </div>
      ) : (
        <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); valider(lireNombre(saisie)); }}>
          <label className="grid gap-1 text-xs text-ink-2">
            {t.reponse}
            <input inputMode="decimal" value={saisie} onChange={(e) => setSaisie(e.target.value)} disabled={fini} data-testid="ap-answer"
              className="h-11 w-36 rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none hover:border-accent focus-visible:border-accent" />
          </label>
          <Button type="submit" disabled={fini} className="h-11" data-testid="ap-check">{t.verifier}</Button>
        </form>
      )}
      <div aria-live="polite">
        {etat === "invalide" ? <p className="mt-2 text-sm text-critical-ink">{t.invalide}</p> : null}
        {fini ? (
          <div className="mt-3 space-y-1 text-sm" data-testid="ap-feedback" data-ok={etat === "juste"}>
            <p className={cn("inline-flex items-center gap-1.5 font-medium", etat === "juste" ? "text-good-ink" : "text-critical-ink")}>
              {etat === "juste" ? <CheckCircle2 size={16} aria-hidden /> : <XCircle size={16} aria-hidden />}{etat === "juste" ? t.juste : t.faux}
              {!q.choix ? <span className="font-normal text-ink">{remplir(t.attendu, { v: PCT(q.reponse, locale) })}</span> : null}
            </p>
            <p className="text-ink-2">{remplir(t.explication[q.donnee.kind], v)}</p>
          </div>
        ) : null}
      </div>
      <SourceLinks src={q.donnee.src} locale={locale} />
    </li>
  );
}

export function Exercices({ pool, locale }: { pool: Donnee[]; locale: Locale }) {
  const t = getApprendreDict(locale);
  const [seed, setSeed] = useState(1);
  const [score, setScore] = useState({ s: 0, n: 0 });
  const questions = useMemo(() => serie(pool, seed, 5), [pool, seed]);
  return (
    <Card aria-labelledby="ap-exercices">
      <CardHeader>
        <div>
          <CardTitle id="ap-exercices">{t.exercices}</CardTitle>
          <CardDescription className="max-w-2xl">{t.exercicesIntro}</CardDescription>
        </div>
        {questions.length ? (
          <div className="flex items-center gap-3">
            <p className="text-sm font-medium" aria-live="polite" data-testid="ap-score">{remplir(t.score, { s: score.s, n: score.n })}</p>
            <Button type="button" variant="outline" onClick={() => { setSeed((s) => s + 1); setScore({ s: 0, n: 0 }); }} data-testid="ap-new">
              <RefreshCw size={15} aria-hidden />{t.nouvelleSerie}
            </Button>
          </div>
        ) : null}
      </CardHeader>
      {questions.length === 0 ? <p className="text-sm text-ink-2">{t.aucunExercice}</p> : (
        <ol className="grid gap-3" key={seed}>
          {questions.map((q, i) => (
            <Exercice key={`${seed}-${i}`} q={q} i={i} locale={locale} onResult={(ok) => setScore((s) => ({ s: s.s + Number(ok), n: s.n + 1 }))} />
          ))}
        </ol>
      )}
    </Card>
  );
}
