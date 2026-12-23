// Lecture des JSON publics au moment de la construction (export statique). Côté serveur uniquement.
import "server-only";
import { prepareBenchmark, type Benchmark } from "./benchmark";
import type { LoisFinances } from "./lois-finances";
import type { Maroc } from "./maroc";
import type { PressItem } from "./press";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Activity, Agents, Analysis, Changes, Company, Market, Meta, NewsItem, Publications, RapportTexte, Rate, Reglementation, SourceStatus } from "./types";

const DATA_DIR = process.env.OAT_DATA_DIR ?? join(process.cwd(), "..", "data", "public");
const cache = new Map<string, unknown>();

function load<T>(name: string): T {
  if (!cache.has(name)) cache.set(name, JSON.parse(readFileSync(join(DATA_DIR, name), "utf-8")));
  return cache.get(name) as T;
}

/** Contenu brut d'un JSON public (données ouvertes, publié tel quel). */
export function rawData(name: string): string {
  return readFileSync(join(DATA_DIR, name), "utf-8");
}

export const getMeta = () => load<Meta>("meta.json");
export const getSources = () => load<SourceStatus[]>("sources.json");
export const getRates = () => load<Record<string, Rate>>("rates.json");
export const getMarket = () => load<Market>("market.json");
export const getCompanies = () => load<Company[]>("companies.json");
export const getActivity = () => load<Activity>("activity.json");
export const getPress = () => load<PressItem[]>("actualites.json");
export const getNews = () => load<NewsItem[]>("news.json");
export const getAnalysis = () => load<Analysis>("analyse.json");
export const getAgents = () => load<Agents>("agents.json");
export const getReglementation = () => load<Reglementation>("reglementation.json");
export const getPublications = () => load<Publications>("publications.json");
export const getMaroc = () => load<Maroc>("maroc.json");
export const getLoisFinances = () => load<LoisFinances>("lois_finances.json");
export const getChanges = () => load<Changes>("changes.json");
export const getRapports = () => load<{ rapports: RapportTexte[] }>("rapports.json").rapports;

/** Benchmark allégé pour la page (nombres, postes utiles, logos des sociétés). */
export function getBenchmark(): Benchmark {
  const logos = Object.fromEntries(getCompanies().map((c) => [c.id, c.logo ?? null]));
  return prepareBenchmark(load<Record<string, unknown>>("benchmark.json"), logos);
}

export function getCompany(id: number): Company | undefined {
  return getCompanies().find((c) => c.id === id);
}
