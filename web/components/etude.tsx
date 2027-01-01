"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { Check, CheckCircle2, ExternalLink, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { lireNombre } from "@/lib/apprendre";
import { CHAPITRE, corriger, ecrire, ETAPES, meilleur, MES_ETUDES, montants, reponse, type Etape, type Etude, type Medianes, type Verdict } from "@/lib/etude";
import { numberFormat, pctSign, type Locale } from "@/lib/format";
import { remplir } from "@/lib/i18n-apprendre";
import { getEtudeDict } from "@/lib/i18n-etude";
import { PATHS } from "@/lib/nav";
import { cn } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const CHAMP = "h-11 rounded-xl border border-line bg-surface px-3 text-base text-ink outline-none hover:border-accent focus-visible:border-accent";

function Dossier({ e, med, locale }: { e: Etude; med: Medianes[number]; locale: Locale }) {
  const t = getEtudeDict(locale), v = montants(e), reussies = useSyncExternalStore(MES_ETUDES.suivre, MES_ETUDES.lire, MES_ETUDES.vide)[e.cle] ?? [];
  const [i, setI] = useState(0), [saisie, setSaisie] = useState(""), [verdict, setVerdict] = useState<Verdict | "invalide" | null>(null), [vues, setVues] = useState<Etape[]>([]), [ouvert, setOuvert] = useState(false);
  const titre = useRef<HTMLHeadingElement>(null);
  const c = e.etapes[i]!, x = t.e[c], r = reponse(c, v), m = med[c];
  const nf = (n: number, d: number) => numberFormat(locale, { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
  const pct = (n: number) => `${nf(n, 1)}${pctSign(locale)}`, mdt = (n: number) => nf(n / 1e6, 3);
  const aller = (k: number) => { setI(k); setSaisie(""); setVerdict(null); setOuvert(false); requestAnimationFrame(() => titre.current?.focus({ preventScroll: true })); };
  const verifier = () => {
    const n = lireNombre(saisie);
    if (n === null) { setVerdict("invalide"); return; }
    const w = corriger(c, v, n);
    setVerdict(w);
    if (w.ok) { setOuvert(true); if (!reussies.includes(c)) MES_ETUDES.poser({ ...MES_ETUDES.lire(), [e.cle]: [...reussies, c] }); }
  };
  const bon = m ? meilleur(c, r, m.v) : null;
  const fini = e.etapes.every((k) => reussies.includes(k) || vues.includes(k)), manquent = ETAPES.filter((k) => !e.etapes.includes(k));
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div>
        <h3 className="text-base font-semibold">{t.comptes}</h3>
        <p className="text-sm text-ink-2">{t.mdt}</p>
        <table className="mt-2 w-full text-sm" data-testid="etude-comptes">
          <thead><tr className="border-b border-line text-ink-2"><th scope="col" className="py-2 text-start font-medium">{t.poste}</th><th scope="col" className="py-2 ps-2 text-end font-medium">{e.annee}</th><th scope="col" className="py-2 ps-2 text-end font-medium">{e.annee - 1}</th></tr></thead>
          <tbody>
            {e.postes.map((p) => (
              <tr key={p.code} className="border-b border-line align-top">
                <th scope="row" className="py-2 text-start font-normal">{p.nom}{p.src[0] && <a href={p.src[0][1] ? `${p.src[0][0]}#page=${p.src[0][1]}` : p.src[0][0]} target="_blank" rel="noopener" data-testid="etude-source"
                  className="ms-2 inline-flex items-center gap-1 text-xs text-accent hover:underline">{p.src[0][1] ? remplir(t.page, { p: p.src[0][1] }) : t.source}<ExternalLink size={12} aria-hidden /></a>}</th>
                <td className="num py-2 ps-2 text-end font-medium" dir="ltr">{mdt(p.n)}</td>
                <td className="num py-2 ps-2 text-end text-ink-2" dir="ltr">{p.n1 === null ? "" : mdt(p.n1)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {manquent.length > 0 && <p className="mt-2 text-sm text-ink-2">{remplir(t.absent, { x: manquent.map((k) => t.e[k].nom).join(locale === "ar" ? "، " : ", ") })}</p>}
      </div>
      <div className="min-w-0">
        <ol className="flex flex-wrap gap-2" aria-label={t.etapes}>
          {e.etapes.map((k, n) => {
            const ok = reussies.includes(k);
            return <li key={k}><button type="button" onClick={() => aller(n)} aria-current={n === i ? "step" : undefined} aria-label={`${n + 1}. ${t.e[k].nom}${ok ? `, ${t.reussie}` : ""}`} data-testid={`etude-etape-${n + 1}`} data-ok={ok}
              className={cn("grid size-11 cursor-pointer place-items-center rounded-full border text-base font-semibold", n === i ? "border-accent bg-accent text-accent-ink" : ok ? "border-good text-good-ink" : "border-line hover:border-accent")}>{ok && n !== i ? <Check size={18} aria-hidden /> : n + 1}</button></li>;
          })}
        </ol>
        <p className="mt-2 text-sm text-ink-2" data-testid="etude-score">{remplir(t.score, { s: reussies.length, n: e.etapes.length })}</p>
        <div data-testid="etude-question" data-code={c}>
          <p className="mt-4 text-sm text-ink-2">{remplir(t.etape, { i: i + 1, n: e.etapes.length })}</p>
          <h3 ref={titre} tabIndex={-1} className="text-lg font-semibold outline-none">{x.nom}</h3>
          <p id="etude-q" className="mt-1 text-base leading-relaxed">{x.q}</p>
          <form className="mt-3 flex flex-wrap items-end gap-2" onSubmit={(ev) => { ev.preventDefault(); verifier(); }}>
            <label className="grid gap-1 text-sm text-ink-2">{t.reponse}
              <input inputMode="decimal" autoComplete="off" value={saisie} aria-describedby="etude-q" onChange={(ev) => { setSaisie(ev.target.value); setVerdict(null); }} data-testid="etude-saisie" className={cn(CHAMP, "w-40")} /></label>
            <Button type="submit" className="h-11" data-testid="etude-verifier">{t.verifier}</Button>
            <Button type="button" variant="outline" className="h-11" aria-expanded={ouvert} aria-controls="etude-correction" onClick={() => { setOuvert(!ouvert); if (!vues.includes(c)) setVues([...vues, c]); }} data-testid="etude-voir">{ouvert ? t.cacher : t.voir}</Button>
          </form>
          <div aria-live="polite" data-testid="etude-verdict">
            {verdict === "invalide" ? <p className="mt-2 text-sm text-critical-ink">{t.invalide}</p> : verdict && (
              <p className="mt-3 flex items-start gap-2 text-base">{verdict.ok ? <CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0 text-good-ink" /> : <XCircle size={20} aria-hidden className="mt-0.5 shrink-0 text-critical-ink" />}
                <span><strong className="font-semibold">{verdict.ok ? t.juste : t.faux}</strong>{!verdict.ok && <> {verdict.piege ? t.p[verdict.piege] : t.cherche}</>}</span></p>
            )}
          </div>
          <div id="etude-correction" hidden={!ouvert} data-testid="etude-correction" className="mt-4 rounded-xl bg-surface-2 p-4 text-base leading-relaxed"><dl className="grid gap-3">
            <div><dt className="text-sm font-semibold">{t.formule}</dt><dd>{x.f}</dd></div>
            <div><dt className="text-sm font-semibold">{t.calcul}</dt><dd dir="ltr" className={cn("num break-words", locale === "ar" && "text-right")}>{ecrire(c, v, mdt)}</dd></div>
            <div><dt className="text-sm font-semibold">{t.resultat}</dt><dd className="num text-xl font-semibold" data-testid="etude-resultat">{pct(r)}</dd></div>
            <div><dt className="text-sm font-semibold">{t.lecture}</dt><dd>{remplir(x.lire, { v: nf(r, 1) })}{m && <> {remplir(t.mediane, { n: m.n, m: pct(m.v) })}</>}{bon !== null && <> {remplir(bon ? t.mieux : t.moins, { nom: e.nom })}</>}</dd></div>
          </dl>
            <a href={`${BASE}/${locale}/${PATHS.learn}cours/${CHAPITRE[c]}/`} className="mt-2 inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-4">{t.chapitre}</a>
          </div>
          {i < e.etapes.length - 1 && (ouvert || (verdict !== "invalide" && verdict?.ok)) && <Button type="button" className="mt-3 h-11" onClick={() => aller(i + 1)} data-testid="etude-suivante">{t.suivante}</Button>}
        </div>
      </div>
      {fini && (
        <div className="lg:col-span-2" data-testid="etude-bilan">
          <h3 className="text-lg font-semibold">{t.bilan}</h3>
          <p className="text-base text-ink-2">{t.bilanIntro}</p>
          <table className="mt-2 w-full max-w-2xl text-sm">
            <thead><tr className="border-b border-line text-ink-2"><th scope="col" className="py-2 text-start font-medium">{t.ratio}</th><th scope="col" className="py-2 ps-2 text-end font-medium">{e.nom}</th><th scope="col" className="py-2 ps-2 text-end font-medium">{t.med}</th></tr></thead>
            <tbody>{e.etapes.map((k) => <tr key={k} className="border-b border-line"><th scope="row" className="py-2 text-start font-normal">{t.e[k].nom}</th><td className="num py-2 ps-2 text-end font-medium">{pct(reponse(k, v))}</td><td className="num py-2 ps-2 text-end text-ink-2">{med[k] ? pct(med[k].v) : ""}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Étude d'une vraie compagnie, ratio par ratio. */
export function EtudeGuidee({ etudes, medianes, locale }: { etudes: Etude[]; medianes: Medianes; locale: Locale }) {
  const t = getEtudeDict(locale), [cle, setCle] = useState(etudes[0]?.cle ?? "");
  const e = etudes.find((x) => x.cle === cle) ?? etudes[0];
  const annees = [...new Set(etudes.map((x) => x.annee))], noms = [...new Map(etudes.map((x) => [x.cle.split("-")[0]!, x.nom])).entries()].sort((a, b) => a[1].localeCompare(b[1], "fr"));
  const choisir = (id: string, a: number) => setCle((etudes.find((x) => x.cle === `${id}-${a}`) ?? etudes.find((x) => x.cle.startsWith(`${id}-`)))!.cle);
  const id = e?.cle.split("-")[0];
  return (
    <Card aria-labelledby="etude-titre" data-testid="etude" className="mb-6">
      <CardHeader><div><CardTitle id="etude-titre">{t.titre}</CardTitle><CardDescription className="max-w-2xl">{t.intro}</CardDescription></div></CardHeader>
      {!e ? <p className="text-sm text-ink-2">{t.aucune}</p> : (
        <>
          <div className="mb-5 flex flex-wrap gap-3">
            <label className="grid gap-1 text-sm text-ink-2">{t.compagnie}<select value={id} onChange={(ev) => choisir(ev.target.value, e.annee)} className={cn(CHAMP, "max-w-full")} data-testid="etude-compagnie">{noms.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
            <label className="grid gap-1 text-sm text-ink-2">{t.annee}<select value={e.annee} onChange={(ev) => choisir(id!, Number(ev.target.value))} className={CHAMP} data-testid="etude-annee">{annees.filter((a) => etudes.some((x) => x.cle === `${id}-${a}`)).map((a) => <option key={a} value={a}>{a}</option>)}</select></label>
          </div>
          <Dossier key={e.cle} e={e} med={medianes[e.annee] ?? {}} locale={locale} />
        </>
      )}
    </Card>
  );
}
