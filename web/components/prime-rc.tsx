"use client";

import Link from "next/link";
import { useId, useState, type ReactNode } from "react";
import { quittance, TAUX_TAXE, TAUX_VICTIMES } from "@/lib/cours/prime";
import { colon, pctSign, fmtNumber, unitD, type Locale } from "@/lib/format";
import { getPrimeRcDict } from "@/lib/i18n-prime-rc";
import { avecCharge, avecPoids, avecPuissance, classeNouveau, classePleine, echelle, PUISSANCES, TRACTEURS, tarifRc, USAGES, type Tracteur, type Usage } from "@/lib/prime-rc";
import { Card, CardTitle } from "./ui/card";

const CHAMP = "mt-1 block h-12 w-full rounded-lg border border-line bg-surface px-3 text-base text-ink focus-visible:border-accent";
const nombre = (s: string) => (/^\s*\d+([.,]\d+)?\s*$/.test(s) ? Number(s.replace(",", ".")) : Number.NaN);
const ecrire = (s: string, v: Record<string, string>) => Object.entries(v).reduce((x, [k, y]) => x.replace(`{${k}}`, y), s);

function Liste({ label, valeur, options, onChange, aide }: { label: string; valeur: string; options: [string, string][]; onChange: (v: string) => void; aide?: string }) {
  const id = useId();
  return (
    <div>
      <label className="text-[15px] font-medium">{label}<select value={valeur} aria-describedby={aide && id} onChange={(e) => onChange(e.target.value)} className={`${CHAMP} cursor-pointer`}>{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      {aide && <p id={id} className="mt-1 text-sm text-ink-2">{aide}</p>}
    </div>
  );
}
function Poids({ label, valeur, onChange, erreur }: { label: string; valeur: string; onChange: (v: string) => void; erreur: string | null }) {
  const id = useId();
  return (
    <div>
      <label className="text-[15px] font-medium">{label}<input inputMode="decimal" autoComplete="off" value={valeur} aria-invalid={!!erreur} aria-describedby={erreur ? id : undefined} onChange={(e) => onChange(e.target.value)} className={CHAMP} /></label>
      {erreur && <p id={id} className="mt-1 text-sm font-medium text-critical-ink">{erreur}</p>}
    </div>
  );
}

/** Prime de responsabilité civile, tous les usages de la circulaire, ligne par ligne. */
export function PrimeRc({ locale, liens }: { locale: Locale; liens: { tarif: string; bonus: string; cours: string } }) {
  const t = getPrimeRcDict(locale);
  const [usage, setUsage] = useState<Usage>("prive"), [puissance, setPuissance] = useState("2"), [poids, setPoids] = useState("3"), [charge, setCharge] = useState("6");
  const [tracteur, setTracteur] = useState<Tracteur>("I-roues"), [gros, setGros] = useState("non"), [classe, setClasse] = useState("8");
  const changer = (u: Usage) => {
    // changer d'usage garde la classe jusqu'à 7 ; au-delà, elle devient 7 (décision de 2019) ; un nouvel assuré reste un nouvel assuré
    const c = Number(classe), avant = usage === "deuxroues" ? null : classeNouveau(usage);
    if (u !== "deuxroues") setClasse(String(c === avant ? classeNouveau(u) : Math.min(c, echelle(u)!.length)));
    setUsage(u);
  };
  const p = nombre(poids), c = nombre(charge), v = { usage, puissance: Number(puissance), poids: avecPoids(usage) ? p : 0, charge: c, tracteur, gros: gros === "oui" };
  const erreurPoids = avecPoids(usage) && !(p >= 0.1 && p <= 60) ? t.erreurPoids : null;
  const demandeCharge = !erreurPoids && avecCharge(v), erreurCharge = demandeCharge && !(c > 0 && c < p) ? t.erreurCharge : null;
  const bm = echelle(usage), n = (x: number, d = 3) => fmtNumber(x, locale, d) ?? "", pct = (x: number) => `${n(x * 100, 0)}${pctSign(locale)}`;
  const r = erreurPoids || erreurCharge ? null : tarifRc(v), q = r && quittance(r.base, bm ? bm[Number(classe) - 1]! : 1, 2027);
  const lignes: { nom: string; detail: string; montant: string; fort?: boolean }[] = r && q ? [
    { nom: t.tarif, detail: t.tarifDetail, montant: n(r.depart) },
    ...(r.tonnes ? [{ nom: t.supplement, detail: ecrire(t.supplementDetail, { t: n(r.tonnes, 2), p: n(r.parTonne, 0) }), montant: n(r.base - r.depart) }] : []),
    { nom: t.bonus, detail: bm ? ecrire(t.classeN, { n: classe }) : t.sansBonus, montant: `× ${pct(q.coef)}` },
    { nom: t.prime, detail: t.primeDetail, montant: n(q.prime), fort: true },
    { nom: t.taxe, detail: pct(TAUX_TAXE), montant: n(q.taxe) }, { nom: t.victimes, detail: pct(TAUX_VICTIMES), montant: n(q.victimes) },
    { nom: t.attestation, detail: t.attestationDetail, montant: n(q.attestation) }, { nom: t.assures, detail: t.assuresDetail, montant: n(q.assures) },
  ] : [];
  const Lien = ({ to, children }: { to: string; children: ReactNode }) => <Link href={to} className="font-medium text-accent underline underline-offset-4">{children}</Link>;
  return (
    <Card id="prime-rc" data-testid="prime-rc" className="scroll-mt-32">
      <CardTitle>{t.titre}</CardTitle>
      <p className="mt-1 max-w-[70ch] text-base leading-relaxed">{t.intro}</p>
      <div className="mt-5 grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-4 no-print">
          <Liste label={t.usage} valeur={usage} options={USAGES.map((u) => [u, t.usages[u]])} onChange={(x) => changer(x as Usage)} />
          {avecPoids(usage) && <Poids label={t.poids} valeur={poids} onChange={setPoids} erreur={erreurPoids} />}
          {demandeCharge && <Poids label={t.charge} valeur={charge} onChange={setCharge} erreur={erreurCharge} />}
          {avecPuissance(v) && <Liste label={t.puissance} valeur={puissance} options={PUISSANCES.map((x, i) => [String(i), t.cv(x)])} onChange={setPuissance} />}
          {usage === "tracteur" && <Liste label={t.type} valeur={tracteur} options={(Object.keys(TRACTEURS) as Tracteur[]).map((x) => [x, t.types[x]])} onChange={(x) => setTracteur(x as Tracteur)} aide={t.typeAide} />}
          {usage === "deuxroues" && <Liste label={t.cylindree} valeur={gros} options={[["non", t.petit], ["oui", t.gros]]} onChange={setGros} />}
          {bm && <Liste label={t.classe} valeur={classe} options={bm.map((x, i) => { const k = i + 1, s = k === classeNouveau(usage) ? t.nouveau : k === classePleine(usage) ? t.pleine : null; return [String(k), `${k}${colon(locale)} ${pct(x)}${s ? ` (${s})` : ""}`]; })} onChange={setClasse} />}
        </div>
        {q && r && (
          <div aria-live="polite">
            <p className="text-[15px] font-medium">{t.total}</p>
            <p className="font-display text-4xl font-semibold tabular-nums" data-testid="prime-rc-total">{n(q.total)} <span className="text-xl">{unitD(locale)}</span></p>
            <p className="text-sm text-ink-2">{t.totalNote}</p>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {lignes.map((l) => (
                <div key={l.nom} className="flex items-baseline justify-between gap-4 py-2.5"><dt className={l.fort ? "text-base font-semibold" : "text-base"}>{l.nom} <span className="block text-sm font-normal text-ink-2">{l.detail}</span></dt><dd className={`shrink-0 text-base tabular-nums ${l.fort ? "font-semibold" : ""}`}><bdi dir="ltr">{l.montant}</bdi></dd></div>
              ))}
            </dl>
          </div>
        )}
      </div>
      <div className="mt-5 max-w-[75ch] space-y-3 text-[15px] leading-relaxed">
        {r?.autre !== undefined && <p data-testid="prime-rc-ecart"><strong className="block font-semibold">{t.ecart}</strong>{ecrire(usage === "tiers" ? t.ecartTiers : t.ecartAgricole, { x: n(r.autre) })}</p>}
        {(usage === "agricole" || usage === "tracteur") && <p>{t.agricole}</p>}
        <p>{t.absents}</p>
        <p className="text-ink-2">{t.note}</p>
        <p>{t.source} <Lien to={liens.tarif}>{t.sourceTarif}</Lien> ; <Lien to={liens.bonus}>{t.sourceBonus}</Lien>. <Lien to={liens.cours}>{t.comprendre}</Lien></p>
      </div>
    </Card>
  );
}
