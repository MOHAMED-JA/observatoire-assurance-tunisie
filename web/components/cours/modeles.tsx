"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Copy, Printer, Search, X } from "lucide-react";
import { cocher, cochesVides, decocher, lireCoches, suivreCoches } from "@/lib/cours/coches";
import { champs, DESTINATAIRE, enTexte, EXPEDITEUR, LIEU, mention, morceler, SIGNATURE, type LettreAffichee } from "@/lib/cours/modeles";
import { preparerReponses, repondre } from "@/lib/cours/recherche";
import type { Locale } from "@/lib/format";
import { getCoursDict, type CoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
interface Renvoi { n: string; titre: string; lien: string }
interface Commun { id: string; titre: string; quand: string; ou: Renvoi[] }
export interface LettreVue extends Commun, LettreAffichee { a: string; loi: string }
export interface FicheVue extends Commun { points: string[] }
export interface GroupeVu<T> { id: string; titre: string; modeles: T[] }
type Valeurs = Record<string, string>;

const BOUTON = "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line bg-surface px-4 text-[15px] font-semibold hover:bg-surface-2";

/** Feuille seule envoyée à l'imprimante : le reste de la page est masqué tant qu'elle existe (voir globals.css). */
function useImpression() {
  const [feuille, setFeuille] = useState<ReactNode>(null);
  useEffect(() => {
    if (!feuille) return;
    const fini = () => setFeuille(null);
    window.addEventListener("afterprint", fini);
    window.print();
    return () => window.removeEventListener("afterprint", fini);
  }, [feuille]);
  return { imprimer: setFeuille, portail: feuille ? createPortal(<div className="feuille-modele" lang="fr" dir="ltr">{feuille}</div>, document.body) : null };
}

/** Texte d'une lettre ; un champ vide reste entre crochets. */
const Texte = ({ x, v }: { x: string; v: Valeurs }) => (
  <>{morceler(x, v).map((m, i) => (typeof m === "string" ? m : m.valeur ? <span key={i} className="font-semibold">{m.valeur}</span> : <span key={i} className="border-b border-dashed border-current text-ink-2">[{m.nom}]</span>))}</>
);
function Feuille({ l, v }: { l: LettreVue; v: Valeurs }) {
  const m = mention(l.envoi);
  return (
    <div className="space-y-3 text-base leading-relaxed">
      <p><Texte x={`{${EXPEDITEUR}}`} v={v} /></p>
      <p><Texte x={`{${DESTINATAIRE}}`} v={v} /></p>
      <p><Texte x={`{${LIEU}}`} v={v} /></p>
      {m && <p>{m}</p>}
      <p className="font-semibold">Objet : <Texte x={l.objet} v={v} /></p>
      {l.ouverture && <p>{l.ouverture}</p>}
      {l.corps.map((x) => <p key={x}><Texte x={x} v={v} /></p>)}
      <p>{l.fin}</p>
      <p><Texte x={`{${SIGNATURE}}`} v={v} /></p>
      {l.pieces.length > 0 && <div><p>Pièces jointes :</p><ul className="list-disc ps-5">{l.pieces.map((x) => <li key={x}>{x}</li>)}</ul></div>}
    </div>
  );
}

const Renvois = ({ ou, locale }: { ou: Renvoi[]; locale: Locale }) => (
  <p className="flex flex-wrap gap-x-5" lang="fr">{ou.map((o) => <a key={o.lien} href={`${BASE}/${locale}/${PATHS.learn}cours/${o.lien}`} className="inline-flex min-h-11 items-center text-[15px] text-accent underline underline-offset-4"><span dir="ltr">{o.n} {o.titre}</span></a>)}</p>
);
const Info = ({ nom, children }: { nom: string; children: ReactNode }) => <div className="max-w-[70ch]"><dt className="text-[15px] text-ink-2">{nom}</dt><dd lang="fr" dir="ltr" className="text-base leading-relaxed">{children}</dd></div>;

function Lettre({ l, v: toutes, poser: garder, t, locale, imprimer }: { l: LettreVue; v: Valeurs; poser: (nom: string, x: string) => void; t: CoursDict; locale: Locale; imprimer: (x: ReactNode) => void }) {
  const [copie, setCopie] = useState(false);
  // l'adresse saisie pour un assureur ne doit pas se retrouver dans la lettre au voisin
  const cle = (nom: string) => (nom === DESTINATAIRE ? `${nom}|${l.a}` : nom);
  const v: Valeurs = { ...toutes, [DESTINATAIRE]: toutes[cle(DESTINATAIRE)] ?? "" }, poser = (nom: string, x: string) => garder(cle(nom), x);
  const liste = [{ nom: EXPEDITEUR, exemple: "Votre nom, votre rue, votre ville" }, { nom: DESTINATAIRE, exemple: l.a }, { nom: LIEU, exemple: "Sousse, le 15 avril 2027" }, ...champs(l), { nom: SIGNATURE, exemple: "" }];
  const copier = async () => { try { await navigator.clipboard.writeText(enTexte(l, v)); setCopie(true); setTimeout(() => setCopie(false), 2500); } catch { /* presse-papiers refusé : le texte reste sélectionnable */ } };
  return (
    <div className="space-y-5 pb-6">
      <dl className="space-y-3">
        <Info nom={t.quand}>{l.quand}</Info>
        <Info nom={t.envoi}>{l.envoi}</Info>
        {l.loi && <Info nom={t.texteLoi}>{l.loi}</Info>}
      </dl>
      <Renvois ou={l.ou} locale={locale} />
      <div className="grid gap-6 lg:grid-cols-2">
        <fieldset className="min-w-0">
          <legend className="text-base font-semibold">{t.remplir}</legend>
          <p className="mt-1 text-[15px] text-ink-2">{t.remplirAide}</p>
          <div className="mt-3 space-y-3" lang="fr" dir="ltr">
            {liste.map(({ nom, exemple }) => (
              <label key={nom} className="block text-[15px] font-medium">{nom}
                <input type="text" autoComplete="off" value={v[nom] ?? ""} placeholder={exemple} onChange={(e) => poser(nom, e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-line bg-surface px-3 text-base font-normal text-ink placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
              </label>
            ))}
          </div>
        </fieldset>
        <div className="min-w-0">
          <h4 className="text-base font-semibold">{t.apercu}</h4>
          <div lang="fr" dir="ltr" data-testid={`apercu-${l.id}`} className="mt-3 break-words rounded-lg border border-line bg-surface p-4"><Feuille l={l} v={v} /></div>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={copier} className={BOUTON}>{copie ? <Check size={18} aria-hidden /> : <Copy size={18} aria-hidden />}<span aria-live="polite">{copie ? t.copie : t.copierLettre}</span></button>
            <button type="button" onClick={() => imprimer(<Feuille l={l} v={v} />)} className={BOUTON}><Printer size={18} aria-hidden />{t.imprimer}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Fiche({ f, coches, t, locale, imprimer }: { f: FicheVue; coches: readonly string[]; t: CoursDict; locale: Locale; imprimer: (x: ReactNode) => void }) {
  const fait = (i: number) => coches.includes(`${f.id}:${i}`);
  const feuille = () => <><h1>{f.titre}</h1><p>{f.quand}</p><ul>{f.points.map((x, i) => <li key={x}><span className="case">{fait(i) ? "✓" : ""}</span>{x}</li>)}</ul><p>Date : ____________________ Nom : ____________________</p></>;
  return (
    <div className="space-y-4 pb-6">
      <p lang="fr" dir="ltr" className="max-w-[70ch] text-base leading-relaxed">{f.quand}</p>
      <ul lang="fr" dir="ltr" className="max-w-[75ch]">
        {f.points.map((x, i) => (
          <li key={x}><label className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-base leading-relaxed"><input type="checkbox" checked={fait(i)} onChange={() => cocher(`${f.id}:${i}`)} className="mt-1 size-5 shrink-0 accent-[var(--accent)]" /><span>{x}</span></label></li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => imprimer(feuille())} className={BOUTON}><Printer size={18} aria-hidden />{t.imprimer}</button>
        {f.points.some((_, i) => fait(i)) && <button type="button" onClick={() => decocher(f.id)} className={BOUTON}>{t.decocher}</button>}
      </div>
      <Renvois ou={f.ou} locale={locale} />
    </div>
  );
}

/** Un modèle à déplier. Son contenu n'est construit qu'à l'ouverture. */
export function Depliant({ id, titre, compte, ouvert, basculer, children }: { id: string; titre: string; compte?: string; ouvert: boolean; basculer: (x: boolean) => void; children: () => ReactNode }) {
  return (
    <details id={id} open={ouvert} onToggle={(e) => basculer(e.currentTarget.open)} className="group scroll-mt-24">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden" dir="ltr">
        <span lang="fr" className="flex-1 text-base font-semibold leading-snug">{titre}</span>
        {compte && <span className="text-[15px] tabular-nums text-ink-2" dir="auto">{compte}</span>}
        <ChevronDown size={20} aria-hidden className="shrink-0 text-ink-2 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      {ouvert && children()}
    </details>
  );
}

/** Lettres à remplir et fiches à cocher. Les champs saisis ne quittent jamais la page. */
export function ModelesCours({ lettres, fiches, locale }: { lettres: GroupeVu<LettreVue>[]; fiches: GroupeVu<FicheVue>[]; locale: Locale }) {
  const t = getCoursDict(locale);
  const [q, setQ] = useState(""), [v, setV] = useState<Valeurs>({}), [ouverts, setOuverts] = useState<readonly string[]>([]);
  const champ = useRef<HTMLInputElement>(null);
  const coches = useSyncExternalStore(suivreCoches, lireCoches, cochesVides);
  const { imprimer, portail } = useImpression();
  const tard = useDeferredValue(q.trim());
  const index = useMemo(() => preparerReponses([...lettres.flatMap((g): Commun[] => g.modeles), ...fiches.flatMap((g): Commun[] => g.modeles)].map((m) => ({ q: m.titre, r: m.quand, n: 0, ch: "", sn: "", t: "", lien: m.id }))), [lettres, fiches]);
  const trouves = useMemo(() => (tard.length >= 2 ? new Set(repondre(index, tard).reponses.map((x) => x.lien)) : null), [index, tard]);
  // une adresse qui finit par « #resilier » ouvre ce modèle
  useEffect(() => {
    const aller = () => { const id = decodeURIComponent(location.hash.slice(1)); if (!index.some((x) => x.e.lien === id)) return; setQ(""); setOuverts((o) => (o.includes(id) ? o : [...o, id])); requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView()); };
    aller();
    window.addEventListener("hashchange", aller);
    return () => window.removeEventListener("hashchange", aller);
  }, [index]);
  const basculer = (id: string) => (x: boolean) => setOuverts((o) => (x === o.includes(id) ? o : x ? [...o, id] : o.filter((y) => y !== id)));

  const partie = <T extends Commun>(id: string, titre: string, groupes: GroupeVu<T>[], rendre: (m: T) => ReactNode, compte?: (m: T) => string) => {
    const vus = groupes.map((g) => ({ ...g, modeles: g.modeles.filter((m) => !trouves || trouves.has(m.id)) })).filter((g) => g.modeles.length);
    return vus.length > 0 && (
      <section aria-labelledby={id} className="mt-10">
        <h2 id={id} className="scroll-mt-24 font-display text-2xl font-bold leading-snug tracking-tight">{titre}</h2>
        {vus.map((g) => (
          <div key={g.id} className="mt-6">
            <h3 lang="fr" dir="ltr" className="font-display text-lg font-semibold">{g.titre}</h3>
            <div className="mt-2 divide-y divide-line border-y border-line">{g.modeles.map((m) => <Depliant key={m.id} id={m.id} titre={m.titre} compte={compte?.(m)} ouvert={ouverts.includes(m.id)} basculer={basculer(m.id)}>{() => rendre(m)}</Depliant>)}</div>
          </div>
        ))}
      </section>
    );
  };
  return (
    <div data-testid="cours-modeles">
      <form role="search" onSubmit={(e) => { e.preventDefault(); champ.current?.blur(); }} className="rounded-xl border border-line bg-surface p-4">
        <label htmlFor="cours-modele" className="block text-base font-semibold">{t.modelesChercher}</label>
        <div className="relative mt-2">
          <Search size={18} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-2" />
          <input ref={champ} id="cours-modele" type="text" enterKeyHint="search" autoComplete="off" value={q} placeholder={t.modelesExemple} onChange={(e) => setQ(e.target.value)}
            className="h-12 w-full rounded-lg border border-line bg-surface ps-10 pe-12 text-base text-ink placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
          {q && <button type="button" aria-label={t.effacer} onClick={() => { setQ(""); champ.current?.focus(); }} className="absolute end-1 top-1/2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:text-ink"><X size={18} aria-hidden /></button>}
        </div>
        <p aria-live="polite" className="mt-2 text-[15px] text-ink-2" data-testid="modeles-total">{trouves && (trouves.size ? t.modelesTrouves.replace("{n}", String(trouves.size)) : t.modelesAucun)}</p>
        <p className="flex flex-wrap gap-x-6"><a href="#lettres" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{t.lettres}</a><a href="#fiches" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{t.fiches}</a></p>
      </form>
      {partie("lettres", t.lettres, lettres, (l) => <Lettre l={l} v={v} poser={(nom, x) => setV((a) => ({ ...a, [nom]: x }))} t={t} locale={locale} imprimer={imprimer} />)}
      {partie("fiches", t.fiches, fiches, (f) => <Fiche f={f} coches={coches} t={t} locale={locale} imprimer={imprimer} />, (f) => t.cochees.replace("{n}", String(f.points.filter((_, i) => coches.includes(`${f.id}:${i}`)).length)).replace("{t}", String(f.points.length)))}
      {portail}
    </div>
  );
}
