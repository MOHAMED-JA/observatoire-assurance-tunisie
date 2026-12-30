// Version à partager sur les réseaux (LinkedIn refuse plus de 300 pages) : couverture, mode d'emploi, une page par chapitre, fin.
// Usage : node scripts/cours/linkedin.mjs <journal de construire.mjs> <fichier de sortie>
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { PDFDocument, PDFName, PDFString } from "pdf-lib";
import { chromium } from "playwright";

const racine = resolve(import.meta.dirname, "../.."), lire = (f) => readFileSync(join(racine, f));
const chapitres = [...readFileSync(process.argv[2], "utf8").matchAll(/^(\d+)\. (.+?) : p\. \d+, (\d+) pages/gm)].map((m) => ({ n: +m[1], pages: +m[3] })), IDS = JSON.parse(lire("content/cours/affiches.json"));
if (chapitres.length !== IDS.length) throw new Error(`${chapitres.length} chapitres dans le journal, ${IDS.length} affiches`);
const livre = await PDFDocument.load(lire("public/documents/cours-assurance-tunisie.pdf")), murs = await PDFDocument.load(lire("public/documents/affiches-grand-livre.pdf"));
const total = livre.getPageCount(), N = IDS.length, SITE = "https://mohamed-ja.github.io/observatoire-assurance-tunisie", court = SITE.replace("https://", "");
const police = (nom, poids, f) => `@font-face{font-family:"${nom}";font-weight:${poids};src:url(data:font/woff2;base64,${lire(`node_modules/${f}`).toString("base64")})}`;
const html = `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><style>${police("B", "200 800", "@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2")}${[400, 600].map((p) => police("P", p, `@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${p}-normal.woff2`)).join("")}
@page{size:A4;margin:0}*{box-sizing:border-box;margin:0;padding:0}html{print-color-adjust:exact;-webkit-print-color-adjust:exact}
section{position:relative;width:210mm;height:297mm;break-after:page;overflow:hidden;color:#22313f;font:400 17pt/1.42 P}
h1,h2,b.g{font-family:B;font-weight:800;letter-spacing:-.03em}h1{font-size:46pt;line-height:1.04;text-wrap:balance}
.bas{position:absolute;left:0;bottom:0;width:210mm;height:86mm;background:#fff;padding:9mm 20mm 0}.bas p{font-size:15pt}
.trois{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;margin-bottom:6mm}.trois b{display:block;font-size:40pt;line-height:1}.trois b.r{color:#c73f2b}.trois span{font-size:14pt}
.bas .a{margin-top:5mm;font-weight:600;font-size:13.5pt;color:#2a66ac}
.plein{padding:24mm 20mm}.plein p{margin-top:8mm;text-wrap:pretty}ul{list-style:none;margin-top:12mm}li{display:grid;grid-template-columns:42mm 1fr;gap:6mm;align-items:baseline;padding:5mm 0;border-top:1pt solid #c73f2b}li b{font:800 30pt/1 B;letter-spacing:-.03em}
.cadre{position:absolute;left:0;right:0;bottom:0;background:#e9f4f9;padding:12mm 20mm 14mm}.cadre p{margin:0}.cadre b{display:block;font:800 22pt/1.2 B;letter-spacing:-.02em;margin-bottom:3mm}.cadre .a{font-weight:600;color:#2a66ac;font-size:14.5pt;margin-top:3mm}
.nuit{background:#22313f;color:#fff}.nuit li{border-color:#f7c548}.nuit li b{color:#f7c548}
.ruban{position:absolute;left:0;bottom:0;width:210mm;height:7.6mm;background:#22313f;color:#fff;font:600 9.4pt/7.6mm P;padding:0 16mm;display:flex;justify-content:space-between}
.nom{position:absolute;left:20mm;bottom:6mm;font:600 11pt/1 P;color:#4a5b6b}.bas{z-index:1}
</style>
<section><div class="bas"><div class="trois"><span><b class="g r">${total}</b>pages</span><span><b class="g r">${N}</b>chapitres</span><span><b class="g r">0 DT</b>gratuit, pour tous</span></div>
<p>Tout le métier, avec les textes et les chiffres de la Tunisie. Ici, <strong>chaque chapitre est résumé en une page</strong>.</p><p class="a">Le livre complet : ${court}</p></div><p class="nom" style="z-index:2">Mohamed Aziz Jaouadi</p></section>
<section class="plein"><h1>${N} chapitres, une page pour chacun</h1><p>Un livre de ${total} pages ne se partage pas sur un réseau. Vous avez ici l’essentiel de chaque chapitre : les idées à retenir, la formule quand il y en a une, et les mots du métier en français, en anglais et en arabe.</p>
<ul><li><b>1</b><span>Trouvez le chapitre qui vous intéresse.</span></li><li><b>2</b><span>Visez son code avec votre téléphone.</span></li><li><b>3</b><span>Lisez le chapitre entier, avec ses exemples, ses simulateurs et ses exercices corrigés.</span></li></ul>
<div class="cadre"><b>Le livre complet est gratuit</b><p>À lire en ligne, ou à télécharger en PDF.</p><p class="a">${court}</p></div><p class="nom" style="margin:0">Mohamed Aziz Jaouadi</p></section>
<section class="plein nuit"><h1>Et ce n’était que le résumé</h1><ul><li><b>${total}</b><span>pages dans le livre complet</span></li><li><b>510</b><span>questions-réponses</span></li><li><b>405</b><span>articles de loi, chacun avec les sections qui en parlent</span></li><li><b>40</b><span>lettres à remplir, et 26 fiches de contrôle</span></li><li><b>12</b><span>dossiers à résoudre, comme au bureau</span></li><li><b>12</b><span>parcours, selon votre métier</span></li></ul>
<div class="cadre" style="color:#22313f"><b>Lisez-le en entier, gratuitement</b><p class="a">${court}</p><p style="font-size:12pt;margin-top:4mm">Observatoire Assurance Tunisie, projet personnel et indépendant de Mohamed Aziz Jaouadi. Licence CC BY 4.0. Une erreur, un oubli ? Dites-le en commentaire.</p></div></section>
${chapitres.map((c) => `<section><div class="ruban">Résumé du chapitre ${c.n} sur ${N}. Dans le livre complet et gratuit, il compte ${c.pages} pages.<span>Mohamed Aziz Jaouadi</span></div></section>`).join("")}</html>`;
const nav = await chromium.launch(), p = await nav.newPage();
await p.setContent(html); await p.evaluate(() => document.fonts.ready);
const deborde = await p.evaluate(() => [...document.querySelectorAll(".bas,.plein")].map((x) => { const c = x.querySelector(".cadre"), l = [...x.children].filter((y) => y !== c && !y.matches('.nom')).at(-1).getBoundingClientRect(); return Math.round((c ? c.getBoundingClientRect().top : x.getBoundingClientRect().bottom) - l.bottom); }));
const feuilles = await PDFDocument.load(await p.pdf({ printBackground: true, preferCSSPageSize: true, omitBackground: true })); await nav.close();
console.log("marges restantes (px) :", deborde.join(", "));

