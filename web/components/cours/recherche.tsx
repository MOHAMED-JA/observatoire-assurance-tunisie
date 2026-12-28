"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, FileText, Search, X } from "lucide-react";
import { Highlight } from "@/components/report-search";
import { chercher, modelesDe, preparer, preparerReponses, repondre, reponsesDe, type Prepare, type ReponsePreparee, type SectionIndexee } from "@/lib/cours/recherche";
import { chercherTermes, chercherTextes, demande, type Renvoi, type TermeVu, type TexteVu } from "@/lib/cours/lexique";
import type { Locale } from "@/lib/format";
import { getCoursDict, type CoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { Articles, Renvois, Terme } from "./lexique";
import { ReponseCourte } from "./reponse";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PDF = "documents/cours-assurance-tunisie.pdf";
const CLE = "oat-cours-recherche", PAS = 8;
const SUGGESTIONS = ["prime TTC", "TUA", "arriérés", "franchise", "IBNR", "bonus-malus"];

interface Lexique { termes: TermeVu[]; textes: TexteVu[]; parties: { titre: string; de: number; a: number }[] }
interface Index extends Lexique { sections: Prepare[]; questions: ReponsePreparee[]; modeles: ReponsePreparee[] }
type Genre = keyof CoursDict["genres"];
let charge: Promise<Index> | null = null;
/** L'index (texte de tout le cours) n'est téléchargé qu'à la première utilisation, une seule fois. */
const telecharger = async <T,>(nom: string): Promise<T> => { const r = await fetch(`${BASE}/${nom}.json`); if (!r.ok) throw new Error(String(r.status)); return (await r.json()) as T; };
const lire = () => (charge ??= Promise.all([telecharger<SectionIndexee[]>("cours-recherche"), telecharger<Lexique>("cours-lexique")]).then(([xs, lexique]) => {
  return { ...lexique, sections: preparer(xs), questions: preparerReponses(reponsesDe(xs)), modeles: preparerReponses(modelesDe(xs)) };
}).catch((e: unknown) => { charge = null; throw e; }));

/** Recherche par mots-clés dans les chapitres. `memoire` : retrouve la dernière recherche au retour d'un chapitre. */
export function RechercheCours({ locale, memoire = false }: { locale: Locale; memoire?: boolean }) {
  const t = getCoursDict(locale);
  const [partie, setPartie] = useState(""), [genre, setGenre] = useState<Genre>("tout"), [exact, setExact] = useState(false);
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
  const affine = !!partie || genre !== "tout" || exact;
  const r = useMemo(() => {
    if (!index || tard.length < 2) return null;
    const p = index.parties[Number(partie) - 1], dedans = (n: number) => !partie || !p || (n >= p.de && n <= p.a), voulu = (g: Genre) => genre === "tout" || genre === g;
    const garder = <T extends { ou: Renvoi[] }>(xs: T[]) => xs.map((x) => ({ ...x, ou: x.ou.filter((o) => dedans(parseInt(o.n, 10))) }));
    const max = (g: Genre, n: number) => (genre === g ? 20 : n), article = demande(tard).article, vide = { mots: [], proches: false, trouvailles: [] };
    const sections = voulu("sections") ? chercher(index.sections.filter((x) => dedans(x.e.n)), tard, exact || undefined) : vide;
    // l'expression exacte ne cherche que dans le texte des chapitres
    const questions = voulu("questions") && !exact ? repondre(index.questions, tard) : null, modeles = voulu("modeles") && !exact ? repondre(index.modeles, tard) : null;
    return {
      ...sections, mots: [...sections.mots, ...(sections.mots.length ? [] : (questions ?? modeles)?.mots ?? [])],
      directes: (questions?.reponses ?? []).filter((x) => dedans(x.n)).slice(0, max("questions", 3)), modeles: (modeles?.reponses ?? []).filter((x) => dedans(x.n)).slice(0, max("modeles", 3)),
      termes: voulu("mots") && !exact && !article ? garder(chercherTermes(index.termes, tard)).filter((x) => x.ou.length).slice(0, max("mots", 1)) : [],
      textes: voulu("textes") && !exact && (article || genre === "textes") ? chercherTextes(index.textes, tard).map((x) => ({ ...x, articles: garder(x.articles).filter((a) => a.ou.length), ou: x.ou.filter((o) => dedans(parseInt(o.n, 10))) })).filter((x) => x.articles.length || x.ou.length) : [],
    };
  }, [index, tard, partie, genre, exact]);
  const formes = r?.mots.flatMap((m) => m.formes) ?? [];
  const n = r?.trouvailles.length ?? 0, autres = r ? r.directes.length + r.modeles.length + r.termes.length + r.textes.length : 0;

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
      <details className="group mt-2" onToggle={(e) => { if (e.currentTarget.open) preparerIndex(); }}>
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[15px] font-medium text-accent [&::-webkit-details-marker]:hidden">{t.avancee}<ChevronDown size={18} aria-hidden className="transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
        <div className="grid gap-3 pb-2 sm:grid-cols-2">
          <label className="text-[15px] font-medium">{t.partie}
            <select value={partie} onChange={(e) => { setPartie(e.target.value); setMax(PAS); }} className="mt-1 h-12 w-full rounded-lg border border-line bg-surface px-3 text-base text-ink">
              <option value="">{t.toutesParties}</option>{index?.parties.map((p, i) => <option key={p.titre} value={i + 1} lang="fr">{i + 1}. {p.titre}</option>)}
            </select>
          </label>
          <label className="text-[15px] font-medium">{t.genre}
            <select value={genre} onChange={(e) => { setGenre(e.target.value as Genre); setMax(PAS); }} className="mt-1 h-12 w-full rounded-lg border border-line bg-surface px-3 text-base text-ink">{(Object.keys(t.genres) as Genre[]).map((g) => <option key={g} value={g}>{t.genres[g]}</option>)}</select>
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-base sm:col-span-2"><input type="checkbox" checked={exact} onChange={(e) => { setExact(e.target.checked); if (e.target.checked && genre !== "sections") setGenre("tout"); }} className="size-5 accent-(--accent)" />{t.exact}</label>
        </div>
      </details>
      <div aria-live="polite">
        {echec && q && <p className="mt-3 text-base">{t.echec}</p>}
        {r && <p className="mt-3 text-[15px] text-ink-2" data-testid="cours-total">{!n ? (autres ? "" : affine ? t.aucunFiltre : t.aucun) : r.proches ? t.proches : n === 1 ? t.unResultat : t.resultats.replace("{n}", String(n))}</p>}
      </div>
      {r && r.termes.length > 0 && (
        <div className="mt-4 border-s-4 border-accent ps-4" data-testid="cours-termes-trouves">
          <h3 className="text-base font-semibold">{t.definitions}</h3>
          <ul className="divide-y divide-line">{r.termes.map((x) => <Terme key={x.id} x={x} locale={locale} />)}</ul>
          <a href={`${BASE}/${locale}/${PATHS.learn}cours/lexique/`} className="inline-flex min-h-11 items-center text-[15px] font-medium text-accent underline underline-offset-4">{t.lexique}</a>
        </div>
      )}
      {r && r.textes.length > 0 && (
        <div className="mt-4 border-s-4 border-accent ps-4" data-testid="cours-textes-trouves">
          <h3 className="text-base font-semibold">{t.articlesTrouves}</h3>
          {r.textes.map((x) => <div key={x.id} className="mt-2"><h4 lang="fr" dir="ltr" className="font-semibold">{x.nom}</h4>{x.articles.length > 0 ? <Articles xs={x.articles} locale={locale} /> : <Renvois ou={x.ou} locale={locale} />}</div>)}
          <a href={`${BASE}/${locale}/${PATHS.learn}cours/lexique/#textes`} className="inline-flex min-h-11 items-center text-[15px] font-medium text-accent underline underline-offset-4">{t.lexique}</a>
        </div>
      )}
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
