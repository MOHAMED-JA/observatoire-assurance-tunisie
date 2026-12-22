// « Compréhension avancée » du copilote : associe une phrase familière à l'une des questions que le site sait traiter.
//
// Les phrases de copilote-exemples.json (écrites à la main, X = compagnie, Y = lieu) sont converties en vecteurs par
// multilingual-e5-small (licence MIT, le modèle de la recherche par le sens), puis une régression logistique apprend
// à les classer. Aucun texte n'est généré : la réponse reste calculée par le moteur du site, avec sa source.
// La dernière classe (sans question) regroupe les demandes hors sujet.
//
// Sortie : web/public/semantique/copilote.json (questions, moyenne, poids int8 et leur échelle, biais).
// Usage : node build-copilote.mjs   (à relancer quand les exemples changent)
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline } from "@huggingface/transformers";

const HERE = dirname(fileURLToPath(import.meta.url));
const MODEL = "Xenova/multilingual-e5-small";
if (existsSync(join(HERE, "models", MODEL))) { env.localModelPath = join(HERE, "models") + "/"; env.allowRemoteModels = false; }

const bank = JSON.parse(readFileSync(join(HERE, "copilote-exemples.json"), "utf8"));
const texts = [], y = [];
bank.forEach((b, k) => {
  const own = b.fr ? [b.fr, b.ar, b.en].map((s) => s.replaceAll("{C}", "X").replaceAll("{G}", "Y")) : [];
  for (const s of [...own, ...b.ex]) { texts.push(s); y.push(k); }
});

const extract = await pipeline("feature-extraction", MODEL, { dtype: "q8" });
const V = [];
for (const s of texts) V.push((await extract(`query: ${s}`, { pooling: "mean", normalize: true })).data);   // une à une, comme dans le navigateur
const D = V[0].length, K = bank.length;
const mean = Array.from({ length: D }, (_, d) => V.reduce((a, v) => a + v[d], 0) / V.length);
const Z = V.map((v) => { const w = Array.from(v, (x, d) => x - mean[d]), n = Math.hypot(...w); return w.map((x) => x / n); });

const W = Array.from({ length: K }, () => new Float64Array(D)), bias = new Float64Array(K);
const size = Array(K).fill(0); y.forEach((k) => size[k]++);
const probs = (z) => { const l = W.map((w, k) => { let s = bias[k]; for (let d = 0; d < D; d++) s += w[d] * z[d]; return s; }); const m = Math.max(...l), e = l.map((x) => Math.exp(x - m)), t = e.reduce((a, b) => a + b); return e.map((x) => x / t); };
for (let step = 0; step < 400; step++) {
  const G = W.map(() => new Float64Array(D)), gb = new Float64Array(K);
  Z.forEach((z, i) => {
    const p = probs(z), c = 1 / Math.sqrt(size[y[i]]);
    for (let k = 0; k < K; k++) { const g = (p[k] - (k === y[i] ? 1 : 0)) * c; gb[k] += g; for (let d = 0; d < D; d++) G[k][d] += g * z[d]; }
  });
  for (let k = 0; k < K; k++) { bias[k] -= 0.125 * gb[k]; for (let d = 0; d < D; d++) W[k][d] -= 0.5 * (G[k][d] + 0.02 * W[k][d]); }
}

const scale = W.map((w) => Math.max(...w.map(Math.abs)) / 127);
const bytes = Buffer.from(Int8Array.from(W.flatMap((w, k) => Array.from(w, (x) => Math.round(x / scale[k])))).buffer);
const r = (x) => Number(x.toPrecision(5));
writeFileSync(join(HERE, "..", "..", "web", "public", "semantique", "copilote.json"), JSON.stringify({
  modele: MODEL, dim: D, exemples: texts.length,
  questions: bank.map((b) => (b.fr ? { fr: b.fr, ar: b.ar, en: b.en, ...(b.need && { need: b.need }), ...(b.year && { year: true }) } : null)),
  moyenne: mean.map(r), biais: Array.from(bias, r), echelle: scale.map(r), poids: bytes.toString("base64"),
}) + "\n");
console.log(`${texts.length} phrases, ${K} classes ; bien classées à l'apprentissage : ${Z.filter((z, i) => { const p = probs(z); return p.indexOf(Math.max(...p)) === y[i]; }).length}`);
