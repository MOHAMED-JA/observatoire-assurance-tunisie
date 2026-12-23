import type { SiteLocale } from "./format";

export const NAV = ["home", "video", "market", "companies", "compare", "analysis", "benchmark", "duel", "merger", "why", "motor", "life", "health", "dashboards", "pins", "agents", "regulation", "news", "calendar", "updates", "assistant", "copilot", "builder", "sql", "simulator", "fan", "report", "presentation", "control", "story", "city", "time", "graph", "learn", "vintage", "morocco", "stress", "goal", "dinar", "detective", "factcheck", "myfigures", "manager", "stock", "rates"] as const;
/** Rubriques regroupées sous « Plus » dans la barre du grand écran (toutes restent dans le menu mobile).
 *  L'accueil ouvre la barre, en plus du nom du site à gauche qui y mène aussi ; la vidéo du mois vient juste après. */
export const NAV_MORE: readonly (typeof NAV)[number][] = ["duel", "merger", "why", "motor", "life", "health", "dashboards", "pins", "agents", "calendar", "updates", "assistant", "copilot", "builder", "sql", "simulator", "fan", "report", "presentation", "control", "story", "city", "time", "graph", "learn", "vintage", "morocco", "stress", "goal", "dinar", "detective", "factcheck", "myfigures", "manager", "stock", "rates"];
export const NAV_BAR: readonly (typeof NAV)[number][] = NAV.filter((k) => !NAV_MORE.includes(k));
/** Rubriques de la barre qui ne s'y affichent qu'à partir de 1536 px ; en dessous, elles passent dans « Plus »
 *  (la largeur des polices du système varie : Windows, macOS, Linux). */
export const NAV_WIDE_ONLY: readonly (typeof NAV)[number][] = ["compare", "benchmark", "regulation"];
/** Rubriques regroupées par thème (grand menu « Rubriques », feuille mobile et pied de page). Chaque rubrique
 *  sauf l'accueil apparaît dans un seul groupe. */
export const NAV_GROUPS = [
  { id: "data", keys: ["market", "companies", "compare", "duel", "analysis", "benchmark", "why", "motor", "life", "health", "agents", "stock", "rates", "morocco", "detective"] },
  { id: "follow", keys: ["video", "dashboards", "pins", "news", "calendar", "updates", "regulation", "report"] },
  { id: "tools", keys: ["assistant", "copilot", "builder", "sql", "merger", "simulator", "fan", "presentation", "control", "vintage", "stress", "goal", "factcheck", "myfigures"] },
  { id: "learn", keys: ["story", "city", "time", "graph", "learn", "dinar", "manager"] },
] as const satisfies readonly { id: string; keys: readonly (typeof NAV)[number][] }[];
export type NavGroupId = (typeof NAV_GROUPS)[number]["id"];
/** Pages « à propos des données » (pied de page). */
export const NAV_ABOUT = ["search", "api", "cite", "proofs", "method", "sources", "legal"] as const;
export type NavKey = (typeof NAV)[number] | "method" | "sources" | "legal" | "search" | "api" | "cite" | "proofs";
export const PATHS: Record<NavKey, string> = {
  home: "", manager: "dirigeant/", myfigures: "mes-chiffres/", factcheck: "verifier/", detective: "detective/", dinar: "dinar/", goal: "rebours/", stress: "resistance/", market: "marche/", companies: "compagnies/", compare: "comparateur/", analysis: "analyse/", benchmark: "benchmark/", duel: "duel/", merger: "fusion/", why: "pourquoi/", city: "ville/", copilot: "copilote/", motor: "auto/", life: "vie/", health: "sante/", agents: "agents/", regulation: "reglementation/", stock: "bourse/", rates: "taux/",
  news: "veille/", calendar: "calendrier/", updates: "nouveautes/", dashboards: "tableaux-de-bord/", pins: "mon-tableau/", assistant: "assistant/", builder: "graphiques/", sql: "sql/", simulator: "simulateur/", fan: "projections/", report: "rapport-mensuel/", video: "video-du-mois/", presentation: "presentation/", control: "salle-de-controle/", story: "recit/", time: "temps/", graph: "graphe/", learn: "apprendre/", vintage: "millesimes/", morocco: "maroc/", method: "methodologie/", sources: "sources/", legal: "mentions-legales/", search: "recherche/", api: "donnees-ouvertes/", cite: "citer/", proofs: "preuves/",
};

/** Texte sans accents ni casse, pour une recherche tolérante (« astree » trouve « ASTRÉE »). */
export function fold(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Éléments dont le libellé contient tous les mots de la requête, les débuts de libellé d'abord. */
export function searchItems<T extends { label: string; keywords?: string }>(items: T[], query: string): T[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  return items
    .filter((it) => { const hay = fold(`${it.label} ${it.keywords ?? ""}`); return words.every((w) => hay.includes(w)); })
    .sort((a, b) => Number(!fold(a.label).startsWith(words[0]!)) - Number(!fold(b.label).startsWith(words[0]!)));
}

/** Adresse d'une page dans la langue affichée. */
export const localeHref = (locale: SiteLocale, path: string) => `/${locale}/${path}`;

/** Partie du chemin après la langue (« /fr/marche/ » donne « marche/ »), avec ou sans préfixe de publication. */
export const stripLocale = (pathname: string) => pathname.replace(/^.*?\/(?:fr|ar|en)(?:\/|$)/, "");
