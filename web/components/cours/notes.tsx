"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { Download, Highlighter, NotebookPen, Pencil, Trash2 } from "lucide-react";
import { LONGUEUR, MES_NOTES, notesWord, placeDe, ranger, type Note } from "@/lib/cours/notes";
import { telechargerWord } from "@/lib/docx";
import type { Locale } from "@/lib/format";
import { getSuiviDict } from "@/lib/i18n-suivi";
import { PATHS } from "@/lib/nav";
import type { ChapitreNomme } from "./lecture";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PLEIN = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-4 text-[15px] font-semibold text-accent-ink disabled:cursor-default disabled:bg-surface-2 disabled:text-ink-2";
const VIDE = "inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-[15px] font-semibold hover:bg-surface-2";
const TEXTE = "inline-flex min-h-11 cursor-pointer items-center gap-2 text-[15px] font-medium text-accent underline underline-offset-4";
const useNotes = () => useSyncExternalStore(MES_NOTES.suivre, MES_NOTES.lire, MES_NOTES.vide);
export interface SectionNommee { id: string; titre: string }

/** De la place dans le texte à la sélection dans la page. */
function plage(el: Element, d: number, longueur: number): Range | null {
  const r = document.createRange(), noeuds = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let vu = 0, debut = false;
  for (let n = noeuds.nextNode(); n; n = noeuds.nextNode()) {
    const l = n.nodeValue!.length;
    if (!debut && vu + l > d) { r.setStart(n, d - vu); debut = true; }
    if (debut && vu + l >= d + longueur) { r.setEnd(n, d + longueur - vu); return r; }
    vu += l;
  }
  return null;
}
const plageDe = (n: Note): Range | null => {
  const el = n.s ? document.getElementById(n.s) : null, i = el ? placeDe(el.textContent ?? "", n) : -1;
  return el && i >= 0 ? plage(el, i, n.q.length) : null;
};
/** Le passage sélectionné, limité à une seule section du chapitre. */
function selection(sections: SectionNommee[]): Omit<Note, "id" | "c" | "n" | "j"> | null {
  const x = window.getSelection();
  if (!x || x.isCollapsed || !x.rangeCount) return null;
  const r = x.getRangeAt(0).cloneRange(), depart = r.startContainer;
  const el = (depart instanceof Element ? depart : depart.parentElement)?.closest(".c-ecran .c-section, .c-ecran .c-essentiel");
  const s = sections.find((y) => y.id === el?.id);
  if (!el || !s) return null;
  const entier = el.contains(r.endContainer);
  if (!entier) r.setEnd(el, el.childNodes.length);
  const avant = document.createRange();
  avant.setStart(el, 0); avant.setEnd(r.startContainer, r.startOffset);
  const q = r.toString(), v = (entier ? x.toString() : q).replace(/\s*\n\s*/g, "\n").trim();
  return q.trim() && q.length <= LONGUEUR ? { s: s.id, t: s.titre, d: avant.toString().length, q, v } : null;
}

function Saisie({ depart, enregistrer, annuler, locale }: { depart: string; enregistrer: (x: string) => void; annuler: () => void; locale: Locale }) {
  const t = getSuiviDict(locale), id = useId(), [x, setX] = useState(depart), champ = useRef<HTMLTextAreaElement>(null);
  useEffect(() => champ.current?.focus({ preventScroll: true }), []);
  return (
    <form onSubmit={(e) => { e.preventDefault(); enregistrer(x.trim()); }}>
      <label htmlFor={id} className="text-[15px] font-semibold">{t.votreNote}</label>
      <textarea ref={champ} id={id} dir="auto" rows={3} maxLength={LONGUEUR} value={x} onChange={(e) => setX(e.target.value)} className="mt-1 block w-full rounded-lg border border-line bg-surface p-3 text-base text-ink focus-visible:border-accent" />
      <div className="mt-2 flex flex-wrap gap-2"><button type="submit" className={PLEIN} disabled={!x.trim()}>{t.enregistrer}</button><button type="button" className={VIDE} onClick={annuler}>{t.annuler}</button></div>
    </form>
  );
}

