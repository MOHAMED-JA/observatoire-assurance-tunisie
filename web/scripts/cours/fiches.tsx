/** Une fiche par chapitre : une page A4 à imprimer et à garder sous la main. L'essentiel, toutes les formules, un calcul, les pièges, les mots. Tout vient du livre. */
import { riche, SITE } from "@/components/cours/inline";
import { numero, IDS } from "@/content/cours/plan";
import { lireChapitre } from "@/content/cours/edition";
import { TERMES } from "@/lib/cours/termes";
import type { Bloc, Chapitre } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { QUIET, qrGrid, qrPath } from "@/lib/qr";

type De<T extends Bloc["t"]> = Extract<Bloc, { t: T }> & { n: string };
const du = <T extends Bloc["t"]>(ch: Chapitre, t: T): De<T>[] => ch.sections.flatMap((s) => s.blocs.filter((b) => b.t === t).map((b) => ({ ...b, n: s.n }) as unknown as De<T>));

const longueur = (e: Chapitre["exercices"][number]) => e.enonce.length + e.corrige.join("").length;

const Fiche = ({ ch }: { ch: Chapitre }) => {
  const formules = du(ch, "formule"), calculs = du(ch, "calcul"), erreurs = du(ch, "erreur"), mots = du(ch, "definition");
  // le calcul le plus court à lire : trois lignes au moins, sept au plus
  const calcul = calculs.find((c) => c.lignes.length >= 3 && c.lignes.length <= 7) ?? calculs[0];
  const exo = [...ch.exercices].sort((a, b) => longueur(a) - longueur(b))[0];
  const adresse = `${SITE}/fr/apprendre/cours/${ch.id}/`, grille = qrGrid(adresse)!, cote = grille.length + 2 * QUIET;
  return (
    <section className="cours c-fiche" id={`fiche-${ch.id}`}>
      <header><p>Chapitre {numero(ch.id)}</p><h1>{typo(ch.titre)}</h1></header>
      <div className="c-fiche-corps">
        <section><h2>L’essentiel</h2><ul>{ch.essentiel.map((x) => <li key={x}>{riche(x)}</li>)}</ul></section>
        {formules.length > 0 && <section className="c-f-formules"><h2>{formules.length > 1 ? "Les formules" : "La formule"}</h2>
          {formules.map((f) => <p key={f.membre}><b>{typo(f.membre)}</b> <i>=</i> {f.facteurs.map((x, i) => <span key={x}>{i > 0 && <i> {f.signe} </i>}{typo(x)}</span>)}<small>{f.n}</small></p>)}</section>}
        {erreurs.length > 0 && <section className="c-f-pieges"><h2>{erreurs.length > 1 ? "Les pièges" : "Le piège"}</h2>
          {erreurs.map((e) => <div key={e.titre}><h3>{riche(e.titre)}<small>{e.n}</small></h3><p>{riche(e.x)}</p><p className="c-f-faux"><b>Non</b> {riche(e.faux.calcul)}</p><p className="c-f-juste"><b>Oui</b> {riche(e.juste.calcul)}<span className="c-f-suite">{typo(". ")}{riche(e.juste.suite)}</span></p></div>)}</section>}
        {calcul && <section className="c-f-calcul"><h2>Un calcul à savoir refaire</h2><h3>{riche(calcul.titre)}<small>{calcul.n}</small></h3>
          <table><tbody>{calcul.lignes.map((l) => <tr key={l.nom} className={l.fort ? "c-fort" : undefined}><th scope="row">{riche(l.nom)}{l.calcul && <span>{riche(l.calcul)}</span>}</th><td>{riche(l.resultat)}</td></tr>)}</tbody></table></section>}
        {exo && <section className="c-f-exo"><h2>Un exercice</h2><h3>{riche(exo.titre)}</h3><p>{riche(exo.enonce)}</p><p className="c-f-corrige"><b>Corrigé</b> {exo.corrige.map((x, i) => <span key={x}>{i > 0 && " "}{riche(x)}</span>)}</p></section>}
        {mots.length > 0 && <section className="c-f-mots"><h2>Les mots</h2><dl>{mots.map((m) => { const t = (TERMES as Record<string, { fr: string; ar: string }>)[m.terme]!; return <div key={m.terme}><dt>{typo(t.fr)} <bdi lang="ar" dir="rtl">{t.ar}</bdi></dt><dd>{riche(m.x)}</dd></div>; })}</dl></section>}
      </div>
      <footer>
        <svg viewBox={`0 0 ${cote} ${cote}`} aria-hidden="true"><path d={qrPath(grille)} /></svg>
        <p><b>Le Grand Livre de l’Assurance</b>Les petits numéros renvoient aux sections. Visez le code pour lire le chapitre et faire ses {ch.exercices.length} exercices.</p>
        <p className="c-f-nom">Mohamed Aziz Jaouadi</p>
      </footer>
    </section>
  );
};
/** L'examen n'a rien à résumer. */
export const AVEC_FICHE = IDS.filter((id) => id !== "examen");
export const Fiches = () => <>{AVEC_FICHE.map((id) => <Fiche key={id} ch={lireChapitre(id)} />)}</>;
