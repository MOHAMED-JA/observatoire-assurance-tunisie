"use client";

import { useEffect, useId, useState } from "react";
import type { Exercice, Reponse } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { riche } from "./inline";

/** « 1 234,5 DT » → 1234.5 */
export const lireNombre = (s: string): number => {
  const x = s.replace(/[\s\u00a0\u202f]|DT|MD|%/gi, "").replace(",", ".");
  return /^[+-]?\d+(\.\d+)?$/.test(x) ? Number(x) : Number.NaN;
};
/** Juste à un centime de dinar (ou un centième de point) près. */
export const estJuste = (saisie: string, r: Reponse): boolean => Math.abs(lireNombre(saisie) - r.valeur) < 0.0105;

type Etat = { saisies: string[]; verifie: boolean; corrige: boolean };
const vide = (e: Exercice): Etat => ({ saisies: e.reponses.map(() => ""), verifie: false, corrige: false });
const reussi = (e: Exercice, s: Etat) => s.verifie && e.reponses.every((r, i) => estJuste(s.saisies[i] ?? "", r));

function Un({ e, n, s, set }: { e: Exercice; n: number; s: Etat; set: (x: Partial<Etat>) => void }) {
  const id = useId(), ok = reussi(e, s), pret = s.saisies.some((x) => x.trim());
  return (
    <li className="c-exercice" data-reussi={ok || undefined} data-testid={`exercice-${n}`}>
      <h3><span>{n}</span>{typo(e.titre)}</h3>
      <p>{riche(e.enonce)}</p>
      <form onSubmit={(ev) => { ev.preventDefault(); if (pret) set({ verifie: true }); }}>
        <div className="c-champs">
          {e.reponses.map((r, i) => {
            const v = s.saisies[i] ?? "", juste = s.verifie && v.trim() ? estJuste(v, r) : null;
            return (
              <div key={r.label} data-verdict={juste === null ? undefined : juste ? "juste" : "faux"}>
                <label htmlFor={`${id}-${i}`}>{riche(r.label)}</label>
                <span className="c-saisie"><input id={`${id}-${i}`} inputMode="decimal" autoComplete="off" value={v} aria-describedby={`${id}-${i}-v`}
                  onChange={(ev) => set({ saisies: s.saisies.map((x, k) => (k === i ? ev.target.value : x)), verifie: false })} /><i>{r.unite}</i></span>
                <span className="c-verdict" id={`${id}-${i}-v`} aria-live="polite">
                  {juste !== null && <><svg viewBox="0 0 16 16" aria-hidden="true"><path d={juste ? "M3 8.5 6.5 12 13 4.5" : "M4 4 12 12M12 4 4 12"} /></svg>{juste ? "Juste" : "À revoir"}</>}
                </span>
              </div>
            );
          })}
        </div>
        <div className="c-actions">
          <button type="submit" className="c-bouton" disabled={!pret}>Vérifier</button>
          <button type="button" className="c-lien" aria-expanded={s.corrige} aria-controls={`${id}-c`} onClick={() => set({ corrige: !s.corrige })}>{s.corrige ? "Masquer le corrigé" : "Voir le corrigé"}</button>
        </div>
      </form>
      <div className="c-corrige" id={`${id}-c`} hidden={!s.corrige}>{e.corrige.map((x, k) => <p key={k}>{riche(x)}</p>)}</div>
    </li>
  );
}

/** Exercices du site : on saisit sa réponse, on la vérifie, puis on ouvre le corrigé. Les réponses restent sur l'appareil. */
export function Exercices({ exercices, cle }: { exercices: Exercice[]; cle: string }) {
  const [etats, setEtats] = useState<Etat[]>(() => exercices.map(vide));
  useEffect(() => {
    try {
      const lu = JSON.parse(localStorage.getItem(cle) ?? "null") as Etat[] | null;
      if (Array.isArray(lu) && lu.length === exercices.length && lu.every((x, i) => Array.isArray(x?.saisies) && x.saisies.length === exercices[i]!.reponses.length)) setEtats(lu.map((x) => ({ ...x, corrige: false })));
    } catch { /* stockage refusé ou illisible : les exercices repartent de zéro */ }
  }, [cle, exercices]);
  const set = (i: number) => (x: Partial<Etat>) => setEtats((a) => {
    const b = a.map((s, k) => (k === i ? { ...s, ...x } : s));
    try { localStorage.setItem(cle, JSON.stringify(b)); } catch { /* même remarque */ }
    return b;
  });
  const n = exercices.filter((e, i) => reussi(e, etats[i]!)).length;
  return (
    <>
      <p className="c-score" aria-live="polite">{n === exercices.length ? "Tous les exercices sont réussis." : typo(n ? `${n} exercice${n > 1 ? "s" : ""} réussi${n > 1 ? "s" : ""} sur ${exercices.length}.` : `${exercices.length} exercices. Écrivez votre réponse, vérifiez-la, puis ouvrez le corrigé.`)}</p>
      <ol>{exercices.map((e, i) => <Un key={e.titre} e={e} n={i + 1} s={etats[i]!} set={set(i)} />)}</ol>
    </>
  );
}
