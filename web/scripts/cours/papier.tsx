/** Le cours en HTML statique, pour l'impression en PDF (voir construire.mjs). */
import { renderToStaticMarkup } from "react-dom/server";
import { ChapitreCours } from "@/components/cours/chapitre";
import { Scene } from "@/components/cours/scenes/scene";
import { lireChapitre } from "@/content/cours/edition";
import { NB_CHAPITRES, numero, PLAN } from "@/content/cours/plan";
import { NB_QUESTIONS, THEMES } from "@/content/cours/questions";
import { TERMES } from "@/lib/cours/termes";
import type { Chapitre } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";

const Couverture = () => (
  <section className="cours c-couverture">
    <Scene id="couverture" />
    <h1>Le Grand Livre de l’Assurance</h1>
    <p className="c-sous-titre">{typo(`Tout le métier, avec les textes et les chiffres de la Tunisie. ${NB_CHAPITRES} chapitres, du premier contrat aux comptes de la compagnie.`)}</p>
    <p className="c-public"><b>Observatoire Assurance Tunisie</b><span>{typo("Données arrêtées au 27 décembre 2026. Édition gratuite, licence CC BY 4.0.")}</span></p>
  </section>
);

const Table = ({ ids }: { ids: string[] }) => (
  <section className="cours c-table">
    <h2>Table des matières</h2>
    {PLAN.map((p, i) => (
      <div key={p.titre}>
        <h3>{typo(`Partie ${i + 1} : ${p.titre}`)}</h3>
        <ol>{p.chapitres.filter((c) => ids.includes(c.id)).map((c) => <li key={c.id}><Scene id={c.id} /><a href={`#ch-${numero(c.id)}`}><span>{numero(c.id)}</span><b>{typo(c.titre)}</b><i data-page={numero(c.id)} /></a><p>{typo(c.x)}</p></li>)}</ol>
      </div>
    ))}
    <div><h3>Annexes</h3><ol><li><a href="#questions"><span /><b>Questions-réponses</b><i data-page="questions" /></a><p>{typo(`${NB_QUESTIONS} questions, avec une réponse courte et la section qui l'explique.`)}</p></li><li><a href="#formulaire"><span /><b>Formulaire</b><i data-page="formulaire" /></a><p>{typo("Toutes les formules du livre.")}</p></li><li><a href="#lexique"><span /><b>Lexique</b><i data-page="lexique" /></a><p>{typo("Les termes techniques en français, en arabe et en anglais.")}</p></li></ol></div>
  </section>
);

export { SCENES } from "@/components/cours/scenes/scenes";

