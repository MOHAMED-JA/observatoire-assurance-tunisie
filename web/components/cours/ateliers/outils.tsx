"use client";

import { useEffect, useId, useState, type CSSProperties, type ReactNode } from "react";
import { nb, typo } from "@/lib/cours/typo";
import { riche } from "../inline";

export interface AtelierProps { titre: string; x: string }

const memeForme = (a: unknown, b: unknown): boolean => {
  if (typeof a !== typeof b || a === null) return false;
  if (Array.isArray(b)) return Array.isArray(a) && a.length === b.length;
  return typeof b !== "object" || Object.entries(b as object).every(([k, x]) => typeof (a as Record<string, unknown>)[k] === typeof x);
};

/** Réglage d'un simulateur, gardé le temps de la visite : il survit à un rechargement de la page. */
export function useReglage<T>(cle: string, exemple: T): [T, (x: T) => void] {
  const [v, setV] = useState(exemple);
  useEffect(() => {
    try {
      const lu: unknown = JSON.parse(sessionStorage.getItem(cle) ?? "null");
      if (memeForme(lu, exemple)) setV(lu as T);
    } catch { /* stockage refusé ou illisible : le simulateur repart de l'exemple */ }
  }, [cle, exemple]);
  return [v, (x) => {
    setV(x);
    try { if (x === exemple) sessionStorage.removeItem(cle); else sessionStorage.setItem(cle, JSON.stringify(x)); } catch { /* même remarque */ }
  }];
}

/** Cadre commun des simulateurs : consigne, commandes, résultat. */
export function Atelier({ titre, x, id, children, revenir }: AtelierProps & { id: string; children: ReactNode; revenir?: () => void }) {
  return (
    <section className="c-atelier" id={`atelier-${id}`} aria-labelledby={`atelier-${id}-titre`} data-testid={`atelier-${id}`}>
      <div className="c-atelier-tete">
        <p className="c-etiquette">À vous d’essayer</p>
        <h4 id={`atelier-${id}-titre`}>{typo(titre)}</h4>
        <p>{riche(x)}</p>
      </div>
      {children}
      {revenir && <button type="button" className="c-lien" onClick={revenir}>Revenir à l’exemple du cours</button>}
    </section>
  );
}

export function Curseur({ label, valeur, min, max, pas, lire, onChange }: {
  label: string; valeur: number; min: number; max: number; pas: number; lire: (v: number) => string; onChange: (v: number) => void;
}) {
  const id = useId(), part = ((valeur - min) / (max - min)) * 100;
  return (
    <div className="c-curseur">
      <label htmlFor={id}>{typo(label)}</label>
      <output htmlFor={id}>{lire(valeur)}</output>
      <input id={id} type="range" min={min} max={max} step={pas} value={valeur} aria-valuetext={lire(valeur)}
        style={{ "--p": `${part}%` } as CSSProperties} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

/** Curseur dont la valeur s'écrit aussi au clavier, pour refaire un vrai dossier au dinar près. */
export function CurseurSaisi({ label, valeur, min, max, pas, unite, onChange }: { label: string; valeur: number; min: number; max: number; pas: number; unite: string; onChange: (v: number) => void }) {
  const id = useId(), [texte, setTexte] = useState<string | null>(null), part = Math.min(100, ((valeur - min) / (max - min)) * 100);
  const ecrire = (x: string) => {
    const s = x.replace(/[^\d]/g, "").slice(0, 9);
    setTexte(s);
    if (Number(s) >= min) onChange(Number(s));
  };
  return (
    <div className="c-curseur">
      <label htmlFor={id}>{typo(label)}</label>
      <span className="c-montant"><input id={id} type="text" inputMode="numeric" autoComplete="off" value={texte ?? nb(valeur)} onFocus={() => setTexte(String(valeur))} onBlur={() => setTexte(null)} onChange={(e) => ecrire(e.target.value)} /> {unite}</span>
      <input type="range" aria-label={typo(label)} min={min} max={max} step={pas} value={valeur} aria-valuetext={`${nb(valeur)} ${unite}`} style={{ "--p": `${part}%` } as CSSProperties} onChange={(e) => { setTexte(null); onChange(Number(e.target.value)); }} />
    </div>
  );
}

export function Choix<T extends string>({ label, valeur, options, onChange }: { label: string; valeur: T; options: readonly { v: T; t: string }[]; onChange: (v: T) => void }) {
  const id = useId();
  return (
    <div className="c-choix">
      <label htmlFor={id}>{typo(label)}</label>
      <select id={id} value={valeur} onChange={(e) => onChange(e.target.value as T)}>{options.map((o) => <option key={o.v} value={o.v}>{typo(o.t)}</option>)}</select>
    </div>
  );
}

/** Deux ou trois options visibles d'un coup d'œil. */
export function Bascule<T extends string>({ label, valeur, options, onChange }: { label: string; valeur: T; options: readonly { v: T; t: string }[]; onChange: (v: T) => void }) {
  const nom = useId();
  return (
    <fieldset className="c-bascule">
      <legend>{typo(label)}</legend>
      <div>{options.map((o) => <label key={o.v}><input type="radio" name={nom} value={o.v} checked={o.v === valeur} onChange={() => onChange(o.v)} /><span>{typo(o.t)}</span></label>)}</div>
    </fieldset>
  );
}

export interface LigneCompte { cle?: string; nom: string; calcul?: string; montant: string; fort?: boolean; dit?: string }
/** Compte détaillé, dans l'ordre du calcul. */
export function Compte({ lignes, titre }: { lignes: LigneCompte[]; titre: string }) {
  return (
    <dl className="c-compte" aria-label={titre}>
      {lignes.map((l) => (
        <div key={l.nom} className={l.fort ? "c-res" : undefined}>
          <dt>{l.cle && <i className={l.cle} aria-hidden="true" />}{typo(l.nom)}{l.dit && <span className="c-dit">{riche(l.dit)}</span>}</dt>
          <dd className="c-op">{l.calcul && typo(l.calcul)}</dd>
          <dd>{l.montant}</dd>
        </div>
      ))}
    </dl>
  );
}
