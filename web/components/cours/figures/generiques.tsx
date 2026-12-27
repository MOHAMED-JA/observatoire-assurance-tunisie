/** Figures génériques du cours : tout vient du bloc `figure` (champ `data`), rien n'est propre à un chapitre. */
import { nb, typo } from "@/lib/cours/typo";
import type { Barres, Colonnes, Empile, Etapes, Lignes as DLignes, Triangle, Unite } from "@/lib/cours/types";
import { borne, Bulle, couper, echelle, largeur, Lignes, type Cadre } from "./outils";

type P<T> = Cadre & { data: T; actif?: number | null; onActif?: (i: number | null) => void };

export const lire = (v: number, u: Unite, dec?: number): string => `${nb(v, dec)}${u === "%" ? "\u202f%" : u ? `\u00a0${u}` : ""}`;

/** Graduations rondes couvrant [min, max]. */
function graduer(min: number, max: number, n = 4): number[] {
  const brut = (max - min) / n || 1, p10 = 10 ** Math.floor(Math.log10(brut));
  const p = [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k >= brut - 1e-9) ?? 10 * p10;
  const out: number[] = [];
  for (let v = Math.floor(min / p + 1e-9) * p; ; v += p) { out.push(Number(v.toPrecision(12))); if (v >= max - 1e-9) break; }
  return out;
}

/** Barres horizontales : comparer des quantités ; la valeur est écrite au bout de chaque barre. */
export function FigBarres({ w, corps, papier, data }: P<Barres>) {
  const c = corps * 0.95, etroit = w < 430 && !papier, hb = corps * 1.25, dec = data.dec;
  const lblMax = etroit ? w : Math.min(w * 0.4, Math.max(...data.items.map((i) => largeur(typo(i.nom), c, i.fort))) + 10);
  const noms = data.items.map((i) => couper(typo(i.nom), lblMax - 8, c, i.fort));
  const vals = data.items.map((i) => lire(i.v, data.unite, dec)), lv = Math.max(...vals.map((v) => largeur(v, c, true))) + 8;
  const min = Math.min(0, ...data.items.map((i) => i.v)), max = Math.max(0, ...data.items.map((i) => i.v));
  const x0 = etroit ? 0 : lblMax, X = echelle(min, max, x0 + (min < 0 ? lv : 0), w - lv);
  const hauts = noms.map((n) => (etroit ? n.length * c * 1.3 + hb + corps * 0.9 : Math.max(hb, n.length * c * 1.3) + corps * 0.75));
  const ys = hauts.map((_, i) => hauts.slice(0, i).reduce((a, b) => a + b, 0)), h = Math.ceil(hauts.reduce((a, b) => a + b, 0));
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={typo(`${data.alt} ${data.items.map((i, k) => `${i.nom} : ${vals[k]}`).join(" ; ")}.`)}>
      {data.items.map((i, k) => {
        const y = ys[k]!, yb = etroit ? y + noms[k]!.length * c * 1.3 : y + (hauts[k]! - corps * 0.75 - hb) / 2, a = X(Math.min(0, i.v)), b = X(Math.max(0, i.v));
        const yt = etroit ? y + c : y + (hauts[k]! - corps * 0.75 - noms[k]!.length * c * 1.3) / 2 + c * 1.02;
        return (
          <g key={i.nom}>
            <Lignes x={0} y={yt} corps={c} className={i.fort ? "c-tx c-fort" : "c-tx"} t={noms[k]!} />
            <rect className={`c-f-${i.c ?? "prix"}`} x={a} y={yb} width={Math.max(1, b - a)} height={hb} rx={2} />
            <text className="c-tx c-fort" x={i.v < 0 ? a - 6 : b + 6} y={yb + hb / 2 + c * 0.35} fontSize={c} textAnchor={i.v < 0 ? "end" : "start"}>{vals[k]}</text>
          </g>
        );
      })}
      <line className="c-axe" x1={X(0)} x2={X(0)} y1={0} y2={h - corps * 0.5} />
    </svg>
  );
}

