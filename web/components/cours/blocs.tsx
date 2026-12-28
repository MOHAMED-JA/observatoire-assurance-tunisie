import type { ReactNode } from "react";
import { terme } from "@/lib/cours/termes";
import type { Bloc, Exercice } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { ATELIERS } from "./ateliers";
import { Calculette } from "./ateliers/calculette";
import { FIGURES } from "./figures";
import { Bilan, QuestionPapier, Quiz, ReponsesPapier } from "./examen";
import { FigureEcran, Legende } from "./figure";
import { Marge, riche, SITE, termesDe } from "./inline";

/** Adresse publique : les renvois restent valables dans le PDF. */

/** Colonne de texte sur papier : 122 mm. */
export const PAPIER = { w: 461, corps: 10, papier: true } as const;

/** Termes à traduire en marge du bloc. */
export function termesDuBloc(b: Bloc): string[] {
  switch (b.t) {
    case "definition": return [b.terme, ...termesDe(b.x)];
    case "p": case "atelier": return termesDe(b.x);
    case "liste": return termesDe(...b.items);
    case "calcul": return termesDe(b.intro, b.fin);
    case "loi": return termesDe(b.x, ...(b.items ?? []));
    case "erreur": return termesDe(b.x, b.faux.suite, b.juste.suite);
    case "tableau": return termesDe(...b.cols, ...b.rows.flat(), b.note);
    default: return [];
  }
}

const Etiquette = ({ children, tag }: { children: ReactNode; tag?: string }) => <p className="c-etiquette">{children}{tag && <span>{tag}</span>}</p>;

