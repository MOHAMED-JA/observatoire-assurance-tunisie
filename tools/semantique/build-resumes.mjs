// Résumés et tonalité, calculés pendant la collecte avec de petits modèles libres exécutés hors ligne.
//
// 1. Résumé par le sens (rapports annuels CGA / FTUSA et textes réglementaires) : extractif, aucune phrase
//    n'est rédigée par une machine. Les passages déjà vectorisés pour la recherche par le sens
//    (multilingual-e5-small, MIT) donnent le « centre » du document ; on retient les passages les plus proches
//    de ce centre en évitant les redites (MMR), puis dans chacun la phrase la plus proche du centre.
// 2. Tonalité des rapports annuels : chaque phrase est classée positive / neutre / négative par
//    distilbert-base-multilingual-cased-sentiments-student (Apache 2.0, français et arabe). Indice du rapport :
//    moyenne de P(positive) − P(négative), de −100 à +100. Les phrases les plus marquées sont publiées avec
//    leur page, pour vérification. Estimation indicative, non officielle.
//
// Sortie : web/public/resumes/index.json. Un document dont les passages n'ont pas changé est repris tel quel.
// Usage : node build-resumes.mjs [--root ../..]   (après build-index.mjs)

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline } from "@huggingface/transformers";
import { collect, DIM, MODEL } from "./build-index.mjs";
import { citesLaw, dot, isLegalRef, mmr, normalize, sentences, toneOf } from "./resumes-lib.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = process.argv.includes("--root") ? process.argv[process.argv.indexOf("--root") + 1] : join(HERE, "..", "..");
const PUBLIC = join(ROOT, "web", "public");
const OUT = join(PUBLIC, "resumes");
export const TONE_MODEL = "Xenova/distilbert-base-multilingual-cased-sentiments-student";
export const VERSION = 8;
const K = 4; // phrases par résumé
const MIN_TONE = 50; // phrases lisibles au minimum pour publier un indice de tonalité
const MIN_PASSAGES = 3; // en dessous, le document est assez court pour être lu en entier
// Rapports annuels : le résumé porte sur l'activité du secteur (requête fixe, publiée), pas sur les annexes.
export const REPORT_QUERY = "query: évolution du chiffre d'affaires, des primes, des sinistres et du résultat technique du secteur des assurances en Tunisie ; تطور رقم المعاملات والتعويضات والنتيجة الفنية لقطاع التأمين";

if (existsSync(join(HERE, "models", MODEL))) {
  env.localModelPath = join(HERE, "models") + "/";
  env.allowRemoteModels = !existsSync(join(HERE, "models", TONE_MODEL));
}

const hash = (s) => createHash("sha1").update(s).digest("base64url").slice(0, 12);

function vectors() {
  const idx = JSON.parse(readFileSync(join(PUBLIC, "semantique", "index.json"), "utf8"));
  const buf = readFileSync(join(PUBLIC, "semantique", "vectors.bin"));
  const rec = 4 + DIM;
  const map = new Map();
  idx.passages.forEach((p, k) => {
    const b = buf.subarray(k * rec, (k + 1) * rec);
    const scale = b.readFloatLE(0);
    const v = new Array(DIM);
    for (let d = 0; d < DIM; d++) v[d] = b.readInt8(4 + d) * scale;
    map.set(p[6], normalize(v));
  });
  return map;
}

