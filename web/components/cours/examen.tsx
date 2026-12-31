"use client";

import { useSyncExternalStore } from "react";
import { lireReponses, recommencer, repondre, reponsesVides, suivre } from "@/lib/cours/examen";
import type { Question, Serie } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { Attestation } from "./attestation";
import { riche } from "./inline";

const LETTRES = ["A", "B", "C"];
const useReponses = () => useSyncExternalStore(suivre, lireReponses, reponsesVides);
/** Du chapitre de l'examen vers la section à relire. */
const Renvoi = ({ q }: { q: Question }) => <a href={`../${q.revoir.c}/#${q.revoir.s}`}>{typo(`${q.revoir.n} ${q.revoir.titre}`)}</a>;

/** Une série de questions : la correction apparaît dès la réponse. */
export function Quiz({ s }: { s: Serie }) {
  const r = useReponses();
  return (
    <ol className="c-quiz" data-testid={`quiz-${s.id}`}>
      {s.questions.map((q) => {
        const v = r[q.n], vu = v !== undefined;
        return (
          <li key={q.n} data-verdict={vu ? (v === q.bonne ? "juste" : "faux") : undefined}>
            <fieldset>
              <legend><span>{q.n}</span>{riche(q.q)}</legend>
              {q.choix.map((x, k) => (
                <label key={x} data-etat={!vu ? undefined : k === q.bonne ? "bonne" : k === v ? "mauvaise" : "autre"}>
                  <input type="radio" name={`question-${q.n}`} checked={v === k} onChange={() => repondre(q.n, k)} />
                  <b>{LETTRES[k]}</b><span>{riche(x)}</span>
                </label>
              ))}
            </fieldset>
            <div aria-live="polite">{vu && <p className="c-pourquoi"><b>{v === q.bonne ? "Juste." : `La bonne réponse est ${LETTRES[q.bonne]}.`}</b> {riche(q.pourquoi)}{v !== q.bonne && <> À relire : <Renvoi q={q} />.</>}</p>}</div>
          </li>
        );
      })}
    </ol>
  );
}

/** Score général, score par série et sections à relire. */
export function Bilan({ series }: { series: Serie[] }) {
  const r = useReponses(), toutes = series.flatMap((s) => s.questions);
  const faites = toutes.filter((q) => r[q.n] !== undefined).length, justes = toutes.filter((q) => r[q.n] === q.bonne).length;
  const revoir = [...new Map(toutes.filter((q) => r[q.n] !== undefined && r[q.n] !== q.bonne).map((q) => [`${q.revoir.c}#${q.revoir.s}`, q])).values()];
  return (
    <div className="c-bilan" data-testid="examen-bilan">
      <p className="c-total" aria-live="polite">{typo(faites ? `${justes} sur ${toutes.length}` : "Aucune réponse pour l'instant")}</p>
      {faites > 0 && faites < toutes.length && <p>{typo(`Il reste ${toutes.length - faites} question${toutes.length - faites > 1 ? "s" : ""}.`)}</p>}
      <dl>
        {series.map((s) => {
          const n = s.questions.filter((q) => r[q.n] === q.bonne).length;
          return <div key={s.id}><dt><a href={`#${s.id}`}>{typo(s.titre.replace(/^.* : /, "").replace(/^./, (x) => x.toUpperCase()))}</a></dt><dd><i aria-hidden="true"><i style={{ width: `${(n / s.questions.length) * 100}%` }} /></i>{typo(`${n} / ${s.questions.length}`)}</dd></div>;
        })}
      </dl>
      {revoir.length > 0 && <><h4>{revoir.length > 1 ? `${revoir.length} sections à relire` : "Une section à relire"}</h4><ul className="c-liste">{revoir.map((q) => <li key={q.n}><Renvoi q={q} /></li>)}</ul></>}
      {faites === toutes.length && !revoir.length && <p>Tout est juste. Expliquez maintenant une réponse à quelqu’un qui n’est pas du métier.</p>}
      <Attestation series={series} reponses={r} />
      {faites > 0 && <button type="button" className="c-lien" onClick={recommencer}>Effacer mes réponses</button>}
      <p className="c-note">Vos réponses restent sur cet appareil.</p>
    </div>
  );
}

/** Sur papier : l'énoncé d'une question, puis, à la fin, les réponses expliquées. */
export const QuestionPapier = ({ q }: { q: Question }) => (
  <div className="c-question">
    <p><b>{q.n}.</b> {riche(q.q)}</p>
    <ul>{q.choix.map((x, k) => <li key={x}><b>{LETTRES[k]}</b>{riche(x)}</li>)}</ul>
  </div>
);
export const ReponsesPapier = ({ s }: { s: Serie }) => (
  <div className="c-reponses">
    <h4>{typo(s.titre)}</h4>
    <ol>{s.questions.map((q) => <li key={q.n}><b>{q.n}. {LETTRES[q.bonne]}</b> {riche(q.pourquoi)} <i>{typo(`Section ${q.revoir.n}.`)}</i></li>)}</ol>
  </div>
);
