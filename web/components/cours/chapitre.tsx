import type { Bloc, Chapitre } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { BlocCours, ExercicePapier, termesDuBloc } from "./blocs";
import { Exercices } from "./exercices";
import { BandePrix, Strates } from "./figures/strates";
import { SITE, riche, titre } from "./inline";
import { Sommaire } from "./sommaire";

const Liste = ({ xs }: { xs: string[] }) => <ul>{xs.map((x, i) => <li key={i}>{riche(x)}</li>)}</ul>;

/** Un chapitre complet. `papier` : version imprimée, sans commandes ; sinon version du site, avec simulateurs et exercices interactifs. */
export function ChapitreCours({ ch, papier = false }: { ch: Chapitre; papier?: boolean }) {
  // chaque terme n'est traduit qu'à sa première apparition dans le chapitre
  const vus = new Set<string>();
  const bloc = (b: Bloc, k: number) => {
    const termes = termesDuBloc(b).filter((id) => !vus.has(id) && vus.add(id));
    return <BlocCours key={k} b={b} termes={termes} papier={papier} />;
  };
  const article = (
    <article className={`cours ${papier ? "c-papier" : "c-ecran"}`} lang="fr" id={papier ? `ch-${ch.numero}` : undefined}>
      <header className="c-ouverture">
        <div className="c-bandeau">
          <div className="c-titre">
            <p className="c-partie">{typo(ch.partie)}</p>
            <p className="c-numero"><span>Chapitre </span>{ch.numero}</p>
            <h1>{typo(ch.titre)}</h1>
            <p className="c-chapeau">{riche(ch.chapeau)}</p>
          </div>
          {papier ? <Strates e={ch.strates} w={250} h={499} corps={10.5} /> : <><Strates e={ch.strates} w={320} h={420} corps={14} debord={2000} /><BandePrix e={ch.strates} /></>}
        </div>
        <div className="c-entree">
          <div className="c-histoire">
            <h2>{typo(ch.ouverture.titre)}</h2>
            {ch.ouverture.blocs.map(bloc)}
            <p className="c-avis">{riche(ch.ouverture.note)}</p>
          </div>
          <aside className="c-objectifs"><h2>À la fin de ce chapitre, vous saurez</h2><Liste xs={ch.objectifs} /></aside>
          {papier && <p className="c-origine"><b>Observatoire Assurance Tunisie</b>Simulateurs et exercices en ligne : <a href={`${SITE}/`}>{SITE.split("/")[2]}/<wbr />{SITE.split("/")[3]}</a></p>}
        </div>
      </header>
      {!papier && <Sommaire entrees={[...ch.sections.map(({ id, n, titre: t }) => ({ id, n, titre: t })), { id: "essentiel", titre: "L'essentiel" }, { id: "exercices", titre: "Exercices" }, { id: "sources", titre: "Sources" }]} />}
      <div className="c-corps">
        {ch.sections.map((s) => (
          <section key={s.id} id={papier ? `s-${s.n.replace(".", "-")}` : s.id} className="c-section">
            <h2><span className="c-n-section">{s.n}</span>{titre(s.titre)}</h2>
            {s.blocs.map(bloc)}
          </section>
        ))}
      </div>
      <section className="c-essentiel" id="essentiel"><h2>L’essentiel</h2><Liste xs={ch.essentiel} /></section>
      <section className="c-exercices" id="exercices">
        <h2>Exercices</h2>
        {papier ? <ol>{ch.exercices.map((e, i) => <ExercicePapier key={e.titre} e={e} n={i + 1} />)}</ol> : <Exercices exercices={ch.exercices} cle={`oat-cours-${ch.id}`} />}
      </section>
      {papier && (
        <section className="c-corriges">
          <h2>Corrigés</h2>
          <ol>{ch.exercices.map((e, i) => <li key={e.titre}><h3><span>{i + 1}</span>{typo(e.titre)}</h3>{e.corrige.map((x, k) => <p key={k}>{riche(x)}</p>)}</li>)}</ol>
        </section>
      )}
      <section className="c-sources" id="sources">
        <h2>Sources</h2>
        <ul>
          {ch.sources.map((s) => <li key={s.titre}><b>{s.url ? <a href={s.url}>{typo(s.titre)}</a> : typo(s.titre)}</b>&nbsp;: {riche(s.detail)}.</li>)}
          {!papier && <li><b>Termes arabes</b>{typo(" : ceux du code des assurances et des textes officiels quand ils y figurent ; sinon, ceux des cours universitaires.")}</li>}
        </ul>
      </section>
    </article>
  );
  return papier ? article : <div className="c-cadre">{article}</div>;
}
