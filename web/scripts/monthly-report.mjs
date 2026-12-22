// Rapport mensuel : imprime la page « Rapport mensuel » du site construit (out/) en PDF A4, en français, en arabe et en anglais,
// dans public/rapports-mensuels/rapport-AAAA-MM-<langue>.pdf. Lancé le 1er de chaque mois (workflow « Rapport mensuel »).
import { spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = 4399;
const month = new Date().toISOString().slice(0, 7);
const outDir = join(root, "public", "rapports-mensuels");
mkdirSync(outDir, { recursive: true });

const server = spawn(process.execPath, [join(root, "scripts", "serve.mjs"), join(root, "out"), String(port)], { stdio: "ignore" });
try {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(`http://localhost:${port}/fr/`)).ok) break; } catch { /* serveur pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  const browser = await chromium.launch();
  for (const lang of ["fr", "ar", "en"]) {
    const page = await browser.newPage();
    await page.goto(`http://localhost:${port}/${lang}/rapport-mensuel/`, { waitUntil: "networkidle" });
    await page.emulateMedia({ media: "print" });
    const file = join(outDir, `rapport-${month}-${lang}.pdf`);
    await page.pdf({ path: file, format: "A4", printBackground: true, margin: { top: "14mm", bottom: "14mm", left: "12mm", right: "12mm" } });
    console.log(file);
  }
  await browser.close();
} finally {
  server.kill();
}
