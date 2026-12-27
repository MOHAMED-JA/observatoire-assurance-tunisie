/** Figures des chapitres « métier » : carte des risques, frise, plan d'une usine. */
import { typo } from "@/lib/cours/typo";
import type { Frise, Matrice } from "@/lib/cours/types";
import { largeur, Lignes, type Cadre } from "./outils";

/** Couleur d'une case selon probabilité × gravité. */
const zone = (n: number) => (n >= 15 ? "c-m-fort" : n >= 8 ? "c-m-moyen" : "c-m-faible");

export function FigMatrice({ w, corps, papier, data }: Cadre & { data: Matrice }) {
  const c = corps * 0.92, etroit = w < 470 && !papier, cote = etroit ? Math.min(w, 380) : Math.min(w * 0.5, 340), marge = c * 2.5, k = (cote - marge) / 5, h0 = k * 5 + marge;
  const cases = new Map<string, number[]>();
  data.items.forEach((i, n) => { const id = `${i.f}-${i.g}`; cases.set(id, [...(cases.get(id) ?? []), n]); });
  const rang = data.items.map((i, n) => ({ ...i, n, note: i.f * i.g })), pas = c * 1.75, lh = pas * rang.length, h = Math.ceil(etroit ? h0 + 12 + lh : Math.max(h0, lh + 6));
  const lx = etroit ? 0 : cote + 24, ly = etroit ? h0 + 12 : Math.max(0, (h0 - marge - lh) / 2);
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={typo(`${data.alt} ${data.items.map((i) => `${i.nom} : probabilité ${i.f}, gravité ${i.g}`).join(" ; ")}.`)}>
      {[1, 2, 3, 4, 5].map((f) => [1, 2, 3, 4, 5].map((g) => <rect key={`${f}${g}`} className={zone(f * g)} x={marge + (f - 1) * k + 1} y={(5 - g) * k + 1} width={k - 2} height={k - 2} rx={3} />))}
      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}>
          <text className="c-tx2" x={marge + (v - 0.5) * k} y={5 * k + c * 1.05} fontSize={c * 0.9} textAnchor="middle">{v}</text>
          <text className="c-tx2" x={marge - c * 0.45} y={(5.5 - v) * k + c * 0.35} fontSize={c * 0.9} textAnchor="end">{v}</text>
        </g>
      ))}
      <text className="c-tx c-fort" x={marge + 2.5 * k} y={5 * k + c * 2.2} fontSize={c} textAnchor="middle">Probabilité</text>
      <text className="c-tx c-fort" transform={`translate(${c * 0.75} ${2.5 * k}) rotate(-90)`} fontSize={c} textAnchor="middle">Gravité</text>
      {[...cases].map(([id, ns]) => ns.map((n, j) => {
        const { f, g } = data.items[n]!, R = Math.min(k * 0.3, c * 0.95), x = marge + (f - 0.5) * k + (j - (ns.length - 1) / 2) * R * 1.7, y = (5.5 - g) * k;
        return <g key={`${id}-${n}`}><circle className="c-m-pt" cx={x} cy={y} r={R} /><text className="c-m-n" x={x} y={y + c * 0.36} fontSize={c} textAnchor="middle">{n + 1}</text></g>;
      }))}
      {rang.map((i, n) => (
        <g key={i.nom} transform={`translate(${lx} ${ly + n * pas})`}>
          <circle className="c-m-pt" cx={c * 0.8} cy={c * 0.8} r={c * 0.8} /><text className="c-m-n" x={c * 0.8} y={c * 1.15} fontSize={c * 0.9} textAnchor="middle">{n + 1}</text>
          <text className="c-tx" x={c * 2.1} y={c * 1.17} fontSize={c}>{typo(i.nom)}</text>
          <text className="c-tx c-fort" x={(etroit ? w : w - lx) - 2} y={c * 1.17} fontSize={c} textAnchor="end">{i.note}</text>
        </g>
      ))}
    </svg>
  );
}

export function FigFrise({ data }: { data: Frise }) {
  return (
    <ol className="c-frise" aria-label={typo(data.alt)}>
      {data.items.map((i) => <li key={`${i.an}${i.t}`} className={`c-fr-${i.c}`}><time>{typo(i.an)}</time><div><b>{typo(i.t)}</b><span>{typo(i.x)}</span></div></li>)}
    </ol>
  );
}

/** Usine de meubles vue du dessus. Repère interne 640 × 330, étiquettes à la taille du texte. */
export function FigPlanUsine({ w, corps, alt }: Cadre & { alt: string }) {
  const u = w / 640, c = Math.min(corps * 0.92, 25 * u), X = (v: number) => v * u, h = Math.ceil(330 * u);
  const bat = (x: number, y: number, l: number, H: number, cle: string, t: string[]) => (
    <g key={t[0]}><rect className={cle} x={X(x)} y={X(y)} width={X(l)} height={X(H)} />
      <Lignes x={X(x + l / 2)} y={X(y + H / 2) - (t.length - 1) * c * 0.65 + c * 0.35} t={t} corps={c} ancre="middle" className="c-tx c-fort" /></g>
  );
  const eau = "Réserve d'eau", porte = "Porte bloquée", pompiers = "Pompiers";
  return (
    <svg className="c-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={typo(alt)}>
      <rect className="c-u-sol" x={1} y={1} width={w - 2} height={h - 2} rx={6} />
      {bat(40, 90, 170, 150, "c-u-feu", ["Atelier", "bois"])}
      {bat(210, 90, 130, 150, "c-u-feu", ["Finition", "vernis"])}
      {bat(352, 90, 170, 150, "c-u-ok", ["Dépôt", "6 millions"])}
      <rect className="c-u-mur" x={X(340)} y={X(82)} width={X(12)} height={X(166)} />
      <rect className="c-u-porte" x={X(337)} y={X(182)} width={X(18)} height={X(34)} />
      <path className="c-t-cout" fill="none" strokeWidth={1.75} d={`M${X(346)} ${X(217)}V${X(268)}`} />
      <text className="c-tx c-fort" x={X(346)} y={X(268) + c * 1.15} fontSize={c} textAnchor="middle">{porte}</text>
      <circle className="c-u-eau" cx={X(74)} cy={X(44)} r={X(24)} /><text className="c-tx" x={X(106)} y={X(44) + c * 0.35} fontSize={c}>{typo(eau)}</text>
      <path className="c-u-voie" d={`M${X(640)} ${X(44)}H${X(566)}V${X(285)}H${X(430)}`} strokeWidth={X(20)} />
      <text className="c-tx" x={X(545) - largeur(pompiers, c)} y={X(44) + c * 0.35} fontSize={c}>{pompiers}</text>
      <text className="c-tx2" x={X(40)} y={X(268) + c * 1.15} fontSize={c}>18 millions ensemble</text>
    </svg>
  );
}
