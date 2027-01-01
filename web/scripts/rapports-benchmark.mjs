// Rapports d'analyse du benchmark en PDF : imprime /<langue>/benchmark/rapport/?e=<compagnie> du site construit (out/),
// dans public/analyses/rapport-<compagnie|marche>-<langue>.pdf (dernier exercice, comparaison au marché, formules par défaut).
// Lancé pendant la publication, après les tests et avant la construction pour GitHub Pages, qui copie ces PDF dans le site.
// Essai rapide : node scripts/rapports-benchmark.mjs c4,marche fr,ar
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), port = 4397, outDir = join(root, "public", "analyses");
const b = JSON.parse(readFileSync(join(root, "..", "data", "public", "benchmark.json"), "utf8"));
const ids = process.argv[2]?.split(",") ?? ["marche", ...b.entites.map((e) => e.id)], langs = process.argv[3]?.split(",") ?? ["fr", "ar", "en"];
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const server = spawn(process.execPath, [join(root, "scripts", "serve.mjs"), join(root, "out"), String(port)], { stdio: "ignore" });
const taches = ids.flatMap((id) => langs.map((l) => [id, l])), rates = [];
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${port}/fr/`)).ok) break; } catch { /* serveur pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  const browser = await chromium.launch();
  const ouvrier = async () => {
    const page = await browser.newPage();
    await page.route(/goatcounter|gc\.zgo\.at/, (r) => r.abort()); // pas de visite comptée pendant l'impression
    for (let t = taches.shift(); t; t = taches.shift()) {
      const [id, l] = t, file = join(outDir, `rapport-${id}-${l}.pdf`);
      try {
        await page.goto(`http://localhost:${port}/${l}/benchmark/rapport/${id === "marche" ? "" : `?e=${id}`}`);
        await page.getByTestId("rapport").waitFor({ timeout: 30_000 });
        await page.evaluate(() => document.fonts.ready);
        await page.pdf({ path: file, printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: "<span></span>",
          footerTemplate: '<div style="width:100%;font:8px Arial;color:#4a5878;text-align:center"><span class="pageNumber"></span> / <span class="totalPages"></span></div>' });
        console.log(`${file.slice(root.length + 1)}  ${(statSync(file).size / 1024).toFixed(0)} Ko`);
      } catch (err) { rates.push(`${id} ${l} : ${err.message.split("\n")[0]}`); }
    }
  };
  await Promise.all([ouvrier(), ouvrier(), ouvrier()]);
  await browser.close();
} finally {
  server.kill();
}
if (rates.length) { console.error(rates.join("\n")); process.exit(1); }
