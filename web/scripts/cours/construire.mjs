// Cours en PDF : rendu React → HTML autonome (styles et polices compris) → Chromium.
// Usage : node scripts/cours/construire.mjs <dossier de sortie> [chapitres…]
// Seulement les affiches ou les fiches d'une page : --affiches, --fiches
// PDF, affiches et fiches (public/documents) et dessins du site (public/cours) : node scripts/cours/construire.mjs <dossier temporaire>, puis copier seulement cours-assurance-tunisie.pdf dans public/documents
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { rolldown } from "rolldown";
import sharp from "sharp";
import { flotter } from "./flottants.mjs";

const racine = resolve(import.meta.dirname, "../.."), sortie = resolve(process.argv[2] ?? "out/cours");
mkdirSync(sortie, { recursive: true });

const police = (famille, poids, fichier, style = "normal") =>
  `@font-face{font-family:"${famille}";font-style:${style};font-weight:${poids};src:url(data:font/woff2;base64,${readFileSync(join(racine, "node_modules", fichier)).toString("base64")}) format("woff2")}`;
const S = (p, s = "normal") => `@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${p}-${s}.woff2`;
const V = (f, s = "normal") => `@fontsource-variable/${f}/files/${f}-latin-wght-${s}.woff2`;
const polices = [
  police("Bricolage Grotesque Variable", "200 800", V("bricolage-grotesque")),
  ...[400, 500, 600].map((p) => police("IBM Plex Sans", p, S(p))),
  ...[400, 600].map((p) => police("IBM Plex Sans Arabic", p, `@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-${p}-normal.woff2`)),
  police("Source Serif 4", "200 900", V("source-serif-4")), police("Source Serif 4", "200 900", V("source-serif-4", "italic"), "italic"),
].join("\n");
const css = ["cours.css", "papier.css"].map((f) => readFileSync(join(racine, "components/cours", f), "utf8")).join("\n");

const b = await rolldown({
  input: join(racine, "scripts/cours/papier.tsx"), platform: "node", external: [/^react/, /^node:/],
  resolve: { alias: { "@": racine } }, tsconfig: false, logLevel: "warn", onLog: (niveau, x, suite) => { if (x.code !== "MODULE_LEVEL_DIRECTIVE") suite(niveau, x); },
});
const module = join(racine, "node_modules/.cours/papier.mjs");
await b.write({ file: module, format: "esm" });
const { affiches, fiches, pages, SCENES } = await import(`${pathToFileURL(module).href}?${Date.now()}`);
const seuls = process.argv.slice(3).filter((a) => !a.startsWith("--"));
const { html: corps, css: courants, chapitres, parties } = pages(seuls.length ? seuls : undefined);
const nom = seuls.length ? seuls.join("-") : "cours-assurance-tunisie";
const titre = chapitres.length === 1 ? `Le Grand Livre de l’Assurance : ${chapitres[0].titre}` : "Le Grand Livre de l’Assurance, Observatoire Assurance Tunisie";
writeFileSync(join(sortie, `${nom}.html`), `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title><style>${polices}\n${css}\n${courants}</style></head><body>${corps}</body></html>`);
if (process.argv.includes("--html")) process.exit(0);

const nav = await chromium.launch();
/** Une page A4 par chapitre, toutes dans un fichier (tomes.mjs en fait un fichier par chapitre), avec le texte le plus grand qui tient.
 *  `corps` : bloc qui ne doit pas déborder ; `essais` : pour chaque réglage, du plus complet au plus court, la classe et les tailles permises. */