/** Colonnes : une grandeur sur des classes ordonnées (âges, nombres de sinistres, années). */
export function FigColonnes({ w, corps, papier, data, actif, onActif }: P<Colonnes>) {
  const c = corps * 0.95, h = papier ? 190 : Math.round(borne(w * 0.5, 230, 320)), n = data.items.length;
  const max = Math.max(...data.items.map((i) => i.v)), gr = graduer(0, max), haut = gr[gr.length - 1]!;
  const g = { l: Math.max(...gr.map((v) => largeur(lire(v, data.unite), c))) + 8, r: 2, t: corps * 1.6, b: corps * (data.axe ? 3.3 : 1.9) };
  const Y = echelle(0, haut, h - g.b, g.t), pasX = (w - g.l - g.r) / n, lb = Math.min(pasX * 0.74, 44);
  const saut = Math.max(1, Math.ceil((Math.max(...data.items.map((i) => largeur(i.nom, c))) + 6) / pasX));
  const tous = Math.max(...data.items.map((i) => largeur(nb(i.v, data.dec), c, true))) + 4 < pasX;
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={typo(data.alt)} onPointerLeave={onActif && (() => onActif(null))}>
      {gr.map((v) => <g key={v}><line className={v ? "c-grille" : "c-axe"} x1={g.l} x2={w - g.r} y1={Y(v)} y2={Y(v)} /><text className="c-tx2" x={g.l - 6} y={Y(v) + c * 0.35} fontSize={c} textAnchor="end">{lire(v, data.unite)}</text></g>)}
      {data.items.map((i, k) => {
        const x = g.l + pasX * (k + 0.5);
        return (
          <g key={`${i.nom}-${k}`} onPointerEnter={onActif && (() => onActif(k))}>
            <rect x={x - pasX / 2} y={g.t} width={pasX} height={h - g.b - g.t} fill="transparent" />
            <rect className={`c-f-${i.c ?? "prix"}`} x={x - lb / 2} y={Y(i.v)} width={lb} height={Math.max(i.v ? 1 : 0, Y(0) - Y(i.v))} rx={Math.min(3, lb / 4)} opacity={actif === null || actif === undefined || actif === k ? 1 : 0.55} />
            {(tous || actif === k) && <text className="c-tx c-fort c-halo" x={x} y={Y(i.v) - c * 0.4} fontSize={c} textAnchor="middle">{nb(i.v, data.dec)}</text>}
            {k % saut === 0 && <text className="c-tx2" x={x} y={h - g.b + c * 1.4} fontSize={c} textAnchor="middle">{typo(i.nom)}</text>}
          </g>
        );
      })}
      {data.axe && <text className="c-tx2" x={w - g.r} y={h - c * 0.35} fontSize={c} textAnchor="end">{typo(data.axe)}</text>}
    </svg>
  );
}

/** Courbes : une ou plusieurs séries sur la même échelle. */
export function FigLignes({ w, corps, papier, data, actif, onActif }: P<DLignes>) {
  const c = corps * 0.95, h = papier ? 200 : Math.round(borne(w * 0.52, 240, 330)), n = data.x.length;
  const abscisse = (x: string | number) => (typeof x === "number" && data.axe ? nb(x) : String(x));
  const vs = data.series.flatMap((s) => s.v.filter((v): v is number => v !== null));
  const gr = graduer(data.min ?? Math.min(0, ...vs), Math.max(...vs)), bas = gr[0]!, haut = gr[gr.length - 1]!;
  const fin = data.series.map((s) => { const k = s.v.findLastIndex((v) => v !== null); return { k, v: s.v[k]! }; });
  const g = { l: Math.max(...gr.map((v) => largeur(lire(v, data.unite), c))) + 8, r: Math.max(...fin.map((f) => largeur(nb(f.v, data.dec), c, true))) + 12, t: 10, b: corps * (data.axe ? 3.3 : 1.9) };
  const X = echelle(0, Math.max(1, n - 1), g.l + 6, w - g.r), Y = echelle(bas, haut, h - g.b, g.t);
  const saut = Math.max(1, Math.ceil((Math.max(...data.x.map((x) => largeur(abscisse(x), c))) + 10) / (X(1) - X(0))));
  // étiquettes de fin : écartées si elles se touchent
  const ye = fin.map((f) => Y(f.v)), ordre = ye.map((_, i) => i).sort((a, b) => ye[a]! - ye[b]!);
  for (let i = 1; i < ordre.length; i++) ye[ordre[i]!] = Math.max(ye[ordre[i]!]!, ye[ordre[i - 1]!]! + c * 1.2);
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={typo(data.alt)}
      onPointerMove={onActif && ((ev) => { const b = ev.currentTarget.getBoundingClientRect(); onActif(borne(Math.round((((ev.clientX - b.left) / b.width) * w - X(0)) / (X(1) - X(0))), 0, n - 1)); })}
      onPointerLeave={onActif && (() => onActif(null))}>
      {gr.map((v) => <g key={v}><line className={v ? "c-grille" : "c-axe"} x1={g.l} x2={w - g.r} y1={Y(v)} y2={Y(v)} /><text className="c-tx2" x={g.l - 6} y={Y(v) + c * 0.35} fontSize={c} textAnchor="end">{lire(v, data.unite)}</text></g>)}
      {data.x.map((x, i) => (n - 1 - i) % saut === 0 && <text key={i} className="c-tx2" x={X(i)} y={h - g.b + c * 1.4} fontSize={c} textAnchor="middle">{abscisse(x)}</text>)}
      {data.axe && <text className="c-tx2" x={w - g.r} y={h - c * 0.35} fontSize={c} textAnchor="end">{typo(data.axe)}</text>}
      {data.series.map((s, k) => {
        let leve = true;
        const d = s.v.map((v, i) => { if (v === null) { leve = true; return ""; } const p = `${leve ? "M" : "L"}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`; leve = false; return p; }).join("");
        return (
          <g key={s.nom}>
            <path className={`c-ligne c-t-${s.c}`} d={d} strokeDasharray={s.tirets ? "5 4" : undefined} />
            <circle className={`c-pt c-f-${s.c}`} cx={X(fin[k]!.k)} cy={Y(fin[k]!.v)} r={4} />
            <text className="c-tx c-fort" x={X(fin[k]!.k) + 8} y={ye[k]! + c * 0.35} fontSize={c}>{nb(fin[k]!.v, data.dec)}</text>
          </g>
        );
      })}
      {actif !== null && actif !== undefined && (
        <>
          <line className="c-reticule" x1={X(actif)} x2={X(actif)} y1={g.t} y2={h - g.b} />
          {data.series.map((s) => s.v[actif] !== null && <circle key={s.nom} className={`c-pt c-f-${s.c}`} cx={X(actif)} cy={Y(s.v[actif]!)} r={4.5} />)}
          <Bulle x={X(actif)} y={g.t} w={w} corps={corps} lignes={[{ t: abscisse(data.x[actif]!), fort: true }, ...data.series.map((s) => ({ t: typo(`${s.nom} : ${s.v[actif] === null ? "non disponible" : lire(s.v[actif]!, data.unite, data.dec)}`), cle: `c-f-${s.c}` }))]} />
        </>
      )}
    </svg>
  );
}