/** Formules expliquées dans le texte ou dans un exemple, sans encadré à elles. */
const AUTRES: [string, string, string][] = [
  ["ratios", "S/P", "charge des sinistres ÷ primes acquises"], ["ratios", "Résultat technique", "primes − sinistres − frais + placements − coût de la réassurance"],
  ["marche", "Taux annuel moyen", "(valeur finale ÷ valeur initiale) puissance 1/années, moins 1"], ["marche", "Taux de pénétration", "primes ÷ PIB"],
  ["marche", "Contribution", "hausse de la branche ÷ hausse du total"], ["maghreb", "Croissance réelle", "(1 + hausse des primes) ÷ (1 + inflation) − 1"],
];
/** Annexes tirées des chapitres : toutes les formules, puis tous les termes traduits, avec le chapitre où chacun apparaît. */
const Annexes = ({ chs }: { chs: Chapitre[] }) => {
  const ou = new Map<string, number>();
  for (const ch of chs) for (const m of JSON.stringify(ch).matchAll(/\[\[([^\]|]+)|"terme":"([^"]+)"/g)) { const id = (m[1] ?? m[2])!; if (!ou.has(id)) ou.set(id, ch.numero); }
  const termes = Object.entries(TERMES).filter(([id]) => ou.has(id)).sort(([, a], [, b]) => a.fr.localeCompare(b.fr, "fr"));
  const formules = chs.flatMap((ch) => [
    ...ch.sections.flatMap((s) => s.blocs).flatMap((b) => (b.t === "formule" ? [[ch.numero, ch.id === "solvabilite" ? `Marge, ${b.membre.toLowerCase()}` : b.membre, b.facteurs.join(` ${b.signe} `)] as const] : [])),
    ...AUTRES.filter(([id]) => id === ch.id).map(([, nom, x]) => [ch.numero, nom, x] as const),
  ]);
  return (
    <>
      <section className="cours c-annexe" id="questions">
        <h2>Questions-réponses</h2>
        <p>{typo(`${NB_QUESTIONS} questions que l'on se pose vraiment. Le numéro renvoie à la section qui explique la réponse.`)}</p>
        {THEMES.map((t) => (
          <div key={t.id} className="c-theme">
            <h3>{typo(t.titre)}</h3>
            <ul>{t.questions.map((x) => { const s = chs.find((ch) => ch.id === x.c)!.sections.find((y) => y.id === x.s)!; return <li key={x.q}><b>{typo(x.q)}</b> {typo(x.r)}{"\u00a0"}<a href={`#s-${s.n.replace(".", "-")}`}>{s.n}</a></li>; })}</ul>
          </div>
        ))}
      </section>
      <section className="cours c-annexe" id="formulaire">
        <h2>Formulaire</h2>
        <p>{typo("Le numéro renvoie au chapitre qui explique la formule, avec un exemple.")}</p>
        <table><tbody>{formules.map(([n, nom, x]) => <tr key={`${n}-${nom}`}><td>{n}</td><th scope="row">{typo(nom)}</th><td>{typo(x)}</td></tr>)}</tbody></table>
      </section>
      <section className="cours c-annexe" id="lexique">
        <h2>Lexique</h2>
        <p>{typo(`${termes.length} termes, avec le chapitre où chacun est expliqué. Un point suit les termes arabes d'usage, absents des textes officiels que nous avons consultés.`)}</p>
        <table><thead><tr><th scope="col">Français</th><th scope="col">Anglais</th><th scope="col">Arabe</th><th scope="col">Chap.</th></tr></thead>
          <tbody>{termes.map(([id, t]) => <tr key={id}><th scope="row">{typo(t.fr)}</th><td lang="en">{typo(t.en)}</td><td lang="ar" dir="rtl">{t.ar}{"usage" in t && " •"}</td><td>{ou.get(id)}</td></tr>)}</tbody></table>
      </section>
    </>
  );
};

/** `seuls` : identifiants des chapitres à imprimer ; sans lui, tout le cours, avec couverture et table des matières. */
export function pages(seuls?: string[]): { html: string; css: string; chapitres: { id: string; n: number; titre: string; sections: { id: string; n: string; titre: string }[] }[] } {
  const ids = PLAN.flatMap((p) => p.chapitres.map((c) => c.id)).filter((id) => !seuls || seuls.includes(id));
  const chs = ids.map(lireChapitre);
  return {
    html: renderToStaticMarkup(<>{!seuls && <><Couverture /><Table ids={ids} /></>}{chs.map((ch) => <ChapitreCours key={ch.id} ch={ch} papier />)}{!seuls && <Annexes chs={chs} />}</>),
    // chaque chapitre a son en-tête courant : une page nommée par chapitre
    css: chs.map((ch) => `#ch-${ch.numero}{--p:chap${ch.numero}}#ch-${ch.numero} :is(.c-corps,.c-essentiel,.c-exercices,.c-corriges,.c-sources){page:chap${ch.numero}}@page chap${ch.numero}{@top-left{content:"Chapitre ${ch.numero}\\2003 ${typo(ch.titre)}";font:500 7.6pt/1 "IBM Plex Sans";color:#4a5b6b;vertical-align:middle}@top-right{content:counter(page);font:600 8.5pt/1 "IBM Plex Sans";color:#22313f;vertical-align:middle}}`).join("\n"),
    chapitres: chs.map((ch) => ({ id: ch.id, n: ch.numero, titre: ch.titre, sections: ch.sections.map(({ id, n, titre }) => ({ id, n, titre: typo(titre) })) })),
  };
}