function Corps({ b, papier }: { b: Bloc; papier: boolean }) {
  switch (b.t) {
    case "p": return <p>{riche(b.x)}</p>;
    case "h3": return <h3>{riche(b.x)}</h3>;
    case "liste": return <ul className="c-liste">{b.items.map((x, i) => <li key={i}>{riche(x)}</li>)}</ul>;
    case "definition": return <div className="c-definition"><p><b>{typo(terme(b.terme).fr)}</b> {riche(b.x)}</p></div>;
    case "citation": return (
      <div className="c-citation"><blockquote>{typo(b.x)}</blockquote><p><b>{typo(b.auteur)}</b> <i lang="en">{b.origine}</i></p></div>
    );
    case "formule": return (
      <p className="c-formule"><b>{typo(b.membre)}</b> <i>=</i> {b.facteurs.map((f, i) => <span key={f}>{i > 0 && <i> {b.signe} </i>}<span>{typo(f)}</span></span>)}</p>
    );
    case "calcul": return (
      <section className="c-calcul">
        <Etiquette tag={b.reel ? "chiffres réels" : "chiffres fictifs"}>Exemple chiffré</Etiquette>
        <h4>{riche(b.titre)}</h4>
        {b.intro && <p>{riche(b.intro)}</p>}
        <dl>
          {b.lignes.map((l) => (
            <div key={l.nom} className={l.fort ? "c-res" : undefined}><dt>{typo(l.nom)}</dt><dd className="c-op">{typo(l.calcul)}</dd><dd>{typo(l.resultat)}</dd></div>
          ))}
        </dl>
        {b.fin && <p>{riche(b.fin)}</p>}
      </section>
    );
    case "loi": return (
      <section className="c-loi">
        <Etiquette>{b.ref.startsWith("Cour de cassation") ? "Ce que dit le juge" : "Ce que dit la loi"}</Etiquette>
        <h4>{riche(b.titre)}</h4>
        {b.x && <p>{riche(b.x)}</p>}
        {b.items && <ul className="c-liste">{b.items.map((x, i) => <li key={i}>{riche(x)}</li>)}</ul>}
        <p className="c-ref"><a href={b.texte.startsWith("http") ? b.texte : `${SITE}/fr/reglementation/${b.texte}/`}>{typo(b.ref)}</a></p>
      </section>
    );
    case "erreur": return (
      <section className="c-erreur">
        <Etiquette>Erreur fréquente</Etiquette>
        <h4>{riche(b.titre)}</h4>
        <p>{riche(b.x)}</p>
        <div className="c-duo">
          {([["faux", "Faux", b.faux], ["juste", "Juste", b.juste]] as const).map(([k, nom, v]) => (
            <div key={k} className={`c-${k}`}>
              <p className="c-verdict">
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d={k === "faux" ? "M4 4 12 12M12 4 4 12" : "M3 8.5 6.5 12 13 4.5"} /></svg>{nom}
              </p>
              <p className="c-op">{typo(v.calcul)}</p>
              <p>{riche(v.suite)}</p>
            </div>
          ))}
        </div>
      </section>
    );
    case "tableau": {
      const num = new Set(b.droite ?? []);
      return (
        <figure className={`c-tableau${num.size ? "" : " c-texte"}${b.total ? " c-total" : ""}`}>
          <figcaption><span>Tableau {b.n}</span> {riche(b.titre)}</figcaption>
          <table role="table">
            {b.largeurs && <colgroup>{b.largeurs.map((l, i) => <col key={i} style={{ width: `${l}%` }} />)}</colgroup>}
            <thead role="rowgroup"><tr role="row">{b.cols.map((c, i) => <th key={i} role="columnheader" scope="col" className={num.has(i) ? "c-n" : undefined}>{riche(c)}</th>)}</tr></thead>
            <tbody role="rowgroup">
              {b.rows.map((r, i) => (
                <tr key={i} role="row">
                  {r.map((x, k) => (k === 0
                    ? <th key={k} role="rowheader" scope="row">{riche(x)}</th>
                    : <td key={k} role="cell" data-col={typo(b.cols[k]!.replace(/\[\[[^\]|]*\|?([^\]]*)\]\]/g, "$1"))} className={num.has(k) ? "c-n" : undefined}>{riche(x)}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
          {b.note && <p className="c-note">{riche(b.note)}</p>}
        </figure>
      );
    }
    case "figure": return (
      <figure className="c-figure" id={`figure-${b.n.replace(".", "-")}`}>
        <figcaption><span>Figure {b.n}</span> {riche(b.titre)}</figcaption>
        <Legende id={b.id} data={b.data} />
        {papier ? <div className="c-dessin">{FIGURES[b.id]!.dessin({ ...PAPIER, data: b.data })}</div> : <FigureEcran id={b.id} data={b.data} />}
        {(b.note || b.source) && <p className="c-note">{riche(b.note ?? b.source!)}</p>}
      </figure>
    );
    case "quiz": return <Quiz s={b} />;
    case "bilan": return <Bilan series={b.series} />;
    case "atelier": { const A = ATELIERS[b.id]; return A ? <A titre={b.titre} x={b.x} /> : <Calculette id={b.id} titre={b.titre} x={b.x} />; }
  }
}

/** Un bloc du cours et ses traductions en marge. Sur papier, un simulateur devient un renvoi en marge vers le site. */
export function BlocCours({ b, termes, papier }: { b: Bloc; termes: string[]; papier: boolean }) {
  if (b.t === "atelier" && papier) return <aside className="c-marge c-enligne"><p><b>À essayer en ligne</b>{typo(b.titre)}</p></aside>;
  // un bloc par question : la page peut se couper entre deux questions
  if (b.t === "quiz" && papier) return <>{b.questions.map((q) => <div key={q.n} className="c-bloc c-b-question"><QuestionPapier q={q} /></div>)}</>;
  if (b.t === "bilan" && papier) return <>{b.series.map((s) => <div key={s.id} className="c-bloc c-b-reponses"><ReponsesPapier s={s} /></div>)}</>;
  return <div className={`c-bloc c-b-${b.t}`}><Marge ids={termes} /><Corps b={b} papier={papier} /></div>;
}

/** Exercice sur papier : l'énoncé et des lignes à compléter. */
export function ExercicePapier({ e, n }: { e: Exercice; n: number }) {
  return (
    <li className="c-exercice">
      <h3><span>{n}</span>{typo(e.titre)}</h3>
      <p>{riche(e.enonce)}</p>
      <p className="c-champs">{e.reponses.map((r) => <span key={r.label}>{riche(r.label)}&nbsp;: <i /> {r.unite}</span>)}</p>
    </li>
  );
}
