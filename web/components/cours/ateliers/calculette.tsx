"use client";

import { riche } from "../inline";
import { FigBarres } from "../figures/generiques";
import { corpsEcran, useLargeur } from "../figure";
import { CALCULS } from "./calculs";
import { Atelier, Compte, Curseur, CurseurSaisi, useReglage, type AtelierProps } from "./outils";

/** Simulateur décrit par une fiche de `calculs.ts` : des curseurs, un compte détaillé, une phrase et parfois un graphique. */
export function Calculette({ id, ...p }: AtelierProps & { id: string }) {
  const f = CALCULS[id];
  if (!f) throw new Error(`Simulateur inconnu : ${id}`);
  const [v, setV] = useReglage(`oat-cours-${id}`, f.depart);
  const [ref, w] = useLargeur();
  const r = f.calcul(v);
  return (
    <Atelier {...p} id={id} revenir={v === f.depart ? undefined : () => setV(f.depart)}>
      <div className="c-commandes">
        {f.champs.map((c) => {
          const poser = (x: number) => setV({ ...v, [c.id]: x });
          return c.unite
            ? <CurseurSaisi key={c.id} label={c.nom} valeur={v[c.id]!} min={c.min} max={c.max} pas={c.pas} unite={c.unite} onChange={poser} />
            : <Curseur key={c.id} label={c.nom} valeur={v[c.id]!} min={c.min} max={c.max} pas={c.pas} lire={c.lire} onChange={poser} />;
        })}
      </div>
      {r.barres && <div ref={ref} className="c-dessin"><FigBarres w={w} corps={corpsEcran(w)} data={r.barres} /></div>}
      <Compte titre={p.titre} lignes={r.lignes} />
      <p className="c-lecture" aria-live="polite">{riche(r.phrase)}</p>
    </Atelier>
  );
}
