"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Layers, RotateCcw } from "lucide-react";
import type { Reponse } from "@/lib/cours/recherche";
import { avancer, cleDe, compter, jourDe, MES_CARTES, noter, seance } from "@/lib/cours/revision";
import type { Locale } from "@/lib/format";
import { getSuiviDict } from "@/lib/i18n-suivi";
import { PATHS } from "@/lib/nav";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const PLEIN = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg bg-accent px-5 text-base font-semibold text-accent-ink";
const VIDE = "inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 text-base font-semibold hover:bg-surface-2";
const TEXTE = "inline-flex min-h-11 cursor-pointer items-center text-[15px] font-medium text-accent underline underline-offset-4";

/** Cartes tirées des questions-réponses : on répond de tête, on retourne la carte, on dit si l'on savait. */
export function CartesRevision({ themes, locale }: { themes: { id: string; titre: string; questions: Reponse[] }[]; locale: Locale }) {
  const t = getSuiviDict(locale);
  const cartes = useSyncExternalStore(MES_CARTES.suivre, MES_CARTES.lire, MES_CARTES.vide);
  const [jour, setJour] = useState(0), [theme, setTheme] = useState(""), [effacer, setEffacer] = useState(false);
  const [file, setFile] = useState<string[] | null>(null), [ouverte, setOuverte] = useState(false);
  const [bilan, setBilan] = useState({ total: 0, ratees: [] as string[] });
  const suite = useRef<HTMLButtonElement>(null);
  useEffect(() => setJour(jourDe(new Date())), []);
  const parCle = useMemo(() => new Map(themes.flatMap((x) => x.questions).map((e) => [cleDe(e.q), e])), [themes]);
  const cles = useMemo(() => themes.filter((x) => !theme || x.id === theme).flatMap((x) => x.questions).map((e) => cleDe(e.q)), [themes, theme]);
  const n = compter(cles, cartes, jour), prete = seance(cles, cartes, jour);
  const k = file?.[0], e = k === undefined ? undefined : parCle.get(k);
  const commencer = () => { const j = jourDe(new Date()), f = seance(cles, MES_CARTES.lire(), j); setJour(j); setFile(f); setOuverte(false); setBilan({ total: f.length, ratees: [] }); };
  const dire = (su: boolean) => {
    MES_CARTES.poser({ ...MES_CARTES.lire(), [k!]: noter(cartes[k!], su && !bilan.ratees.includes(k!), jourDe(new Date())) });
    if (!su && !bilan.ratees.includes(k!)) setBilan({ ...bilan, ratees: [...bilan.ratees, k!] });
    setFile(avancer(file!, su)); setOuverte(false);
  };
  // le clavier suit la carte : la même place sert à la retourner, puis à répondre
  useEffect(() => { if (file) suite.current?.focus({ preventScroll: true }); }, [file, ouverte]);

  return (
    <section id="cartes" aria-labelledby="cartes-titre" data-testid="cartes" className="mb-8 scroll-mt-24 rounded-xl border border-line bg-surface p-4 sm:p-5 no-print">
      <h2 id="cartes-titre" className="flex items-center gap-2 font-display text-xl font-semibold leading-snug"><Layers size={20} aria-hidden className="shrink-0 text-accent" />{t.cartes}</h2>
      {!file && (
        <>
          <p className="mt-2 max-w-[70ch] text-base leading-relaxed">{t.cartesIntro}</p>
          <p className="mt-3 text-base" data-testid="cartes-compte"><strong className="font-semibold">{n.dues ? t.aRevoir.replace("{n}", String(n.dues)) : t.aucune}</strong><span className="block text-ink-2">{t.retenues.replace("{n}", String(n.retenues)).replace("{t}", String(cles.length))}</span></p>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 basis-64 text-[15px] font-medium">{t.theme}
              <select value={theme} onChange={(ev) => setTheme(ev.target.value)} className="mt-1 block h-12 w-full cursor-pointer rounded-lg border border-line bg-surface px-3 text-base text-ink">
                <option value="">{t.tous}</option>{themes.map((x) => <option key={x.id} value={x.id} lang="fr">{x.titre}</option>)}
              </select>
            </label>
            {prete.length > 0 && <button type="button" className={PLEIN} onClick={commencer}>{t.commencer}</button>}
          </div>
          {!prete.length && <p className="mt-3 text-base">{t.rienDePlus}</p>}
          {n.vues > 0 && <p className="mt-3">{effacer
            ? <button type="button" className={TEXTE} onClick={() => { MES_CARTES.poser({}); setEffacer(false); }}>{t.confirmer}</button>
            : <button type="button" className={TEXTE} onClick={() => setEffacer(true)}>{t.effacer}</button>}</p>}
        </>
      )}
      {file && e && (
        <div className="mt-3" data-testid="carte">
          <div className="flex flex-wrap items-center justify-between gap-x-4"><p className="text-[15px] text-ink-2">{t.reste.replace("{n}", String(file.length))}{!cartes[k!] && `. ${t.premiere}`}</p><button type="button" className={TEXTE} onClick={() => setFile(null)}>{t.arreter}</button></div>
          <div dir="ltr" lang="fr" aria-live="polite" className="mt-1 min-h-44 rounded-lg bg-surface-2 p-5">
            <p className="max-w-[60ch] font-display text-xl font-semibold leading-snug">{e.q}</p>
            {ouverte && <><p className="mt-4 max-w-[65ch] text-lg leading-relaxed" data-testid="carte-reponse">{e.r}</p><a href={`${BASE}/${locale}/${PATHS.learn}cours/${e.lien}`} className={`mt-1 ${TEXTE}`}><span dir="auto" lang={locale}>{t.section.replace("{n}", e.sn)}</span></a></>}
          </div>
          <div className="mt-3 flex flex-wrap gap-3 *:flex-1 *:basis-40">
            {ouverte
              ? <><button type="button" className={VIDE} onClick={() => dire(false)}><RotateCcw size={18} aria-hidden />{t.rate}</button><button ref={suite} type="button" className={PLEIN} onClick={() => dire(true)}><Check size={18} aria-hidden />{t.su}</button></>
              : <button ref={suite} type="button" className={PLEIN} onClick={() => setOuverte(true)}>{t.reponse}</button>}
          </div>
        </div>
      )}
      {file && !e && (
        <div className="mt-3" data-testid="cartes-fin" role="status">
          <p className="text-lg font-semibold">{t.fin}</p>
          <p className="mt-1 text-base">{t.finDetail.replace("{n}", String(bilan.total - bilan.ratees.length)).replace("{t}", String(bilan.total))}</p>
          <button type="button" className={`mt-4 ${VIDE}`} onClick={() => setFile(null)}>{t.encore}</button>
        </div>
      )}
    </section>
  );
}
