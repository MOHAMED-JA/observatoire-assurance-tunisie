export const NAV = ["home", "market", "companies", "compare", "analysis", "agents", "regulation", "stock", "rates", "news"] as const;
export type NavKey = (typeof NAV)[number] | "method" | "sources" | "legal";
export const PATHS: Record<NavKey, string> = {
  home: "", market: "marche/", companies: "compagnies/", compare: "comparateur/", analysis: "analyse/", agents: "agents/", regulation: "reglementation/", stock: "bourse/", rates: "taux/",
  news: "veille/", method: "methodologie/", sources: "sources/", legal: "mentions-legales/",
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
