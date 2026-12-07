// Vérifie qu'un site construit avec NEXT_PUBLIC_BASE_PATH ne contient aucun lien interne absolu
// qui sortirait du sous-chemin (ce qui casserait la navigation sur GitHub Pages).
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const root = process.argv[2] ?? "out";
const base = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/$/, "");
if (!base) { console.error("NEXT_PUBLIC_BASE_PATH est vide : rien à vérifier."); process.exit(2); }

async function* html(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* html(p);
    else if (e.name.endsWith(".html")) yield p;
  }
}

let pages = 0;
const bad = [];
for await (const file of html(root)) {
  pages++;
  // Next.js ajoute <link rel="preconnect" href="/"> pour les polices auto-hébergées : simple indication
  // vers la même origine, sans navigation, donc ignorée.
  const text = (await readFile(file, "utf-8")).replace(/<link rel="preconnect" href="\/"[^>]*>/g, "");
  for (const m of text.matchAll(/\b(?:href|src)="(\/[^"]*)"/g)) {
    const url = m[1];
    if (!url.startsWith("//") && url !== base && !url.startsWith(base + "/")) bad.push(`${file}: ${url}`);
  }
}
if (bad.length) { console.error(`${bad.length} lien(s) hors de ${base} :\n` + bad.slice(0, 20).join("\n")); process.exit(1); }
console.log(`${pages} pages vérifiées : tous les liens internes restent sous ${base}/`);
