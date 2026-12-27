import type { ReactNode } from "react";
import { terme } from "@/lib/cours/termes";
import { typo } from "@/lib/cours/typo";

export const SITE = "https://mohamed-ja.github.io/observatoire-assurance-tunisie";
const MARQUES = /\*\*(.+?)\*\*|\[\[([^\]|]+)(?:\|([^\]]+))?\]\]|\[([^\]]+)\]\(([^)\s]+)\)|(?<![\p{L}\d])_([^_]+)_(?![\p{L}\d])/u;

/** 1er, 2e, 113 bis : le suffixe des nombres ordinaux passe en exposant. */
const ordinaux = (s: string, k: number): ReactNode[] =>
  s.split(/(?<=\d)(er|e)(?![\p{L}\d])/u).map((x, i) => (i % 2 ? <sup key={`${k}-${i}`}>{x}</sup> : x));

function noeuds(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  let reste = s;
  for (let k = 0; reste; k++) {
    const m = MARQUES.exec(reste);
    if (!m) { out.push(...ordinaux(reste, k)); break; }
    if (m.index) out.push(...ordinaux(reste.slice(0, m.index), k));
    if (m[1] !== undefined) out.push(<strong key={k}>{noeuds(m[1])}</strong>);
    else if (m[2] !== undefined) out.push(<dfn key={k} className="c-terme">{m[3] ?? terme(m[2]).fr}</dfn>);
    else if (m[4] !== undefined) out.push(<a key={k} href={/^(https?:|#)/.test(m[5]!) ? m[5] : `${SITE}/fr/${m[5]}/`}>{m[4]}</a>);
    else out.push(<em key={k}>{m[6]}</em>);
    reste = reste.slice(m.index + m[0].length);
  }
  return out;
}

/** Texte du cours : **gras**, _italique_, [[terme]] ou [[terme|texte affiché]], [texte](lien). */
export const riche = (s: string): ReactNode[] => noeuds(typo(s));

/** Titre : coupé de préférence après les deux-points. */
export const titre = (s: string): ReactNode => typo(s).split(/(?<=\u00a0:) /).map((x, i) => <span key={i}>{i > 0 && " "}<span className="c-ligne-titre">{x}</span></span>);

/** Termes techniques cités dans ces textes, dans l'ordre, une seule fois chacun. */
export const termesDe = (...textes: (string | undefined)[]): string[] =>
  [...new Set(textes.flatMap((s) => [...(s ?? "").matchAll(/\[\[([^\]|]+)/g)].map((m) => m[1]!)))];

/** Traductions en marge (papier, grand écran) ou sous le paragraphe (téléphone). */
export function Marge({ ids }: { ids: string[] }) {
  if (!ids.length) return null;
  return (
    <aside className="c-marge" aria-label="Vocabulaire">
      {ids.map((id) => {
        const t = terme(id);
        return (
          <p key={id} className="c-mot">
            <b>{typo(t.fr)}</b>
            <span lang="ar" dir="rtl">{t.ar}</span>
            <span lang="en">{typo(t.en)}</span>
          </p>
        );
      })}
    </aside>
  );
}
