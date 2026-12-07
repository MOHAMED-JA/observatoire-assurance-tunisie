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

/** Sources des rapports du secteur, dans l'ordre d'affichage. */
/** Logos des organismes du secteur (repris de leurs sites, cf. docs/SOURCES.md), pour les publications sans société. */
export const ORG_LOGOS: Record<string, { nom: string; logo: string }> = {
  CGA: { nom: "Comité Général des Assurances (CGA)", logo: "logos/org-cga.png" },
  FTUSA: { nom: "Fédération Tunisienne des Sociétés d'Assurances (FTUSA)", logo: "logos/org-ftusa.png" },
};

export const SECTOR_SOURCES = ["cga_rapports", "ftusa_rapport"] as const;

/** Du plus récent au plus ancien : exercice d'abord (un rapport sans date de publication garde son rang),
 *  puis date de publication, puis titre. La date de collecte n'entre pas en compte : un vieux rapport
 *  découvert aujourd'hui ne passe pas devant un rapport récent. */
export function byRecency(a: NewsItem, b: NewsItem): number {
  return newsYear(b.titre) - newsYear(a.titre) || (b.date ?? "").localeCompare(a.date ?? "")
    || a.titre.localeCompare(b.titre, "fr", { numeric: true });
}

/** Accueil : dernier rapport de chaque organisme du secteur (CGA, FTUSA) et derniers rapports des sociétés. */
export function latestNews(items: NewsItem[], companyCount = 4): { sector: NewsItem[]; companies: NewsItem[] } {
  const sector = SECTOR_SOURCES.map((s) => items.filter((n) => n.source_id === s).sort(byRecency)[0])
    .filter((n): n is NewsItem => n !== undefined);
  const companies = items.filter((n) => n.company_id != null).sort(byRecency).slice(0, companyCount);
  return { sector, companies };
}
