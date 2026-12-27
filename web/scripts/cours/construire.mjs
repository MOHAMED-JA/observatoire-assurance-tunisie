// Cours en PDF : rendu React → HTML autonome (styles et polices compris) → Chromium.
// Usage : node scripts/cours/construire.mjs <dossier de sortie> [chapitres…]
// PDF du site : node scripts/cours/construire.mjs public/documents, puis effacer public/documents/cours-assurance-tunisie.html
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { rolldown } from "rolldown";
import { flotter } from "./flottants.mjs";

const racine = resolve(import.meta.dirname, "../.."), sortie = resolve(process.argv[2] ?? "out/cours");
mkdirSync(sortie, { recursive: true });

const police = (famille, poids, fichier, style = "normal") =>
  `@font-face{font-family:"${famille}";font-style:${style};font-weight:${poids};src:url(data:font/woff2;base64,${readFileSync(join(racine, "node_modules", fichier)).toString("base64")}) format("woff2")}`;
const S = (p, s = "normal") => `@fontsource/ibm-plex-sans/files/ibm-plex-sans-latin-${p}-${s}.woff2`;
const R = (p, s = "normal") => `@fontsource/ibm-plex-serif/files/ibm-plex-serif-latin-${p}-${s}.woff2`;
const polices = [
  police("Unbounded Variable", "200 900", "@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2"),
  ...[400, 500, 600].map((p) => police("IBM Plex Sans", p, S(p))),
  ...[400, 600].map((p) => police("IBM Plex Sans Arabic", p, `@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-${p}-normal.woff2`)),
  ...[400, 600].map((p) => police("IBM Plex Serif", p, R(p))), police("IBM Plex Serif", 400, R(400, "italic"), "italic"),
].join("\n");
const css = ["cours.css", "papier.css"].map((f) => readFileSync(join(racine, "components/cours", f), "utf8")).join("\n");

const b = await rolldown({
  input: join(racine, "scripts/cours/papier.tsx"), platform: "node", external: [/^react/, /^node:/],
  resolve: { alias: { "@": racine } }, tsconfig: false, logLevel: "warn", onLog: (niveau, x, suite) => { if (x.code !== "MODULE_LEVEL_DIRECTIVE") suite(niveau, x); },
});
const module = join(racine, "node_modules/.cours/papier.mjs");
await b.write({ file: module, format: "esm" });
const { pages } = await import(`${pathToFileURL(module).href}?${Date.now()}`);
const seuls = process.argv.slice(3).filter((a) => !a.startsWith("--"));
const { html: corps, css: courants, chapitres } = pages(seuls.length ? seuls : undefined);
const nom = seuls.length ? seuls.join("-") : "cours-assurance-tunisie";
const titre = chapitres.length === 1 ? `Cours d’assurance : ${chapitres[0].titre}` : "Cours d’assurance, Observatoire Assurance Tunisie";
writeFileSync(join(sortie, `${nom}.html`), `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${titre}</title><style>${polices}\n${css}\n${courants}</style></head><body>${corps}</body></html>`);

const nav = await chromium.launch();
const page = await nav.newPage();
await page.goto(pathToFileURL(join(sortie, `${nom}.html`)).href);
await page.evaluate(() => document.fonts.ready);
const manquantes = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "error").map((f) => f.family));
if (manquantes.length) throw new Error(`Polices non chargées : ${manquantes}`);
// A4 moins les marges de papier.css : 170 × 262 mm. Couverture et table des matières : trois pages.
let suivante = seuls.length ? 1 : 4;
const debuts = {};
for (const [i, ch] of chapitres.entries()) {
  const { avis, pages: composees } = await page.evaluate(flotter, { largeur: 170, hauteur: 262, seuil: 26, i });
  const blancs = composees.map((p, k) => [k + 2, p.blanc]).filter(([k, b]) => b > 45 && k <= composees.length);
  console.log(`${ch.n}. ${ch.titre} : p. ${suivante}, ${composees.length + 1} pages${blancs.length ? ` ; blancs : ${blancs.map(([k, b]) => `p. ${k} ${b} mm`).join(", ")}` : ""}`);
  if (process.argv.includes("--detail")) console.log([...avis, ...composees.map((p, k) => `p. ${k + 2} (blanc ${p.blanc} mm) ${p.blocs}`)].join("\n"));
  debuts[ch.n] = suivante;
  suivante += composees.length + 1;
}
// annexes : le formulaire tient sur une page, le lexique sur ce qu'il faut
if (!seuls.length) Object.assign(debuts, { formulaire: suivante, lexique: suivante + 1 });
await page.evaluate((d) => { for (const e of document.querySelectorAll("[data-page]")) e.textContent = d[e.dataset.page]; }, debuts);
await page.pdf({ path: join(sortie, `${nom}.pdf`), printBackground: true, preferCSSPageSize: true, tagged: true, outline: true, timeout: 0 });
await nav.close();
const total = (readFileSync(join(sortie, `${nom}.pdf`), "latin1").match(/\/Type\s*\/Page\b/g) ?? []).length;
if (!seuls.length) console.log(`Formulaire : p. ${debuts.formulaire} ; lexique : p. ${debuts.lexique} ; ${total} pages en tout`);
if (seuls.length && total !== suivante - 1) console.log(`ATTENTION : ${total} pages imprimées, ${suivante - 1} prévues`);
