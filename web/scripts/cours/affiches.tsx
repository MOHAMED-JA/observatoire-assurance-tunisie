/** Une affiche par chapitre : une page A4 à accrocher au mur. Tout vient du livre, rien n'est récrit. */
import { Scene } from "@/components/cours/scenes/scene";
import { riche, SITE } from "@/components/cours/inline";
import { numero, IDS } from "@/content/cours/plan";
import { lireChapitre } from "@/content/cours/edition";
import { TERMES } from "@/lib/cours/termes";
import type { Chapitre } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { QUIET, qrGrid, qrPath } from "@/lib/qr";

/** Termes du chapitre : d'abord ceux qu'il définit, puis ceux des autres pages, dans l'ordre ; ceux qu'un chapitre précédent a déjà définis passent à la fin. */
function termes(ch: Chapitre): string[] {
  const s = JSON.stringify(ch.sections), definis = [...s.matchAll(/"terme":"([^"]+)"/g)].map((m) => m[1]!), cites = [...s.matchAll(/\[\[([^\]|]+)/g)].map((m) => m[1]!);
  const nombre = (id: string) => cites.filter((x) => x === id).length;
  return [...new Set([...definis, ...[...new Set(cites)].sort((a, b) => nombre(b) - nombre(a))])].filter((id) => id in TERMES).slice(0, 6);
}

const Affiche = ({ ch }: { ch: Chapitre }) => {
  const formule = ch.sections.flatMap((s) => s.blocs).find((b) => b.t === "formule"), adresse = `${SITE}/fr/apprendre/cours/${ch.id}/`;
  const grille = qrGrid(adresse)!, cote = grille.length + 2 * QUIET;
  return (
    <section className="cours c-affiche" id={`affiche-${ch.id}`}>
      <Scene id={ch.id} />
      <div className="c-affiche-corps">
        <h1>{typo(ch.titre)}</h1>
        <ul>{ch.essentiel.map((x) => <li key={x}>{riche(x)}</li>)}</ul>
        {formule?.t === "formule" && <p className="c-affiche-formule">{typo(formule.membre)} <i>=</i> {formule.facteurs.map((f, i) => <span key={f}>{i > 0 && <i> {formule.signe} </i>}{typo(f)}</span>)}</p>}
      </div>
      <footer>
        <dl>{termes(ch).map((id) => { const t = (TERMES as Record<string, { fr: string; ar: string; en: string }>)[id]!; return <div key={id}><dt>{typo(t.fr)}</dt><dd lang="en">{typo(t.en)}</dd><dd lang="ar" dir="rtl">{t.ar}</dd></div>; })}</dl>
        <div className="c-affiche-code">
          <svg viewBox={`0 0 ${cote} ${cote}`} aria-hidden="true"><path d={qrPath(grille)} /></svg>
          <p><b>{typo(`Chapitre ${numero(ch.id)} du Grand Livre de l'Assurance`)}</b>Visez le code pour lire le chapitre et refaire les exercices.</p>
        </div>
      </footer>
    </section>
  );
};
export const Affiches = () => <>{IDS.map((id) => <Affiche key={id} ch={lireChapitre(id)} />)}</>;
