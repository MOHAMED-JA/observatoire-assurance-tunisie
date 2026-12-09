// Base de l'assistant construite sur les vraies données exportées (partagée par les tests).
import { buildKb } from "@/lib/assistant-kb";
import type { Activity, Agents, Analysis, Company, Market, Publications, RapportTexte, Rate } from "@/lib/types";
import { load } from "./load";

export const kb = buildKb({
  companies: load<Company[]>("companies.json"), analysis: load<Analysis>("analyse.json"), market: load<Market>("market.json"),
  agents: load<Agents>("agents.json"), rates: load<Record<string, Rate>>("rates.json"), activity: load<Activity>("activity.json"),
  etats: load<Publications>("publications.json").etats_financiers, rapports: load<{ rapports: RapportTexte[] }>("rapports.json").rapports,
});
