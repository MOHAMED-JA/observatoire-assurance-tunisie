"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, RotateCcw, X } from "lucide-react";
import type { Reponse } from "@/lib/cours/types";
import { cocher, cochesVides, lireCoches, suivreCoches } from "@/lib/cours/coches";
import { marquerLu } from "@/lib/cours/lecture";
import type { Locale } from "@/lib/format";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { estJuste } from "./exercices";
import { riche } from "./inline";
import { useLecture } from "./lecture";
import { Depliant } from "./modeles";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export interface LienVu { n: string; titre: string; lien: string }
export interface ParcoursVu { id: string; titre: string; x: string; etapes: (LienVu & { pourquoi: string })[]; dossiers: { id: string; titre: string }[]; fiches: { id: string; titre: string }[] }
interface EtapeVue { q: string; choix?: string[]; bonne?: number; reponse?: Reponse; pourquoi: string; ou: LienVu }
export interface DossierVu { id: string; titre: string; role: string; x: string; pieces: { titre: string; lignes: [string, string][] }[]; etapes: EtapeVue[]; fin: string }

const chapitreDe = (e: LienVu) => e.lien.split("/")[0]!;
const LIEN = "text-accent underline underline-offset-4";
const PLEIN = "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-accent px-4 text-[15px] font-semibold text-accent-ink disabled:cursor-default disabled:bg-surface-2 disabled:text-ink-2";
const VIDE = "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 text-[15px] font-semibold hover:bg-surface-2";

