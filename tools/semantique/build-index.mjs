// Index de la recherche par le sens (textes réglementaires et rapports annuels CGA / FTUSA).
//
// Chaque passage est converti en vecteur de 384 nombres par le modèle libre multilingual-e5-small (licence MIT,
// français, arabe et une centaine d'autres langues), exécuté ici, hors ligne : aucun service payant. Dans le
// navigateur, la question du visiteur est convertie par le même modèle et comparée à ces vecteurs ; les passages
// les plus proches par le sens sont proposés, même sans mot commun.
//
// Sorties (web/public/semantique/) :
//   index.json  : modèle, dimension, passages [type, slug, langue, bloc ou page, début, longueur, empreinte]
//   vectors.bin : vecteurs quantifiés sur 8 bits (int8), précédés de leur facteur d'échelle (float32)
// Les vecteurs déjà calculés (même empreinte de texte) sont repris de l'index précédent : seuls les passages
// nouveaux ou modifiés sont recalculés.
//
// Usage : node build-index.mjs [--root ../..]   (le modèle est lu dans ./models/ ou téléchargé depuis Hugging Face)

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline } from "@huggingface/transformers";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = process.argv.includes("--root") ? process.argv[process.argv.indexOf("--root") + 1] : join(HERE, "..", "..");
const PUBLIC = join(ROOT, "web", "public");
const OUT = join(PUBLIC, "semantique");
export const MODEL = "Xenova/multilingual-e5-small";
export const DIM = 384;
const MAX = 900; // caractères par passage (≈ 250 jetons : au-delà le modèle tronque)

if (existsSync(join(HERE, "models", MODEL))) {
  env.localModelPath = join(HERE, "models") + "/";
  env.allowRemoteModels = false;
}

const clean = (s) => s.replace(/[-_.·]{6,}/g, " … ").replace(/\s+/g, " ").trim();

/** Coupe un texte en passages d'au plus MAX caractères, sur une fin de phrase si possible. */
export function windows(text, max = MAX) {
  const out = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(text.length, start + max);
    if (end < text.length) {
      const cut = Math.max(text.lastIndexOf(". ", end), text.lastIndexOf(" ؛", end), text.lastIndexOf("؛ ", end));
      if (cut > start + max * 0.5) end = cut + 1;
      else {
        const sp = text.lastIndexOf(" ", end);
        if (sp > start + max * 0.5) end = sp;
      }
    }
    const piece = text.slice(start, end).trim();
    if (piece.length >= 40) out.push([start, end - start]);
    start = end;
  }
  return out;
}

/** Passages à indexer : [type, slug, langue, unité, début, longueur, texte à vectoriser]. */
export function collect(publicDir) {
  const items = [];
  const reg = JSON.parse(readFileSync(join(publicDir, "..", "..", "data", "public", "reglementation.json"), "utf8"));
  const docs = reg.documents ?? reg.textes ?? reg;
  for (const doc of docs) {
    for (const [lang, v] of Object.entries(doc.versions ?? {})) {
      if (!v.fichier) continue;
      const path = join(publicDir, v.fichier);
      if (!existsSync(path)) continue;
      const titre = (doc.titres?.[lang] ?? doc.titre ?? "").trim();
      const blocs = JSON.parse(readFileSync(path, "utf8")).blocs ?? [];
      blocs.forEach((b, i) => {
        const text = clean(String(b.x ?? ""));
        for (const [o, n] of windows(text)) {
          items.push(["r", doc.slug, lang, i, o, n, `${titre} — ${text.slice(o, o + n)}`, text.slice(o, o + n)]);
        }
      });
    }
  }
  const rdir = join(publicDir, "rapports");
  for (const f of readdirSync(rdir).filter((x) => x.endsWith(".json")).sort()) {
    const rep = JSON.parse(readFileSync(join(rdir, f), "utf8"));
    (rep.pages ?? []).forEach((raw, i) => {
      const text = clean(String(raw ?? ""));
      for (const [o, n] of windows(text)) items.push(["p", rep.slug, "", i, o, n, `${rep.titre} — ${text.slice(o, o + n)}`, text.slice(o, o + n)]);
    });
  }
  return items;
}

const hash = (s) => createHash("sha1").update(s).digest("base64url").slice(0, 12);

function previous() {
  const cache = new Map();
  try {
    const idx = JSON.parse(readFileSync(join(OUT, "index.json"), "utf8"));
    if (idx.modele !== MODEL || idx.dim !== DIM) return cache;
    const buf = readFileSync(join(OUT, "vectors.bin"));
    const rec = 4 + DIM;
    idx.passages.forEach((p, k) => cache.set(p[6], buf.subarray(k * rec, (k + 1) * rec)));
  } catch { /* premier calcul */ }
  return cache;
}

function quantize(vec) {
  let m = 0;
  for (const x of vec) m = Math.max(m, Math.abs(x));
  const scale = m / 127 || 1;
  const out = Buffer.alloc(4 + DIM);
  out.writeFloatLE(scale, 0);
  for (let d = 0; d < DIM; d++) out.writeInt8(Math.round(vec[d] / scale), 4 + d);
  return out;
}

async function main() {
  const items = collect(PUBLIC);
  const cache = previous();
  const todo = [];
  const recs = items.map((it) => {
    const h = hash(it[6]);
    const hit = cache.get(h);
    if (!hit) todo.push([h, it[6]]);
    return { meta: [...it.slice(0, 6), h], h };
  });
  const fresh = new Map();
  if (todo.length) {
    const embed = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
    for (let k = 0; k < todo.length; k += 32) {
      const batch = todo.slice(k, k + 32);
      const out = await embed(batch.map(([, t]) => `passage: ${t}`), { pooling: "mean", normalize: true });
      const rows = out.tolist();
      batch.forEach(([h], j) => fresh.set(h, quantize(rows[j])));
      if (k % 1024 === 0) console.log(`vecteurs : ${k + batch.length} / ${todo.length}`);
    }
  }
  mkdirSync(OUT, { recursive: true });
  const bufs = recs.map((r) => fresh.get(r.h) ?? cache.get(r.h));
  writeFileSync(join(OUT, "vectors.bin"), Buffer.concat(bufs));
  const index = {
    modele: MODEL, dim: DIM, quantification: "int8, facteur d'échelle float32 en tête de chaque vecteur",
    genere_le: new Date().toISOString(), nb: recs.length,
    colonnes: ["type (r : texte réglementaire, p : rapport annuel)", "slug", "langue", "bloc ou page (0 = premier)",
      "début", "longueur", "empreinte"],
    passages: recs.map((r) => r.meta),
  };
  writeFileSync(join(OUT, "index.json"), JSON.stringify(index));
  console.log(`index : ${recs.length} passages, ${todo.length} vecteur(s) calculé(s)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
