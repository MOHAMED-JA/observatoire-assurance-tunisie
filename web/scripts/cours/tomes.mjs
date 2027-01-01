// Une partie du Grand Livre par fichier : plus léger à ouvrir et à envoyer. Fichiers découpés dans le PDF complet à chaque construction du site, jamais versionnés.
// Chaque fichier garde la couverture et la table des matières ; le numéro imprimé en haut des pages reste celui du livre.
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { PDFDocument } from "pdf-lib";

const racine = resolve(import.meta.dirname, "../.."), dossier = join(racine, "public/documents/tomes");
const source = join(racine, "public/documents/cours-assurance-tunisie.pdf"), liste = join(racine, "content/cours/tomes.json");
const tomes = JSON.parse(readFileSync(liste, "utf8")), fichier = (i) => join(dossier, `grand-livre-assurance-${String(i + 1).padStart(2, "0")}.pdf`);
const date = (f) => statSync(f, { throwIfNoEntry: false })?.mtimeMs ?? 0;
const recent = Math.max(date(source), date(liste), date(import.meta.filename));

// une affiche et une fiche par fichier, dans l'ordre des chapitres
const ordre = JSON.parse(readFileSync(join(racine, "content/cours/affiches.json"), "utf8"));
for (const quoi of ["affiche", "fiche"]) {
  const mur = join(racine, `public/documents/${quoi}s-grand-livre.pdf`), ou = join(racine, `public/documents/${quoi}s`);
  const ids = JSON.parse(readFileSync(join(racine, `content/cours/${quoi}s.json`), "utf8")), chemin = (id) => join(ou, `${id}.pdf`);
  if (ids.every((id) => date(chemin(id)) > Math.max(date(mur), recent))) continue;
  mkdirSync(ou, { recursive: true });
  const livre = await PDFDocument.load(readFileSync(mur));
  if (livre.getPageCount() !== ids.length) throw new Error(`${ids.length} chapitres, ${livre.getPageCount()} ${quoi}s : relancer construire.mjs`);
  for (const [i, id] of ids.entries()) {
    const une = await PDFDocument.create();
    une.addPage((await une.copyPages(livre, [i]))[0]);
    une.setTitle(`Le Grand Livre de l’Assurance : ${quoi} du chapitre ${ordre.indexOf(id) + 1}`); une.setLanguage("fr"); une.setProducer("Observatoire Assurance Tunisie");
    writeFileSync(chemin(id), await une.save());
  }
}
if (!tomes.every((_, i) => date(fichier(i)) > recent)) {
  mkdirSync(dossier, { recursive: true });
  const livre = await PDFDocument.load(readFileSync(source)), total = livre.getPageCount();
  if (tomes.at(-1).a !== total) throw new Error(`tomes.json s'arrête page ${tomes.at(-1).a}, le PDF compte ${total} pages : relancer construire.mjs`);
  for (const [i, { titre, de, a }] of tomes.entries()) {
    const tome = await PDFDocument.create();
    const pages = [...Array(tomes[0].de - 1).keys(), ...Array.from({ length: a - de + 1 }, (_, k) => de - 1 + k)];
    for (const p of await tome.copyPages(livre, pages)) tome.addPage(p);
    tome.setTitle(`Le Grand Livre de l’Assurance : ${titre}`); tome.setLanguage("fr"); tome.setProducer("Observatoire Assurance Tunisie");
    writeFileSync(fichier(i), await tome.save());
  }
}
