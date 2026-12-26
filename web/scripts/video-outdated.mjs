// La vidéo du mois est-elle dépassée ? Compare les sources du scénario du jour (out/video/scenario.json, après « npm run build »)
// avec celles de la dernière vidéo : leur libellé porte l'année ou le trimestre (« CGA, agents d'assurance 2025 »).
// Écrit « refaire=oui|non » pour le workflow de publication, qui relance alors « Vidéo du mois » sans attendre le 1er.
import { appendFileSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** Sources du scénario absentes de la vidéo publiée. */
export function newSources(scenario, video) {
  const connues = new Set(video.sources.map((s) => s.libelle));
  return scenario.sources.map((s) => s.libelle).filter((l) => !connues.has(l));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const json = (f) => JSON.parse(readFileSync(join(root, f), "utf8"));
  const last = readdirSync(join(root, "public/videos")).filter((f) => /^video-\d{4}-\d{2}\.json$/.test(f)).sort().at(-1);
  const neuves = last ? newSources(json("out/video/scenario.json"), json(`public/videos/${last}`)) : [];
  console.log(neuves.length ? `Vidéo à refaire, sources plus récentes : ${neuves.join(" ; ")}` : "Vidéo à jour.");
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `refaire=${neuves.length ? "oui" : "non"}\n`);
}
