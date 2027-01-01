import type { Bloc, Chapitre } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { EPISODES } from "@/content/cours/jasmin";
import { NB_CHAPITRES } from "@/content/cours/plan";
import { BlocCours, ExercicePapier, termesDuBloc } from "./blocs";
import { Exercices } from "./exercices";
import { SITE, riche, titre } from "./inline";
import { ImageScene } from "./scenes/image";
import { Scene } from "./scenes/scene";
import { Sommaire } from "./sommaire";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const Liste = ({ xs }: { xs: string[] }) => <ul>{xs.map((x, i) => <li key={i}>{riche(x)}</li>)}</ul>;

/** Le fil rouge : un épisode de l'année chez Jasmin, compagnie fictive. Sur le site, on choisit avant de lire la suite. */
function EpisodeJasmin({ ch, papier }: { ch: Chapitre; papier: boolean }) {
  const e = EPISODES[ch.id], s = ch.sections.find((x) => x.id === e?.s);
  if (!e || !s) throw new Error(`Épisode absent ou section inconnue : ${ch.id}`);
  const suite = <><p>{riche(e.r)}</p><p className="c-regle">{typo("La règle :")} <a href={papier ? `#s-${s.n.replace(".", "-")}` : `#${s.id}`}>{typo(`section ${s.n}`)}</a>.</p></>;
  return (
    <section className="c-episode" id="jasmin" data-testid="episode">
      <p className="c-episode-n">{typo(`Un an chez Jasmin, épisode ${ch.numero} sur ${NB_CHAPITRES}`)}</p>
      <h2>{typo(e.t)}</h2>
      <p>{riche(e.x)}</p>
      <p className="c-a-vous"><strong>{riche(e.q)}</strong></p>
      {papier ? <div className="c-suite"><h3>Ce que Jasmin a fait</h3>{suite}</div> : <details><summary>Voir ce que Jasmin a fait</summary>{suite}</details>}
      <p className="c-fictif">{typo("Jasmin est une compagnie inventée. Ses clients et ses montants aussi.")}</p>
    </section>
  );
}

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
          <div className="c-image">{papier ? <Scene id={ch.id} /> : <ImageScene id={ch.id} tout />}</div>
          <div className="c-titre">
            <p className="c-numero">{typo(`Chapitre ${ch.numero}, partie « ${ch.partie} »`)}</p>
            <h1>{typo(ch.titre)}</h1>
            <p className="c-chapeau">{riche(ch.chapeau)}</p>
          </div>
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
      {!papier && <Sommaire chapitre={ch.id} entrees={[...ch.sections.map(({ id, n, titre: t }) => ({ id, n, titre: t })), { id: "essentiel", titre: "L'essentiel" }, { id: "jasmin", titre: "Un an chez Jasmin" }, { id: "exercices", titre: "Exercices" }, { id: "sources", titre: "Sources" }]} />}
      <div className="c-corps">
        {ch.sections.map((s) => (
          <section key={s.id} id={papier ? `s-${s.n.replace(".", "-")}` : s.id} className="c-section">
            <h2><span className="c-n-section">{s.n}</span>{titre(s.titre)}</h2>
            {s.blocs.map(bloc)}
          </section>
        ))}
      </div>
      <section className="c-essentiel" id="essentiel"><h2>L’essentiel</h2><Liste xs={ch.essentiel} />{!papier && ch.id !== "examen" && <p className="c-affiche-lien"><a href={`${BASE}/documents/fiches/${ch.id}.pdf`} download data-testid="fiche">{typo("Télécharger la fiche de révision (PDF, une page) : l'essentiel, les formules, les pièges")}</a></p>}{!papier && <p className="c-affiche-lien"><a href={`${BASE}/documents/affiches/${ch.id}.pdf`} download data-testid="affiche">{typo("Télécharger cette page en affiche (PDF, une page)")}</a></p>}</section>
      <EpisodeJasmin ch={ch} papier={papier} />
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
