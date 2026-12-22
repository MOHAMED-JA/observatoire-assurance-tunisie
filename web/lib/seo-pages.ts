// Pages du site déclarées aux moteurs de recherche (plan du site).
import { getCompanies, getReglementation } from "./data";
import { NAV, NAV_ABOUT, PATHS } from "./nav";
export { languageUrls } from "./seo";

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
