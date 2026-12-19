// Petit serveur statique pour tester le site exporté (aucune dépendance).
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const [root = "out", port = "4321"] = process.argv.slice(2);
// BASE_PATH=/observatoire-assurance-tunisie simule l'hébergement GitHub Pages (site servi sous un sous-chemin).
const base = (process.env.BASE_PATH ?? "").replace(/\/$/, "");
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".ico": "image/x-icon", ".txt": "text/plain",
  ".woff2": "font/woff2", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".webmanifest": "application/manifest+json", ".wasm": "application/wasm", ".pdf": "application/pdf", ".csv": "text/csv; charset=utf-8", ".mp4": "video/mp4", ".vtt": "text/vtt; charset=utf-8", ".glb": "model/gltf-binary",
};

createServer(async (req, res) => {
  let url = decodeURIComponent((req.url ?? "/").split("?")[0] ?? "/");
  if (base) {
    if (url !== base && !url.startsWith(base + "/")) { res.writeHead(404).end("hors du site"); return; }
    url = url.slice(base.length) || "/";
  }
  let file = normalize(join(root, url));
  if (!file.startsWith(normalize(root))) { res.writeHead(403).end(); return; }
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" }).end(body);
  } catch {
    const body = await readFile(join(root, "404.html")).catch(() => Buffer.from("404"));
    res.writeHead(404, { "content-type": "text/html; charset=utf-8" }).end(body);
  }
}).listen(Number(port), () => console.log(`http://localhost:${port}${base}/`));