async function main() {
  const vecs = vectors();
  const prev = (() => { try { const j = JSON.parse(readFileSync(join(OUT, "index.json"), "utf8")); return j.version === VERSION ? j.documents : {}; } catch { return {}; } })();
  // passages groupés par document
  const docs = new Map();
  for (const it of collect(PUBLIC)) {
    const key = `${it[0]}:${it[1]}${it[2] ? `:${it[2]}` : ""}`;
    const v = vecs.get(hash(it[6]));
    if (!v) continue; // passage pas encore vectorisé : document repris au prochain passage
    if (!docs.has(key)) docs.set(key, []);
    docs.get(key).push({ unit: it[3], start: it[4], text: it[7], v, h: hash(it[6]) });
  }
  let embed = null, tone = null, query = null, refaits = 0;
  const out = {};
  for (const [key, ps] of docs) {
    // rapports annuels : on écarte aussi les phrases qui citent des textes juridiques (annexes réglementaires)
    const keep = key.startsWith("p:") ? (x) => !isLegalRef(x) && !citesLaw(x) : (x) => !isLegalRef(x);
    const signature = hash(ps.map((p) => p.h).join(""));
    if (prev[key]?.signature === signature) { out[key] = prev[key]; continue; }
    const entry = { signature };
    if (ps.length >= MIN_PASSAGES) {
      embed ??= await pipeline("feature-extraction", MODEL, { dtype: "q8" });
      let centre = normalize(ps.reduce((acc, p) => acc.map((x, d) => x + p.v[d]), new Array(DIM).fill(0)));
      if (key.startsWith("p:")) {
        query ??= (await embed([REPORT_QUERY], { pooling: "mean", normalize: true })).tolist()[0];
        centre = normalize(centre.map((x, d) => 0.3 * x + 0.7 * query[d]));
      }
      // rapports : les 4 premières pages (couverture, sommaire) sont écartées
      const usable = ps.filter((p) => !(key.startsWith("p:") && p.unit < 4) && sentences(p.text).some(keep));
      const picks = mmr(usable.map((p) => p.v), centre, K).map((i) => usable[i]);
      const resume = [];
      for (const p of picks) {
        const ss = sentences(p.text).filter(keep);
        const e = (await embed(ss.map((s) => `passage: ${s}`), { pooling: "mean", normalize: true })).tolist();
        let best = 0;
        e.forEach((v, i) => { if (dot(v, centre) > dot(e[best], centre)) best = i; });
        resume.push({ x: ss[best], unite: p.unit, debut: p.start });
      }
      resume.sort((a, b) => a.unite - b.unite || a.debut - b.debut);
      entry.resume = resume.map(({ x, unite }) => ({ x, unite }));
    }
    if (key.startsWith("p:")) {
      tone ??= await pipeline("text-classification", TONE_MODEL, { dtype: "q8" });
      const all = ps.flatMap((p) => sentences(p.text).filter(keep).map((x) => ({ x, unite: p.unit })));
      const probs = [];
      for (let k = 0; k < all.length; k += 32) {
        const res = await tone(all.slice(k, k + 32).map((s) => s.x), { top_k: 3 });
        for (const r of res) {
          const g = (l) => r.find((y) => y.label === l)?.score ?? 0;
          probs.push([g("positive"), g("neutral"), g("negative")]);
        }
      }
      const tn = probs.length >= MIN_TONE ? toneOf(probs) : null; // trop peu de phrases lisibles : pas d'indice
      if (tn) {
        const order = all.map((s, i) => ({ ...s, d: probs[i][0] - probs[i][2] }));
        order.sort((a, b) => b.d - a.d);
        tn.exemples = {
          positives: order.slice(0, 3).filter((s) => s.d > 0.3).map(({ x, unite }) => ({ x, unite })),
          negatives: order.slice(-3).reverse().filter((s) => s.d < -0.3).map(({ x, unite }) => ({ x, unite })),
        };
        entry.ton = tn;
      }
    }
    out[key] = entry;
    refaits++;
  }
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "index.json"), JSON.stringify({
    version: VERSION, genere_le: new Date().toISOString(),
    modeles: { resume: MODEL, tonalite: TONE_MODEL },
    cles: "r:<slug>:<langue> (texte réglementaire, unité = bloc) ; p:<slug> (rapport annuel, unité = page, 0 = première)",
    documents: out,
  }));
  console.log(`résumés : ${Object.keys(out).length} documents, ${refaits} recalculé(s)`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