const doc = await PDFDocument.create();
doc.setTitle(`Le Grand Livre de l'Assurance : ${N} chapitres, une page pour chacun`); doc.setAuthor("Mohamed Aziz Jaouadi, Observatoire Assurance Tunisie"); doc.setLanguage("fr");
const lien = (page, url) => { const { width, height } = page.getSize(); page.node.set(PDFName.of("Annots"), doc.context.obj([{ Type: "Annot", Subtype: "Link", Rect: [0, 0, width, height * 0.22], Border: [0, 0, 0], A: { Type: "Action", S: "URI", URI: PDFString.of(url) } }])); };
const dessus = await doc.embedPdf(feuilles, feuilles.getPageIndices()), poser = (page, i) => page.drawPage(dessus[i], { x: 0, y: 0 });
const ajouter = async (src, i) => doc.addPage((await doc.copyPages(src, [i]))[0]);
const c = await ajouter(livre, 0); poser(c, 0); lien(c, `${SITE}/fr/apprendre/`);
const [mode] = await doc.copyPages(feuilles, [1]); doc.addPage(mode); lien(mode, `${SITE}/fr/apprendre/`);
for (const [i, page] of (await doc.copyPages(murs, murs.getPageIndices())).entries()) { doc.addPage(page); poser(page, 3 + i); lien(page, `${SITE}/fr/apprendre/cours/${IDS[i]}/`); }
const [fin] = await doc.copyPages(feuilles, [2]); doc.addPage(fin); lien(fin, `${SITE}/fr/apprendre/`);
writeFileSync(process.argv[3], await doc.save());
console.log(doc.getPageCount(), "pages");