const planche = async ({ quoi, html, feuille, corps, essais, pdf, ids }) => {
  const mur = await nav.newPage(), style = readFileSync(join(racine, "components/cours", feuille), "utf8"), jetons = css.match(/:root \{[^}]+\}/)[0];
  await mur.setContent(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Le Grand Livre de l’Assurance : une ${quoi} par chapitre</title><style>${polices}\n${readFileSync(join(racine, "components/cours/cours.css"), "utf8")}\n${jetons}\n*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{margin:0}\n${style}</style></head><body>${html}</body></html>`);
  await mur.evaluate(() => document.fonts.ready);
  const tailles = await mur.evaluate(({ corps, essais }) => [...document.querySelectorAll("body > section")].map((e) => {
    const bloc = e.querySelector(corps), classes = essais.map((x) => x.classe).filter(Boolean);
    for (const { classe, max, min } of essais) {
      e.classList.remove(...classes); if (classe) e.classList.add(classe);
      for (let t = max; t >= min; t -= 0.25) { e.style.setProperty("--t", `${t}pt`); if (bloc.scrollHeight <= bloc.clientHeight && bloc.scrollWidth <= bloc.clientWidth && e.scrollWidth <= e.clientWidth) return [e.id, t, classe]; }
    }
    throw new Error(`Page trop pleine : ${e.id}`);
  }), { corps, essais });
  const courtes = tailles.filter((x) => x[2]?.startsWith("c-serre"));
  console.log(`${tailles.length} pages (${quoi}), texte de ${Math.min(...tailles.map((x) => x[1]))} à ${Math.max(...tailles.map((x) => x[1]))} pt${courtes.length ? ` ; abrégées : ${courtes.map((x) => x.join(" ")).join(", ")}` : ""}`);
  await mur.pdf({ path: join(racine, `public/documents/${pdf}.pdf`), printBackground: true, preferCSSPageSize: true, tagged: true, timeout: 0 });
  await mur.close();
  writeFileSync(join(racine, `content/cours/${quoi}s.json`), `${JSON.stringify(ids)}\n`);
};
const seulement = ["--affiches", "--fiches"].filter((a) => process.argv.includes(a)), faire = (a) => !seuls.length && (!seulement.length || seulement.includes(a));
// affiche trop pleine : la formule et deux termes laissent leur place
if (faire("--affiches")) await planche({ quoi: "affiche", html: affiches(), feuille: "affiche.css", corps: ".c-affiche-corps", essais: [{ max: 16, min: 11.5 }, { classe: "c-serre", max: 16, min: 10 }], pdf: "affiches-grand-livre", ids: chapitres.map((c) => c.id) });
if (faire("--fiches")) { const f = fiches(); await planche({ quoi: "fiche", html: f.html, feuille: "fiche.css", corps: ".c-fiche-corps", essais: [{ classe: "c-plein", max: 12, min: 10.25 }, { max: 12, min: 9 }, { classe: "c-serre0", max: 10.5, min: 9 }, { classe: "c-serre1", max: 9.5, min: 9 }, { classe: "c-serre2", max: 9.5, min: 9 }, { classe: "c-serre3", max: 9.5, min: 8 }], pdf: "fiches-grand-livre", ids: f.ids }); }
if (seulement.length) { await nav.close(); process.exit(0); }
const page = await nav.newPage();
await page.goto(pathToFileURL(join(sortie, `${nom}.html`)).href);
await page.evaluate(() => document.fonts.ready);
const manquantes = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").map((f) => f.family));
if (manquantes.length) throw new Error(`Polices non chargées : ${manquantes}`);
// A4 moins les marges de papier.css : 170 × 262 mm. Couverture et table des matières : trois pages, vérifiées après impression.
let suivante = seuls.length ? 1 : 4;
const debuts = {};
for (const [i, ch] of chapitres.entries()) {
  // plusieurs réglages à peine différents (corps, interligne, espace avant l'essentiel) : on garde celui qui laisse le moins de vides
  const essais = [];
  for (const corps of [10, 9.9, 9.8, 9.7]) for (const ligne of [14.1, 13.9, 13.7]) for (const fin of [8, 5.5]) essais.push({ corps, ligne, fin });
  const poser = (r) => page.evaluate(({ i, corps, ligne, fin }) => {
    const e = document.querySelectorAll(".c-papier")[i];
    e.dataset.brut === undefined ? (window.brut ??= {}, window.brut[i] = e.innerHTML, e.dataset.brut = "") : (e.innerHTML = window.brut[i]);
    e.style.cssText = `--corps:${corps}pt;--ligne:${ligne}pt;--fin:${fin}mm`;
  }, { i, ...r });
  const composer = () => page.evaluate(flotter, { largeur: 170, hauteur: 262, seuil: 26, i });
  const note = ({ pages: p, mal }, { corps, ligne, fin }) => p.length * 45 + mal.length * 80 + p.slice(0, -1).reduce((s, x) => s + Math.max(0, x.blanc - 25) * 1.5, 0)
    + Math.max(0, p.at(-1).blanc - 150) + (10 - corps) * 30 + (14.1 - ligne) * 20 + (8 - fin);
  let choix;
  for (const r of essais) { await poser(r); const n = note(await composer(), r); if (!choix || n < choix.n) choix = { n, r }; }
  await poser(choix.r);
  const { avis, mal, pages: composees } = await composer();
  const blancs = composees.map((p, k) => [k + 2, p.blanc]).filter(([k, b]) => b > 45 && k <= composees.length);
  console.log(`${ch.n}. ${ch.titre} : p. ${suivante}, ${composees.length + 1} pages${blancs.length ? ` ; blancs : ${blancs.map(([k, b]) => `p. ${k} ${b} mm`).join(", ")}` : ""}${mal.length ? ` ; notes de marge à revoir : ${mal.join(" | ")}` : ""} (${choix.r.corps}/${choix.r.ligne} pt, dernière page : ${262 - composees.at(-1).blanc} mm)`);
  if (process.argv.includes("--detail")) console.log([...avis, ...composees.map((p, k) => `p. ${k + 2} (blanc ${p.blanc} mm) ${p.blocs}`)].join("\n"));
  debuts[ch.n] = suivante;
  suivante += composees.length + 1;
}
// annexes : leur première page est lue dans le PDF, après une première impression
const ANNEXES = seuls.length ? [] : await page.evaluate(() => [...document.querySelectorAll(".c-annexe")].map((e) => [e.id, e.querySelector("h2").textContent + e.querySelector("p").textContent.slice(0, 30)]));
const plat = (s) => s.normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, "").toLowerCase();
const lire = () => execFileSync("pdftotext", [join(sortie, `${nom}.pdf`), "-"], { maxBuffer: 1e8 }).toString().split("\f");
const imprimer = async () => {
  await page.evaluate((d) => { for (const e of document.querySelectorAll("[data-page]")) e.textContent = d[e.dataset.page]; }, debuts);
  await page.pdf({ path: join(sortie, `${nom}.pdf`), printBackground: true, preferCSSPageSize: true, tagged: true, outline: true, timeout: 0 });
};
await imprimer();
if (!seuls.length) {
  // la table des matières peut gagner ou perdre une page : le premier chapitre donne le décalage de tous les autres
  const lues = lire(), ecart = lues.findIndex((x) => /^\s*Chapitre 1, partie/m.test(x)) + 1 - debuts[1];
  for (const k of Object.keys(debuts)) debuts[k] += ecart;
  for (const [id, debut] of ANNEXES) {
    debuts[id] = lues.findIndex((x, k) => k + 1 >= suivante + ecart && plat(x).includes(plat(debut))) + 1;
    if (!debuts[id]) throw new Error(`Annexe introuvable dans le PDF : ${id}`);
  }
  await imprimer();
}
// dessins du site : une image par chapitre, rendue avec les mêmes polices que le PDF
if (!seuls.length) {
  const dossier = join(racine, "public/cours");
  mkdirSync(dossier, { recursive: true });
  const atelier = await nav.newPage({ viewport: { width: 800, height: 330 }, deviceScaleFactor: 2 });
  for (const [id, dessin] of Object.entries(SCENES)) {
    await atelier.setContent(`<style>${polices}body{margin:0}svg{display:block}</style><svg width="800" height="330" viewBox="0 0 800 330">${dessin()}</svg>`);
    await atelier.evaluate(() => document.fonts.ready);
    await sharp(await atelier.screenshot()).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(join(dossier, `${id}.webp`));
  }
}
await nav.close();
// page de chaque section, pour la recherche du site
if (!seuls.length) {
  const textes = lire();
  const index = {};
  for (const ch of chapitres) if (!plat(textes[debuts[ch.n] - 1]).includes(plat(ch.titre))) throw new Error(`Le chapitre ${ch.n} ne commence pas page ${debuts[ch.n]}`);
  for (const ch of chapitres) {
    const fin = debuts[ch.n + 1] ?? debuts[ANNEXES[0][0]];
    let depart = debuts[ch.n] + 1; // la première page est l'ouverture
    for (const s of ch.sections) {
      // le numéro, dans la marge, n'est pas toujours extrait juste avant le titre
      const trouver = (x) => { for (let k = depart; k < fin; k++) if (plat(textes[k - 1]).includes(plat(x))) return k; return fin; };
      const avecNumero = trouver(s.n + s.titre), p = avecNumero < fin ? avecNumero : trouver(s.titre);
      if (p >= fin) throw new Error(`Section introuvable dans le PDF : ${s.n} ${s.titre}`);
      index[`${ch.id}#${s.id}`] = depart = p;
    }
  }
  writeFileSync(join(racine, "content/cours/pages-pdf.json"), `${JSON.stringify(index, null, 1)}\n`);
  // pages de chaque partie, pour les fichiers séparés (voir tomes.mjs)
  const fin = textes.length - (textes.at(-1).trim() ? 0 : 1), annexes = debuts[ANNEXES[0][0]];
  const tomes = parties.map((p, i) => ({ titre: p.titre, de: debuts[p.n], a: (parties[i + 1] ? debuts[parties[i + 1].n] : annexes) - 1 }));
  writeFileSync(join(racine, "content/cours/tomes.json"), `${JSON.stringify([...tomes, { titre: "Annexes", de: annexes, a: fin }], null, 1)}\n`);
}
const total = (readFileSync(join(sortie, `${nom}.pdf`), "latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
if (!seuls.length) console.log(`${ANNEXES.map(([id]) => `${id} : p. ${debuts[id]}`).join(" ; ")} ; ${total} pages en tout`);
if (seuls.length && total !== suivante - 1) console.log(`ATTENTION : ${total} pages imprimées, ${suivante - 1} prévues`);
