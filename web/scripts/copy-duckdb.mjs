// Copie le moteur DuckDB-WASM (licence MIT) dans public/duckdb/ avant la construction du site : la page « Requêtes
// SQL » le charge depuis le site lui-même, sans CDN tiers. Une seule variante (« eh », navigateurs récents).
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "@duckdb", "duckdb-wasm", "dist");
const dst = join(root, "public", "duckdb");
mkdirSync(dst, { recursive: true });
for (const f of ["duckdb-eh.wasm", "duckdb-browser-eh.worker.js"]) copyFileSync(join(src, f), join(dst, f));
console.log("DuckDB-WASM copié dans public/duckdb/");
