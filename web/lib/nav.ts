import type { SiteLocale } from "./format";

export const NAV = ["home", "video", "market", "companies", "analysis", "benchmark", "duel", "merger", "why", "motor", "life", "health", "dashboards", "agents", "regulation", "press", "news", "calendar", "updates", "assistant", "builder", "sql", "fan", "report", "presentation", "control", "story", "city", "time", "graph", "learn", "vintage", "morocco", "stress", "goal", "dinar", "detective", "factcheck", "myfigures", "manager", "stock", "rates"] as const;
/** Douze espaces : le menu n'affiche qu'eux, et chaque page montre les onglets de son espace. La première rubrique
 *  est la page d'entrée. Chaque rubrique figure dans un seul espace ou dans les outils avancés. */
export const SPACES = [
  { id: "home", keys: ["home"] },
  { id: "market", keys: ["market", "time", "morocco", "city"] },
  { id: "companies", keys: ["companies", "graph"] },
  { id: "compare", keys: ["duel", "benchmark", "merger", "myfigures"] },
  { id: "branches", keys: ["motor", "life", "health"] },
  { id: "analysis", keys: ["analysis", "dashboards", "why", "detective"] },
  { id: "forecast", keys: ["fan", "stress", "goal"] },
  { id: "stock", keys: ["stock", "rates"] },
  { id: "agents", keys: ["agents"] },
  { id: "regulation", keys: ["regulation"] },
  { id: "news", keys: ["press", "news", "calendar", "updates", "report", "video"] },
  { id: "assistant", keys: ["assistant", "factcheck"] },
  { id: "learn", keys: ["learn", "story", "dinar", "manager"] },
] as const satisfies readonly { id: string; keys: readonly (typeof NAV)[number][] }[];
export type SpaceId = (typeof SPACES)[number]["id"];
/** Outils d'utilisateurs avancés : hors des espaces, rangés en bas du menu et du pied de page. */
export const NAV_TOOLS = ["builder", "sql", "vintage", "presentation", "control"] as const satisfies readonly (typeof NAV)[number][];
/** Espaces affichés directement dans la barre du grand écran ; les autres sont dans le menu « Rubriques ». */
export const BAR_SPACES: readonly SpaceId[] = ["market", "companies", "compare", "analysis", "regulation", "news"];
/** Ceux-là seulement à partir de 1536 px (la largeur des polices du système varie). */
export const BAR_WIDE_ONLY: readonly SpaceId[] = ["regulation", "news"];
/** Pages de l'espace Réglementation qui ne sont pas des rubriques. */
export const REG_PAGES = ["code-essentiel/", "lois-de-finances/", "comparer/"] as const;
/** Pages « à propos des données » (pied de page). */
export const NAV_ABOUT = ["search", "api", "cite", "proofs", "method", "sources", "legal"] as const;
/** Rubriques réunies avec une autre : leur ancienne adresse redirige (components/moved.tsx), leur nom reste cherchable. */
export type MergedKey = "compare" | "copilot" | "simulator" | "pins";
export type NavKey = (typeof NAV)[number] | MergedKey | "method" | "sources" | "legal" | "search" | "api" | "cite" | "proofs";
export const PATHS: Record<NavKey, string> = {
  home: "", manager: "dirigeant/", myfigures: "mes-chiffres/", factcheck: "verifier/", detective: "detective/", dinar: "dinar/", goal: "rebours/", stress: "resistance/", market: "marche/", companies: "compagnies/", compare: "duel/?onglet=evolution", analysis: "analyse/", benchmark: "benchmark/", duel: "duel/", merger: "fusion/", why: "pourquoi/", city: "ville/", copilot: "assistant/", motor: "auto/", life: "vie/", health: "sante/", agents: "agents/", regulation: "reglementation/", stock: "bourse/", rates: "taux/",
  press: "actualites/", news: "veille/", calendar: "calendrier/", updates: "nouveautes/", dashboards: "tableaux-de-bord/", pins: "tableaux-de-bord/?vue=epingles", assistant: "assistant/", builder: "graphiques/", sql: "sql/", simulator: "projections/?onglet=hypotheses", fan: "projections/", report: "rapport-mensuel/", video: "video-du-mois/", presentation: "presentation/", control: "salle-de-controle/", story: "recit/", time: "temps/", graph: "graphe/", learn: "apprendre/", vintage: "millesimes/", morocco: "maroc/", method: "methodologie/", sources: "sources/", legal: "mentions-legales/", search: "recherche/", api: "donnees-ouvertes/", cite: "citer/", proofs: "preuves/",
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

/** Rubrique affichée (« compagnies/12/ » donne « companies »), ou undefined pour les pages « à propos ». */
export function navKeyOf(rest: string): (typeof NAV)[number] | undefined {
  if (rest === "") return "home";
  return NAV.find((k) => k !== "home" && rest.startsWith(PATHS[k]));
}

/** Espace de la page affichée. La recherche par le sens fait partie de la réglementation. */
export function spaceOf(rest: string): (typeof SPACES)[number] | undefined {
  const k = rest.startsWith(PATHS.search) ? "regulation" : navKeyOf(rest);
  return SPACES.find((s) => (s.keys as readonly string[]).includes(k ?? ""));
}