/** Barres empilées : la composition d'un total, une ligne par cas. */
export function FigEmpile({ w, corps, data }: P<Empile>) {
  const c = corps * 0.95, hb = corps * 2.1, pasY = c * 1.7 + hb + corps * 0.9, totaux = data.rows.map((r) => r.v.reduce((a, b) => a + b, 0));
  const X = echelle(0, Math.max(...totaux), 0, w), h = Math.ceil(pasY * data.rows.length - corps * 0.7);
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img"
      aria-label={typo(`${data.alt} ${data.rows.map((r) => `${r.nom} : ${r.v.map((v, i) => `${data.parts[i]!.nom} ${lire(v, data.unite, data.dec)}`).join(", ")}`).join(" ; ")}.`)}>
      {data.rows.map((r, k) => {
        const y = k * pasY;
        let s = 0;
        return (
          <g key={r.nom}>
            <text className="c-tx" x={0} y={y + c} fontSize={c}>{typo(r.nom)}</text>
            {!data.sansTotal && <text className="c-tx c-fort" x={w} y={y + c} fontSize={c} textAnchor="end">{lire(totaux[k]!, data.unite, data.dec)}</text>}
            {r.v.map((v, i) => {
              const a = X(s), b = X((s += v)), t = nb(v, data.dec);
              if (v <= 0) return null;
              return (
                <g key={i}>
                  <rect className={`c-f-${data.parts[i]!.c}`} x={a} y={y + c * 1.55} width={Math.max(1, b - a - 1.5)} height={hb} />
                  {largeur(t, c, true) + 8 < b - a && <text className="c-dans" x={a + 6} y={y + c * 1.55 + hb / 2 + c * 0.36} fontSize={c}>{t}</text>}
                </g>
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** Étapes numérotées, avec leur délai s'il y en a un. */
export function FigEtapes({ data }: { data: Etapes }) {
  return (
    <ol className={`c-etapes${data.cote ? " c-cote" : ""}`}>
      {data.etapes.map((e, i) => (
        <li key={e.t} className={`c-e-${e.c ?? "prix"}`}>
          {data.cote ? null : <i aria-hidden="true">{i + 1}</i>}
          <div><b>{typo(e.t)}</b><span>{typo(e.x)}</span></div>
          {e.quand && <em>{typo(e.quand)}</em>}
        </li>
      ))}
    </ol>
  );
}

/** Triangle de liquidation : cases observées, puis cases estimées. */
export function FigTriangle({ data }: { data: Triangle }) {
  return (
    <div className="c-triangle" tabIndex={0} role="region" aria-label={typo(data.alt)}>
      <table>
        <thead><tr><th scope="col">{typo(data.coin)}</th>{data.cols.map((x) => <th key={x} scope="col">{typo(x)}</th>)}</tr></thead>
        <tbody>{data.rows.map((r) => <tr key={r.nom}><th scope="row">{typo(r.nom)}</th>{r.v.map((v, i) => <td key={i} className={v === null ? "c-vide" : i >= r.vus ? "c-estime" : "c-vu"}>{v === null ? "" : nb(v, data.dec)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