/** Chapitres dans l'ordre conseillé, à cocher une fois lus. */
function UnParcours({ p, coches, lus, locale }: { p: ParcoursVu; coches: readonly string[]; lus: readonly string[]; locale: Locale }) {
  const cours = `${BASE}/${locale}/${PATHS.learn}cours/`;
  return (
    <div lang="fr" dir="ltr" className="pb-6">
      <p className="max-w-[70ch] text-base leading-relaxed">{p.x}</p>
      <ol className="mt-3 max-w-[75ch]">
        {p.etapes.map((e, i) => {
          const cle = `parcours-${p.id}:${i}`, coche = coches.includes(cle), lu = coche || lus.includes(chapitreDe(e));
          return (
            <li key={e.lien} className="flex items-start gap-1 border-b border-line py-1">
              <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center"><input type="checkbox" checked={lu} onChange={() => { if (coche === lu) cocher(cle); marquerLu(chapitreDe(e), !lu); }} aria-label={`Chapitre ${e.n} lu`} className="size-5 accent-[var(--accent)]" /></label>
              <a href={`${cours}${e.lien}`} className="flex min-h-11 flex-1 flex-col justify-center py-1 text-base leading-snug hover:text-accent"><b className="font-semibold">{e.n}. {e.titre}</b><span className="text-[15px] text-ink-2">{e.pourquoi}</span></a>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-base font-semibold">Puis, pour vous exercer</p>
      <ul className="mt-1">
        {p.dossiers.map((d) => <li key={d.id}><a href={`#dossier-${d.id}`} className={`inline-flex min-h-11 items-center ${LIEN}`}>{`Dossier : ${d.titre}`}</a></li>)}
        {p.fiches.map((f) => <li key={f.id}><a href={`${cours}modeles/#${f.id}`} className={`inline-flex min-h-11 items-center ${LIEN}`}>{`Fiche à cocher : ${f.titre}`}</a></li>)}
      </ul>
    </div>
  );
}

type Etat = { saisie: string; choisi: number | null; verifie: boolean; fini: boolean; du_premier: boolean };
const NEUF: Etat = { saisie: "", choisi: null, verifie: false, fini: false, du_premier: false };

function UneEtape({ e, n, s, poser, locale }: { e: EtapeVue; n: number; s: Etat; poser: (x: Partial<Etat>) => void; locale: Locale }) {
  const id = useId();
  const juste = e.choix ? s.choisi === e.bonne : s.verifie && !!e.reponse && estJuste(s.saisie, e.reponse);
  const verifier = () => { if (!e.reponse || !s.saisie.trim()) return; const ok = estJuste(s.saisie, e.reponse); poser({ fini: ok, du_premier: ok && !s.verifie, verifie: true }); };
  return (
    <li className="border-t border-line pt-5" data-testid={`etape-${n}`}>
      <p id={`${id}-q`} className="text-lg font-semibold leading-snug">{n}. {riche(e.q)}</p>
      {e.choix ? (
        <div role="group" aria-labelledby={`${id}-q`} className="mt-3 grid gap-2">
          {e.choix.map((c, i) => {
            const bon = s.fini && i === e.bonne, rate = s.fini && i === s.choisi && !bon;
            return (
              <button key={c} type="button" disabled={s.fini} aria-pressed={s.choisi === i} onClick={() => poser({ choisi: i, fini: true, du_premier: i === e.bonne })}
                className={`flex min-h-12 items-center gap-3 rounded-lg border bg-surface px-4 py-2 text-start text-base leading-snug ${bon ? "border-2 border-good" : rate ? "border-2 border-critical" : "border-line"} ${s.fini ? "" : "cursor-pointer hover:border-accent hover:bg-surface-2"}`}>
                <span className="flex-1">{riche(c)}</span>
                {bon && <><Check size={20} aria-hidden className="shrink-0 text-good-ink" /><span className="sr-only">Bonne réponse</span></>}{rate && <><X size={20} aria-hidden className="shrink-0 text-critical-ink" /><span className="sr-only">Votre réponse</span></>}
              </button>
            );
          })}
        </div>
      ) : (
        <form className="mt-3 flex flex-wrap items-center gap-3" onSubmit={(ev) => { ev.preventDefault(); verifier(); }}>
          <span className="flex items-center gap-2 text-base"><input inputMode="decimal" autoComplete="off" aria-labelledby={`${id}-q`} value={s.saisie} readOnly={s.fini} onChange={(ev) => poser({ saisie: ev.target.value })}
            className="h-12 w-36 rounded-lg border border-line bg-surface px-3 text-lg tabular-nums text-ink focus-visible:border-accent" />{e.reponse!.unite}</span>
          {!s.fini && <button type="submit" className={PLEIN} disabled={!s.saisie.trim()}>Vérifier</button>}
          {!s.fini && s.verifie && <button type="button" className={VIDE} onClick={() => poser({ fini: true })}>Voir la réponse</button>}
        </form>
      )}
      <div aria-live="polite">
        {!s.fini && s.verifie && <p className="mt-2 text-base font-semibold">Pas encore. Relisez les pièces et essayez à nouveau.</p>}
        {s.fini && (
          <div className="mt-3 max-w-[70ch] text-base leading-relaxed">
            <p><strong className="font-semibold">{juste ? "Juste." : "Voici la réponse."}</strong> {riche(e.pourquoi)}</p>
            <p><a href={`${BASE}/${locale}/${PATHS.learn}cours/${e.ou.lien}`} className={`inline-flex min-h-11 items-center ${LIEN}`}>{e.ou.n} {e.ou.titre}</a></p>
          </div>
        )}
      </div>
    </li>
  );
}

/** Un dossier : les pièces, puis une question après l'autre. La suivante n'apparaît qu'une fois la précédente traitée. */
function UnDossier({ d, resolu, locale }: { d: DossierVu; resolu: boolean; locale: Locale }) {
  const [etats, setEtats] = useState<Etat[]>(() => d.etapes.map(() => NEUF));
  const faites = etats.filter((s) => s.fini).length, fini = faites === d.etapes.length, justes = etats.filter((s) => s.du_premier).length;
  useEffect(() => { if (fini && !resolu) cocher(`dossier-${d.id}:0`); }, [fini, resolu, d.id]);
  return (
    <div lang="fr" dir="ltr" className="space-y-5 pb-8">
      <p className="max-w-[70ch] text-base leading-relaxed"><strong className="font-semibold">{`Votre rôle : ${d.role.toLowerCase()}.`}</strong> {riche(d.x)}</p>
      <div className="grid gap-4 md:grid-cols-2">
        {d.pieces.map((p) => (
          <section key={p.titre} className="rounded-sm border border-line border-t-4 border-t-accent bg-surface p-4">
            <h4 className="font-display text-base font-semibold">{p.titre}</h4>
            <dl className="mt-2 divide-y divide-line text-base">{p.lignes.map(([a, b]) => <div key={a} className="flex flex-wrap justify-between gap-x-4 py-2"><dt className="text-ink-2">{a}</dt><dd className="font-semibold">{b}</dd></div>)}</dl>
          </section>
        ))}
      </div>
      <ol className="space-y-5">{d.etapes.slice(0, faites + 1).map((e, i) => <UneEtape key={e.q} e={e} n={i + 1} s={etats[i]!} locale={locale} poser={(x) => setEtats((a) => a.map((s, k) => (k === i ? { ...s, ...x } : s)))} />)}</ol>
      <div aria-live="polite">
        {fini && (
          <div className="rounded-xl border border-line bg-surface p-4" data-testid="dossier-fin">
            <p className="font-display text-lg font-semibold">{`Dossier fermé : ${justes} sur ${d.etapes.length} du premier coup.`}</p>
            <p className="mt-2 max-w-[70ch] text-base leading-relaxed">{riche(d.fin)}</p>
            <button type="button" className={`mt-3 ${VIDE}`} onClick={() => setEtats(d.etapes.map(() => NEUF))}><RotateCcw size={18} aria-hidden />Recommencer</button>
          </div>
        )}
      </div>
    </div>
  );
}

export function PratiqueCours({ parcours, dossiers, locale }: { parcours: ParcoursVu[]; dossiers: DossierVu[]; locale: Locale }) {
  const t = getCoursDict(locale);
  const [ouverts, setOuverts] = useState<readonly string[]>([]);
  const coches = useSyncExternalStore(suivreCoches, lireCoches, cochesVides), { lus: chapitresLus } = useLecture();
  // une adresse qui finit par « #dossier-atelier » ouvre ce dossier
  useEffect(() => {
    const aller = () => { const id = location.hash.slice(1); if (!/^(parcours|dossier)-/.test(id)) return; setOuverts((o) => (o.includes(id) ? o : [...o, id])); requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()); };
    aller();
    window.addEventListener("hashchange", aller);
    return () => window.removeEventListener("hashchange", aller);
  }, []);
  const basculer = (id: string) => (x: boolean) => setOuverts((o) => (x === o.includes(id) ? o : x ? [...o, id] : o.filter((y) => y !== id)));
  return (
    <div data-testid="cours-pratique">
      <p className="no-print"><a href="#dossiers" className={`inline-flex min-h-11 items-center gap-2 text-base ${LIEN}`}>{t.dossiers}<ArrowRight size={18} aria-hidden className="rtl:rotate-180" /></a></p>
      <section aria-labelledby="par-metier" className="mt-6">
        <h2 id="par-metier" className="scroll-mt-24 font-display text-2xl font-bold leading-snug tracking-tight">{t.parMetier}</h2>
        <p className="mt-2 max-w-[70ch] text-base leading-relaxed">{t.parMetierNote}</p>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {parcours.map((p) => { const id = `parcours-${p.id}`, lus = p.etapes.filter((e, i) => coches.includes(`${id}:${i}`) || chapitresLus.includes(chapitreDe(e))).length; return <Depliant key={id} id={id} titre={p.titre} compte={lus ? `${lus} / ${p.etapes.length}` : undefined} ouvert={ouverts.includes(id)} basculer={basculer(id)}>{() => <UnParcours p={p} coches={coches} lus={chapitresLus} locale={locale} />}</Depliant>; })}
        </div>
      </section>
      <section aria-labelledby="dossiers" className="mt-12">
        <h2 id="dossiers" className="scroll-mt-24 font-display text-2xl font-bold leading-snug tracking-tight">{t.dossiers}</h2>
        <p className="mt-2 max-w-[70ch] text-base leading-relaxed">{t.dossiersNote}</p>
        <div className="mt-4 divide-y divide-line border-y border-line">
          {dossiers.map((d) => { const id = `dossier-${d.id}`, resolu = coches.includes(`${id}:0`); return <Depliant key={id} id={id} titre={d.titre} compte={resolu ? t.resolu : undefined} ouvert={ouverts.includes(id)} basculer={basculer(id)}>{() => <UnDossier d={d} resolu={resolu} locale={locale} />}</Depliant>; })}
        </div>
      </section>
    </div>
  );
}
