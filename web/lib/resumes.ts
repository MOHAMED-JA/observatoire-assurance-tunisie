// Résumés par le sens et tonalité (public/resumes/index.json, produits par la collecte : tools/semantique/build-resumes.mjs).
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface SummaryLine { x: string; unite: number }
export interface Tone {
  indice: number; phrases: number; positives: number; negatives: number; neutres: number;
  exemples: { positives: SummaryLine[]; negatives: SummaryLine[] };
}
export interface DocSummary { resume?: SummaryLine[]; ton?: Tone }
export interface Summaries { genere_le: string; modeles: { resume: string; tonalite: string }; documents: Record<string, DocSummary> }

let cache: Summaries | null | undefined;
export function getSummaries(): Summaries | null {
  if (cache === undefined) {
    const f = join(process.cwd(), "public", "resumes", "index.json");
    cache = existsSync(f) ? (JSON.parse(readFileSync(f, "utf-8")) as Summaries) : null;
  }
  return cache;
}

/** Résumés et tonalité des rapports annuels, par slug de rapport. */
export function reportSummaries(): { modeles: Summaries["modeles"] | null; parRapport: Record<string, DocSummary> } {
  const s = getSummaries();
  const out: Record<string, DocSummary> = {};
  for (const [k, v] of Object.entries(s?.documents ?? {})) if (k.startsWith("p:")) out[k.slice(2)] = v;
  return { modeles: s?.modeles ?? null, parRapport: out };
}

export function regSummary(slug: string, lang: "fr" | "ar"): DocSummary | null {
  return getSummaries()?.documents[`r:${slug}:${lang}`] ?? null;
}

/** Lecture de l'indice de tonalité (−100 à +100) en trois classes. */
export function toneClass(indice: number): "pos" | "neu" | "neg" {
  return indice >= 10 ? "pos" : indice <= -10 ? "neg" : "neu";
}
