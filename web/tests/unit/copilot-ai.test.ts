import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { load } from "./load";
import { kb } from "./assistant-kb";
import type { Kb } from "@/lib/assistant-kb";
import { classify, mask, prepareModel, understand, type AiModel } from "@/lib/copilot-ai";
import { run } from "@/lib/copilot-engine";
import type { SiteLocale } from "@/lib/format";

const K = kb as Kb;
const model = JSON.parse(readFileSync("public/semantique/copilote.json", "utf8")) as AiModel;
const C = prepareModel(model);
const at = (fr: string) => model.questions.findIndex((q) => q?.fr === fr);
/** DEMO-TEST : vecteur fabriqué qui désigne nettement une question (le vrai modèle n'est pas chargé ici). */
const toward = (k: number) => Float32Array.from(model.moyenne, (m, d) => m + C.w[k * model.dim + d]! / 1000);
const see = (text: string, k: number, locale: SiteLocale = "fr", prev?: { companies: number[]; years: number[] }) => understand(text, { kb: K, locale, prev, classifier: C, embed: async () => toward(k) });
const id = (cle: string) => K.companies.find((c) => c.cle === cle)!.id;
const all = K.companies.map((c) => c.id);
const go = (q: string, lang: SiteLocale) => run(q, { kb: K, locale: lang, lang, base: "", bench: all, benchYears: [2024, 2025], branchIds: all, load: async (n) => load(n) });

describe("compréhension avancée du copilote", () => {
  it("chaque question type reçoit une réponse, dans les trois langues", async () => {
    for (const q of model.questions) {
      if (!q) continue;
      const s = q.fr.replace("{C}", "STAR").replace("{C}", "COMAR").replace("{G}", "Sfax");
      for (const l of ["fr", "ar", "en"] as const) expect((await go(s, l)).reply.unsure, `${l} : ${s}`).toBeFalsy();
    }
  });
  it("noms propres et années : lus dans la phrase, jamais devinés", () => {
    expect(mask("fais-moi un topo sur Astrée en 2024", K)).toMatchObject({ masked: "fais moi un topo sur X en 2024", companies: ["ASTREE"], year: "2024" });
    expect(mask("des agences à Sousse", K)).toMatchObject({ masked: "des agences à Y", place: { fr: "Sousse" } });
    expect(mask("???", K).masked).toBe("");
  });
  it("probabilités : somme 1, la bonne question en tête", () => {
    const k = at("C'est quoi le takaful ?"), p = classify(C, toward(k));
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(p.indexOf(Math.max(...p))).toBe(k);
  });
  it("remplit la compagnie, l'année et la langue ; reprend la compagnie dont on parlait", async () => {
    expect(await see("STAR a encaissé combien en 2024", at("Primes de {C}"), "en")).toEqual({ kind: "sure", question: { show: "Premiums of STAR 2024", ask: "Primes de STAR 2024" } });
    expect(await see("ils sont combien là-dedans", at("Combien d'employés à {C} ?"), "fr", { companies: [id("COMAR")], years: [] })).toMatchObject({ kind: "sure", question: { ask: "Combien d'employés à COMAR ?" } });
  });
  it("sans compagnie connue, ne propose aucune question qui en demande une", async () => {
    const g = await see("ils sont combien là-dedans", at("Combien d'employés à {C} ?"));
    expect(JSON.stringify(g)).not.toMatch(/\{C\}|employés à/);
  });
  it("hors sujet : ne force pas une réponse", async () => {
    expect(await see("une recette de cuisine", model.questions.findIndex((q) => q === null))).toEqual({ kind: "off" });
  });
  it("vecteur indécis : trois propositions, aucune réponse imposée", async () => {
    const g = await understand("bla bla", { kb: K, locale: "fr", classifier: C, embed: async () => Float32Array.from(model.moyenne) });
    expect(g.kind).toBe("maybe");
    if (g.kind === "maybe") expect(new Set(g.questions.map((q) => q.ask)).size).toBe(3);
  });
});