/** Une liste de notes : relire, modifier, supprimer (avec retour en arrière). */
function Liste({ notes, locale, voir, chapitres }: { notes: Note[]; locale: Locale; voir?: (n: Note) => void; chapitres: ChapitreNomme[] }) {
  const t = getSuiviDict(locale), [edite, setEdite] = useState(""), [enleve, setEnleve] = useState<Note | null>(null);
  const ou = (n: Note) => { const c = chapitres.find((x) => x.id === n.c); return [c && `${c.n}. ${c.titre}`, n.t].filter(Boolean).join(", "); };
  const poser = (f: (xs: readonly Note[]) => readonly Note[]) => MES_NOTES.poser(f(MES_NOTES.lire()));
  return (
    <>
      <ul className="divide-y divide-line">
        {notes.map((n) => (
          <li key={n.id} className="py-4" data-testid="note">
            {n.v && <blockquote lang="fr" dir="ltr" className="max-w-[70ch] whitespace-pre-line border-l-4 border-[var(--surligne-trait)] ps-3 text-base leading-relaxed">{n.v}</blockquote>}
            {edite === n.id
              ? <div className="mt-3 max-w-[70ch]"><Saisie depart={n.n} locale={locale} annuler={() => setEdite("")} enregistrer={(x) => { poser((xs) => xs.map((y) => (y.id === n.id ? { ...y, n: x } : y))); setEdite(""); }} /></div>
              : n.n && <p dir="auto" className="mt-2 max-w-[70ch] whitespace-pre-line text-base font-medium leading-relaxed">{n.n}</p>}
            <div className="mt-1 flex flex-wrap items-center gap-x-5">
              {voir && n.q ? <button type="button" className={TEXTE} onClick={() => voir(n)}>{t.passage}</button> : !voir && <a className={TEXTE} href={`${BASE}/${locale}/${PATHS.learn}cours/${n.c}/${n.s ? `#${n.s}` : ""}`}><span lang="fr" dir="ltr">{ou(n)}</span></a>}
              {edite !== n.id && <button type="button" className={TEXTE} onClick={() => setEdite(n.id)}><Pencil size={16} aria-hidden />{n.n ? t.modifier : t.annoter}</button>}
              <button type="button" className={TEXTE} onClick={() => { poser((xs) => xs.filter((y) => y.id !== n.id)); setEnleve(n); }}><Trash2 size={16} aria-hidden />{t.supprimer}</button>
            </div>
          </li>
        ))}
      </ul>
      <div role="status">{enleve && <p className="py-2 text-base">{t.supprimee} <button type="button" className={TEXTE} onClick={() => { poser((xs) => [...xs, enleve]); setEnleve(null); }}>{t.annuler}</button></p>}</div>
    </>
  );
}

function BoutonWord({ chapitres, locale }: { chapitres: ChapitreNomme[]; locale: Locale }) {
  const t = getSuiviDict(locale);
  const adresse = (c: string, s: string) => `${location.origin}${BASE}/${locale}/${PATHS.learn}cours/${c}/${s ? `#${s}` : ""}`;
  return <button type="button" className={VIDE} onClick={() => telechargerWord("notes-grand-livre.docx", t.notesWordTitre, notesWord(MES_NOTES.lire(), chapitres, { titre: t.notesWordTitre, source: t.notesWordSource, note: t.note, adresse }))}><Download size={18} aria-hidden />{t.word}</button>;
}

/** Dans l'onglet du livre : toutes les notes, chapitre par chapitre. Rien tant qu'il n'y en a pas. */
export function MesNotes({ chapitres, locale }: { chapitres: ChapitreNomme[]; locale: Locale }) {
  const t = getSuiviDict(locale), notes = useNotes(), [touche, setTouche] = useState(false);
  if (!notes.length && !touche) return null;
  return (
    <details data-testid="mes-notes" className="mt-3 rounded-xl border border-line bg-surface px-4 no-print" onToggle={() => setTouche(true)}>
      <summary className="flex min-h-14 cursor-pointer items-center gap-3 text-base font-semibold"><NotebookPen size={20} aria-hidden className="shrink-0 text-accent" />{t.notes} ({notes.length})</summary>
      <div className="pb-4">
        {notes.length > 0 && <BoutonWord chapitres={chapitres} locale={locale} />}
        <Liste notes={ranger(notes, chapitres.map((c) => c.id))} locale={locale} chapitres={chapitres} />
      </div>
    </details>
  );
}

/** Dans un chapitre : la barre qui suit la sélection, les passages surlignés et la liste des notes. */
export function NotesChapitre({ id, sections, chapitres, locale }: { id: string; sections: SectionNommee[]; chapitres: ChapitreNomme[]; locale: Locale }) {
  const t = getSuiviDict(locale), toutes = useNotes(), notes = ranger(toutes.filter((n) => n.c === id), [id], sections.map((s) => s.id));
  const [choix, setChoix] = useState<ReturnType<typeof selection>>(null), [ecrit, setEcrit] = useState(false), [libre, setLibre] = useState(false), [refus, setRefus] = useState(false);
  useEffect(() => {
    if (ecrit) return; // pendant la saisie, le passage choisi ne bouge plus
    let attente = 0;
    const suivre = () => { clearTimeout(attente); attente = window.setTimeout(() => setChoix(selection(sections)), 250); };
    document.addEventListener("selectionchange", suivre);
    return () => { clearTimeout(attente); document.removeEventListener("selectionchange", suivre); };
  }, [ecrit, sections]);
  // surlignage natif du navigateur : le texte du livre n'est pas modifié. Sans cette fonction, la liste des notes suffit.
  useEffect(() => {
    if (typeof Highlight === "undefined" || !CSS.highlights) return;
    const rs = toutes.filter((n) => n.c === id && n.q).map(plageDe).filter((r) => r !== null);
    if (rs.length) CSS.highlights.set("oat-notes", new Highlight(...rs)); else CSS.highlights.delete("oat-notes");
    return () => { CSS.highlights.delete("oat-notes"); };
  }, [toutes, id]);
  const ajouter = (n: string, x: ReturnType<typeof selection>) => {
    const garde = MES_NOTES.poser([...MES_NOTES.lire(), { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, c: id, ...(x ?? { s: "", t: "", d: 0, q: "", v: "" }), n, j: new Date().toISOString().slice(0, 10) }]);
    setRefus(!garde); setChoix(null); setEcrit(false); setLibre(false);
    window.getSelection()?.removeAllRanges();
  };
  const voir = (n: Note) => {
    const r = plageDe(n);
    if (!r) { document.getElementById(n.s)?.scrollIntoView(); return; }
    window.scrollTo({ top: window.scrollY + r.getBoundingClientRect().top - window.innerHeight / 3 });
  };
  return (
    <>
      <section id="mes-notes" aria-labelledby="mes-notes-titre" className="mt-6 scroll-mt-24 rounded-xl border border-line bg-surface p-4 no-print" data-testid="notes-chapitre">
        <h2 id="mes-notes-titre" className="flex items-center gap-2 font-display text-lg font-semibold"><NotebookPen size={20} aria-hidden className="shrink-0 text-accent" />{t.notes}{notes.length > 0 && ` (${notes.length})`}</h2>
        <p className="mt-1 max-w-[70ch] text-base">{t.notesAide}</p>
        {refus && <p role="alert" className="mt-2 max-w-[70ch] text-base font-semibold text-critical-ink">{t.refus}</p>}
        <Liste notes={notes} locale={locale} voir={voir} chapitres={chapitres} />
        {libre ? <div className="mt-3 max-w-[70ch]"><Saisie depart="" locale={locale} enregistrer={(x) => ajouter(x, null)} annuler={() => setLibre(false)} /></div> : (
          <div className="mt-3 flex flex-wrap gap-3"><button type="button" className={VIDE} onClick={() => setLibre(true)}><Pencil size={18} aria-hidden />{t.noteLibre}</button>{toutes.length > 0 && <BoutonWord chapitres={chapitres} locale={locale} />}</div>
        )}
      </section>
      {choix && (
        <div role="region" aria-label={t.selection} data-testid="barre-notes" className="fixed inset-x-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 mx-auto max-w-lg rounded-xl border border-line bg-surface p-3 shadow-lg md:bottom-6 no-print">
          {ecrit ? <Saisie depart="" locale={locale} enregistrer={(x) => ajouter(x, choix)} annuler={() => { setEcrit(false); setChoix(null); }} /> : (
            // le bouton ne doit pas effacer la sélection avant d'agir
            <div className="flex flex-wrap gap-2 *:flex-1" onPointerDown={(e) => e.preventDefault()}>
              <button type="button" className={PLEIN} onClick={() => ajouter("", choix)}><Highlighter size={18} aria-hidden />{t.surligner}</button>
              <button type="button" className={VIDE} onClick={() => setEcrit(true)}><Pencil size={18} aria-hidden />{t.noter}</button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
