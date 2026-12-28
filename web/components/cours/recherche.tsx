"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { FileText, Search, X } from "lucide-react";
import { Highlight } from "@/components/report-search";
import { chercher, modelesDe, preparer, preparerReponses, repondre, reponsesDe, type Prepare, type ReponsePreparee, type SectionIndexee } from "@/lib/cours/recherche";
import type { Locale } from "@/lib/format";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { ReponseCourte } from "./reponse";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PDF = "documents/cours-assurance-tunisie.pdf";
const CLE = "oat-cours-recherche", PAS = 8;
const SUGGESTIONS = ["prime TTC", "TUA", "arriérés", "franchise", "IBNR", "bonus-malus"];

interface Index { sections: Prepare[]; questions: ReponsePreparee[]; modeles: ReponsePreparee[] }
let charge: Promise<Index> | null = null;
/** L'index (texte de tout le cours) n'est téléchargé qu'à la première utilisation, une seule fois. */
const lire = () => (charge ??= fetch(`${BASE}/cours-recherche.json`).then(async (r) => {
  if (!r.ok) throw new Error(String(r.status));
  const xs = (await r.json()) as SectionIndexee[];
  return { sections: preparer(xs), questions: preparerReponses(reponsesDe(xs)), modeles: preparerReponses(modelesDe(xs)) };
}).catch((e: unknown) => { charge = null; throw e; }));

/** Recherche par mots-clés dans les chapitres. `memoire` : retrouve la dernière recherche au retour d'un chapitre. */
export function RechercheCours({ locale, memoire = false }: { locale: Locale; memoire?: boolean }) {
  const t = getCoursDict(locale);
  const [q, setQ] = useState(""), [index, setIndex] = useState<Index | null>(null), [echec, setEchec] = useState(false), [max, setMax] = useState(PAS);
  const champ = useRef<HTMLInputElement>(null);
  const tard = useDeferredValue(q.trim());
  const preparerIndex = () => { if (!index) lire().then((x) => { setIndex(x); setEchec(false); }, () => setEchec(true)); };
  const saisir = (x: string) => {
    setQ(x); setMax(PAS); preparerIndex();
    try { sessionStorage.setItem(CLE, x); } catch { /* stockage refusé : la recherche marche quand même */ }
  };
  useEffect(() => {
    if (!memoire) return;
    let x = "";
    try { x = sessionStorage.getItem(CLE) ?? ""; } catch { /* idem */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- valeur du navigateur, inconnue au rendu statique
    if (x) { setQ(x); lire().then(setIndex, () => setEchec(true)); }
  }, [memoire]);
  const r = useMemo(() => (index && tard.length >= 2 ? { ...chercher(index.sections, tard), directes: repondre(index.questions, tard).reponses.slice(0, 3), modeles: repondre(index.modeles, tard).reponses.slice(0, 3) } : null), [index, tard]);
  const formes = r?.mots.flatMap((m) => m.formes) ?? [];
  const n = r?.trouvailles.length ?? 0;

  return (
    <section role="search" aria-label={t.chercher} data-testid="cours-recherche" className="rounded-xl border border-line bg-surface p-4">
      <form onSubmit={(e) => { e.preventDefault(); champ.current?.blur(); }}>
        <label htmlFor="cours-q" className="block text-base font-semibold">{t.chercher}</label>
        <div className="relative mt-2">
          <Search size={18} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" />
          <input ref={champ} id="cours-q" type="text" enterKeyHint="search" autoComplete="off" value={q} placeholder={t.exemple} onFocus={preparerIndex} onChange={(e) => saisir(e.target.value)}
            className="h-12 w-full rounded-lg border border-line bg-surface ps-10 pe-12 text-base text-ink placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
          {q && <button type="button" aria-label={t.effacer} onClick={() => { saisir(""); champ.current?.focus(); }} className="absolute end-1 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:text-ink"><X size={18} aria-hidden /></button>}
        </div>
      </form>
      {!q && memoire && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[15px]">
          <span className="text-ink-2">{t.essayer}</span>
          {SUGGESTIONS.map((s) => <button key={s} type="button" lang="fr" onClick={() => saisir(s)} className="min-h-11 cursor-pointer rounded-lg border border-line px-3 font-medium text-accent hover:bg-surface-2">{s}</button>)}
        </div>
      )}
      <div aria-live="polite">
        {echec && q && <p className="mt-3 text-base">{t.echec}</p>}
        {r && <p className="mt-3 text-[15px] text-ink-2" data-testid="cours-total">{!n ? t.aucun : r.proches ? t.proches : n === 1 ? t.unResultat : t.resultats.replace("{n}", String(n))}</p>}
      </div>
      {r && r.directes.length > 0 && (
        <div className="mt-4 border-s-4 border-accent ps-4" data-testid="cours-directes">
          <h3 className="text-base font-semibold">{t.reponses}</h3>
          <ul className="divide-y divide-line">{r.directes.map((e) => <ReponseCourte key={e.q} e={e} locale={locale} mots={formes} />)}</ul>
          <a href={`${BASE}/${locale}/${PATHS.learn}cours/questions/`} className="inline-flex min-h-11 items-center text-[15px] font-medium text-accent underline underline-offset-4">{t.toutesQuestions}</a>
        </div>
      )}
      {r && r.modeles.length > 0 && (
        <div className="mt-4 border-s-4 border-line ps-4" data-testid="cours-modeles-trouves">
          <h3 className="text-base font-semibold">{t.modelesDirects}</h3>
          <ul>{r.modeles.map((e) => <li key={e.lien}><a href={`${BASE}/${locale}/${PATHS.learn}cours/${e.lien}`} lang="fr" className="inline-flex min-h-11 items-center text-base font-medium text-accent underline underline-offset-4"><span><Highlight text={e.q} words={formes} /></span></a></li>)}</ul>
        </div>
      )}
      {r && n > 0 && (
        <ol className="mt-1 divide-y divide-line" data-testid="cours-resultats" dir="ltr">
          {r.trouvailles.slice(0, max).map(({ e, extrait }) => (
            <li key={`${e.c}-${e.s}`} className="py-4">
              <p className="text-sm text-ink-2" dir="auto">{t.chapitre.replace("{n}", String(e.n))}<span lang="fr">, {e.ch}</span></p>
              <a href={`${BASE}/${locale}/${PATHS.learn}cours/${e.c}/#${e.s}`} lang="fr" className="inline-flex min-h-11 items-center text-lg font-semibold leading-snug text-accent hover:underline">
                <span>{e.sn && `${e.sn} `}<Highlight text={e.t} words={formes} /></span>
              </a>
              <p lang="fr" className="max-w-[70ch] text-base leading-relaxed"><Highlight text={extrait} words={formes} /></p>
              {e.p && <a href={`${BASE}/${PDF}#page=${e.p}`} target="_blank" rel="noopener" className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[15px] text-ink-2 underline underline-offset-4 hover:text-ink"><FileText size={16} aria-hidden />{t.pagePdf.replace("{p}", String(e.p))}</a>}
            </li>
          ))}
        </ol>
      )}
      {n > max && <button type="button" onClick={() => setMax(max + PAS)} className="min-h-11 w-full cursor-pointer rounded-lg border border-line px-4 font-semibold hover:bg-surface-2">{t.suite}</button>}
    </section>
  );
}
