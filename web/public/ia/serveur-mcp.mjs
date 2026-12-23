#!/usr/bin/env node
// Observatoire Assurance Tunisie : serveur MCP local, sans dépendance, sans clé (Node.js 20 ou plus).
// Il lit les pages publiques du site et les donne à votre assistant ; il n'envoie rien d'autre que ces lectures.
// Lancement : node serveur-mcp.mjs (l'assistant le lance lui-même d'après son réglage).
import { createInterface } from "node:readline";

const SITE = (process.env.OBSERVATOIRE_URL ?? "https://mohamed-ja.github.io/observatoire-assurance-tunisie").replace(/\/$/, "");
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const cache = new Map();
const page = (path) => {
  if (!cache.has(path)) cache.set(path, fetch(`${SITE}/${path}`).then((r) => { if (!r.ok) throw new Error(`${path} : réponse ${r.status}`); return r.text(); }).catch((e) => { cache.delete(path); throw e; }));
  return cache.get(path);
};
const norm = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const TOOLS = [
  { name: "sommaire", description: "Liste les compagnies d'assurance tunisiennes et les fichiers disponibles, avec les règles de citation. List of Tunisian insurers and files.", inputSchema: { type: "object", properties: {} } },
  { name: "fiche_compagnie", description: "Chiffres publiés d'une compagnie tunisienne (primes, part de marché, résultat, ratios) sur cinq exercices, chacun avec son document et sa page. Published figures of one insurer.",
    inputSchema: { type: "object", properties: { nom: { type: "string", description: "Nom de la compagnie, par exemple STAR, COMAR, GAT" } }, required: ["nom"] } },
  { name: "chercher_chiffre", description: "Cherche des mots dans les chiffres clés du marché et des compagnies (deux derniers exercices par compagnie, cinq pour le marché) et rend les lignes sourcées. Search sourced key figures (words in French).",
    inputSchema: { type: "object", properties: { mots: { type: "string", description: "Mots en français, par exemple « penetration 2024 » ou « resultat net STAR 2025 »" } }, required: ["mots"] } },
];

async function call(name, args = {}) {
  if (name === "sommaire") return page("llms.txt");
  if (name === "fiche_compagnie") {
    const list = [...(await page("llms.txt")).matchAll(/^- \[(.+?)\]\(\S*?(ia\/compagnie-\d+\.md)\)/gm)].map((m) => ({ nom: m[1], path: m[2] }));
    const q = norm(args.nom);
    const hit = q && (list.find((c) => norm(c.nom) === q) ?? list.find((c) => ` ${norm(c.nom)} `.includes(` ${q} `)) ?? list.find((c) => ` ${q} `.includes(` ${norm(c.nom)} `)));
    return hit ? page(hit.path) : `Compagnie non trouvée. Compagnies disponibles : ${list.map((c) => c.nom).join(", ")}.`;
  }
  if (name === "chercher_chiffre") {
    const words = norm(args.mots).split(" ").filter((w) => w.length > 1 && !["de", "du", "des", "la", "le", "les", "en", "et"].includes(w));
    if (!words.length) return "Donnez au moins un mot.";
    let title = "";
    const hits = [];
    for (const l of (await page("llms-full.txt")).split("\n")) {
      if (l.startsWith("## ")) title = l.slice(3);
      else if (l.startsWith("- ")) { const t = ` ${norm(`${title} ${l.split("Source :")[0]}`)}`; if (words.every((w) => t.includes(` ${w}`))) hits.push(`- ${title}, ${l.slice(2)}`); }
    }
    return hits.length ? hits.slice(0, 40).join("\n") : "Aucun chiffre publié ne correspond à ces mots : non disponible.";
  }
  return null;
}

const send = (m) => process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", ...m })}\n`);
createInterface({ input: process.stdin }).on("line", async (line) => {
  if (!line.trim()) return;
  let m;
  try { m = JSON.parse(line); } catch { send({ id: null, error: { code: -32700, message: "JSON illisible" } }); return; }
  if (m.id === undefined) return;                                      // notification : aucune réponse
  if (m.method === "initialize") send({ id: m.id, result: { protocolVersion: VERSIONS.includes(m.params?.protocolVersion) ? m.params.protocolVersion : VERSIONS[0], capabilities: { tools: {} }, serverInfo: { name: "observatoire-assurance-tunisie", version: "1.0.0" }, instructions: "Citez l'exercice, le document et la page de chaque chiffre. Un chiffre absent est « non disponible »." } });
  else if (m.method === "ping") send({ id: m.id, result: {} });
  else if (m.method === "tools/list") send({ id: m.id, result: { tools: TOOLS } });
  else if (m.method === "tools/call") {
    try {
      const text = await call(m.params?.name, m.params?.arguments);
      if (text === null) send({ id: m.id, error: { code: -32602, message: "Outil inconnu" } });
      else send({ id: m.id, result: { content: [{ type: "text", text }] } });
    } catch (e) { send({ id: m.id, result: { content: [{ type: "text", text: `Lecture impossible : ${e.message}` }], isError: true } }); }
  } else send({ id: m.id, error: { code: -32601, message: "Méthode inconnue" } });
});
