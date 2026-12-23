import type { AiInput } from "./ai-pages";
import { getAnalysis, getCompanies, getMarket, getMeta } from "./data";
import { SITE_URL } from "./seo";

export const aiInput = (): AiInput => ({ site: SITE_URL, date: getMeta().genere_le, analysis: getAnalysis(), market: getMarket(), companies: getCompanies() });
export const text = (body: string, type = "text/plain") => new Response(body, { headers: { "Content-Type": `${type}; charset=utf-8` } });
