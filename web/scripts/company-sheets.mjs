// Fiches d'une page et dossiers de réunion de trois pages par société (/dossier/, dossier-<id>-<langue>.pdf) : imprime /<langue>/compagnies/<id>/fiche/ du site construit (out/) en PDF A4,
// dans public/fiches/fiche-<id>-<langue>.pdf. Lancé pendant la publication, après les tests et avant la construction
// pour GitHub Pages, qui copie ces PDF dans le site. Chaque fiche doit tenir sur une page : sinon elle est réimprimée
// légèrement réduite, et la publication échoue si elle dépasse encore (jamais de fiche coupée en deux).
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = 4398;
const outDir = join(root, "public", "fiches");
const companies = JSON.parse(readFileSync(join(root, "..", "data", "public", "companies.json"), "utf8"));
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

/** Nombre de pages d'un PDF produit par Chromium (objets « /Type /Page »). */
const pageCount = (buf) => (buf.toString("latin1").match(/\/Type\s*\/Page(?!s)/g) ?? []).length;

const server = spawn(process.execPath, [join(root, "scripts", "serve.mjs"), join(root, "out"), String(port)], { stdio: "ignore" });
let failed = 0;
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${port}/fr/`)).ok) break; } catch { /* serveur pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  // ni compteur de visites ni service worker pendant l'impression
  await page.route(/goatcounter|gc\.zgo\.at/, (r) => r.abort());
  for (const c of companies) {
    for (const [lang, kind, pages] of ["fr", "ar", "en"].flatMap((l) => [[l, "fiche", 1], [l, "dossier", 3]])) {
      await page.goto(`http://localhost:${port}/${lang}/compagnies/${c.id}/${kind}/`, { waitUntil: "networkidle" });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all([...document.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
      });
      await page.emulateMedia({ media: "print" });
      let pdf = null, n = 0;
      for (const scale of [1, 0.94, 0.88]) {
        pdf = await page.pdf({ printBackground: true, preferCSSPageSize: true, scale });
        n = pageCount(pdf);
        if (n === pages) break;
      }
      const file = join(outDir, `${kind}-${c.id}-${lang}.pdf`);
      if (n !== pages) { failed++; console.error(`${c.nom} (${kind}, ${lang}) : ${n} pages au lieu de ${pages}`); continue; }
      writeFileSync(file, pdf);
      console.log(`${file.slice(root.length + 1)}  ${(pdf.length / 1024).toFixed(0)} Ko`);
    }
  }
  await browser.close();
} finally {
  server.kill();
}
if (failed) { console.error(`${failed} document(s) au mauvais nombre de pages`); process.exit(1); }
