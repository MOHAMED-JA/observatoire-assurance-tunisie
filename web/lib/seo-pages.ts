// Pages du site déclarées aux moteurs de recherche (plan du site).
import { IDS } from "@/content/cours/plan";
import { getCompanies, getReglementation } from "./data";
import { NAV, NAV_ABOUT, PATHS } from "./nav";
export { languageUrls } from "./seo";

/** Chapitres du cours : écrits en français, déclarés dans cette seule langue. */
export const coursPaths = (): string[] => ["questions", "modeles", "lexique", "parcours", ...IDS].map((id) => `${PATHS.learn}cours/${id}/`);

/** Adresses (relatives à la langue) de toutes les pages publiques indexables. */
export function sitemapPaths(): string[] {
  const docs = getReglementation().documents ?? [];
  return [
    ...[...NAV, ...NAV_ABOUT].map((k) => PATHS[k]),
    `${PATHS.regulation}lois-de-finances/`,
    `${PATHS.regulation}code-essentiel/`,
    `${PATHS.regulation}comparer/`,
    ...getCompanies().flatMap((c) => [`${PATHS.companies}${c.id}/`, `${PATHS.companies}${c.id}/fiche/`]),
    ...docs.map((d) => `${PATHS.regulation}${d.slug}/`),
  ];
}
