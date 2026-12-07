import { newsYear } from "./format";
import { fold } from "./nav";
import type { NewsItem } from "./types";

export interface NewsFilters { q: string; org: string; year: string; company: string }
export const NO_FILTER: NewsFilters = { q: "", org: "all", year: "all", company: "all" };

/** Organisme publiant (CMF, CGA, FTUSA) d'une source de veille. */
export const orgOf = (sourceId: string): string => sourceId.split("_")[0]!.toUpperCase();

export function filterNews(items: NewsItem[], f: NewsFilters): NewsItem[] {
  const words = fold(f.q).split(/\s+/).filter(Boolean);
  return items
    .filter((n) => f.org === "all" || orgOf(n.source_id) === f.org)
    .filter((n) => f.year === "all" || String(newsYear(n.titre)) === f.year)
    .filter((n) => f.company === "all" || String(n.company_id) === f.company)
    .filter((n) => words.every((w) => fold(n.titre).includes(w)))
    .sort((a, b) => newsYear(b.titre) - newsYear(a.titre) || a.titre.localeCompare(b.titre, "fr", { numeric: true }));
}

/** Filtres lus dans l'adresse (?q=&source=&annee=&societe=), pour partager une sélection. */
export function filtersFromQuery(search: string): NewsFilters {
  const p = new URLSearchParams(search);
  return { q: p.get("q") ?? "", org: p.get("source") ?? "all", year: p.get("annee") ?? "all", company: p.get("societe") ?? "all" };
}

export function filtersToQuery(f: NewsFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.org !== "all") p.set("source", f.org);
  if (f.year !== "all") p.set("annee", f.year);
  if (f.company !== "all") p.set("societe", f.company);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Exercices présents, du plus récent au plus ancien (0 = exercice non indiqué, exclu). */
export function newsYears(items: NewsItem[]): number[] {
  return [...new Set(items.map((n) => newsYear(n.titre)).filter((y) => y > 0))].sort((a, b) => b - a);
}
