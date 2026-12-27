import type { CSSProperties } from "react";
import type { Etage } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { echelle } from "./outils";

/** Téléphone : le même immeuble, couché en une bande. */
export const BandePrix = ({ e }: { e: Etage[] }) => <div className="c-bande-prix" aria-hidden="true">{e.map((x) => <i key={x.nom} className={`c-f-${x.c}`} style={{ flexGrow: x.v }} />)}</div>;

/** Ouverture d'un chapitre : un immeuble dont les étages suivent les proportions exactes d'un exemple du chapitre (le premier en bas).
 * `debord` : l'immeuble continue à droite du cadre, jusqu'au bord de l'écran. */
export function Strates({ e, w, h, corps, debord = 0 }: { e: Etage[]; w: number; h: number; corps: number; debord?: number }) {
  const g = w * 0.42, Y = echelle(0, e.reduce((s, x) => s + x.v, 0), h, 0);
  let bas = 0;
  return (
    <svg className="c-strates" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true">
      {e.map(({ nom, v, c }, i) => {
        const y1 = Y(bas), y0 = Y((bas += v)), m = (y0 + y1) / 2;
        return (
          <g key={nom} style={{ "--i": i } as CSSProperties}>
            <rect className={`c-f-${c}`} x={g} y={y0} width={w - g + debord} height={Math.max(1, y1 - y0 - 1.5)} />
            <line x1={0} x2={g - 6} y1={m} y2={m} />
            <text x={0} y={m - 4 < corps ? m + corps : m - 4} fontSize={corps}>{typo(nom)}</text>
          </g>
        );
      })}
    </svg>
  );
}
