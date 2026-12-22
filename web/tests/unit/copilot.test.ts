import { describe, expect, it } from "vitest";
import { load } from "./load";
import { parseCommand } from "@/lib/copilot";
import { run } from "@/lib/copilot-engine";
import { getCopilotDict } from "@/lib/i18n-copilote";
import { prepareBenchmark } from "@/lib/benchmark";
import type { Kb } from "@/lib/assistant-kb";
import type { Market } from "@/lib/types";
import { kb as kb } from "./assistant-kb";

const bm = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const market = load<Market>("market.json");
const scope = {
  bench: bm.entites.filter((e) => e.type === "societe").map((e) => e.membres[0]!), benchYears: bm.annees,
  branchIds: [...new Set(market.secteur!.branches!.annees.flatMap((y) => y.societes.map((s) => s.company_id)))].filter((x): x is number => x !== null),
};
const id = (cle: string) => (kb as Kb).companies.find((c) => c.cle === cle)!.id;
const cmd = (s: string, l: "fr" | "ar" | "en" = "fr") => parseCommand(s, { companies: (kb as Kb).companies, ...scope }, l);

describe("copilote : compréhension", () => {
  it.each([
    ["compare STAR et GAT en 2025", "fr"], ["Comparez la STAR avec GAT pour 2025", "fr"], ["STAR contre gate en 2025", "fr"], ["قارن ستار و GAT في 2025", "ar"], ["compare STAR and GAT in 2025", "en"],
  ] as const)("duel : %s", (s, l) => {
    expect(cmd(s, l)).toMatchObject({ kind: "duel", a: id("STAR"), b: id("GAT"), year: 2025 });
  });
  it.each([
    ["ouvre la branche auto", "fr", "/fr/auto/"], ["Ouvre l'automobile", "fr", "/fr/auto/"], ["va à la réglementation s'il te plaît", "fr", "/fr/reglementation/"], ["benchmark", "fr", "/fr/benchmark/"],
    ["montre la carte des agents", "fr", "/fr/agents/"], ["افتح فرع السيارات", "ar", "/ar/auto/"], ["اذهب إلى التشريع", "ar", "/ar/reglementation/"], ["open motor insurance", "en", "/en/auto/"], ["go to the benchmark", "en", "/en/benchmark/"],
    ["ouvre la page d'accueil", "fr", "/fr/"], ["ouvre l'assurance vie", "fr", "/fr/vie/"], ["ouvre le simulateur de fusion", "fr", "/fr/fusion/"],
  ] as const)("page : %s", (s, l, href) => expect(cmd(s, l)).toMatchObject({ kind: "page", href }));
  it("compagnie, fusion, variation, contrôle", () => {
    expect(cmd("montre la fiche de BH Assurance")).toMatchObject({ kind: "company", id: id("BH") });
    expect(cmd("ouvre CARTE")).toMatchObject({ kind: "company", id: id("CARTE") });
    expect(cmd("et si GAT et GAT VIE fusionnaient ?")).toMatchObject({ kind: "merger", a: id("GAT"), b: id("GAT VIE") });
    expect(cmd("pourquoi les primes ont augmenté en 2025 ?")).toMatchObject({ kind: "why", subject: "s", to: 2025 });
    expect(cmd("pourquoi les primes de STAR ont changé entre 2023 et 2025")).toMatchObject({ kind: "why", subject: `c${id("STAR")}`, from: 2023, to: 2025 });
    expect(cmd("لماذا ارتفعت الأقساط في 2025", "ar")).toMatchObject({ kind: "why", subject: "s", to: 2025 });
    expect(cmd("stop")).toEqual({ kind: "stop" });
    expect(cmd("توقف", "ar")).toEqual({ kind: "stop" });
    expect(cmd("retour")).toEqual({ kind: "back" });
  });
  it.each(["primes de STAR en 2024", "compare le ROE de STAR et GAT", "quelle est la part de marché de COMAR", "combien d'agents à Sfax", "compare STAR et GAT en 1999", "bonjour", ""])("reste une question : %s", (s) => {
    expect(cmd(s).kind).toBe("ask");
  });
  it("tous les exemples affichés sont compris et exécutés", async () => {
    for (const l of ["fr", "ar", "en"] as const) for (const [i, g] of getCopilotDict(l).groups.entries()) for (const e of g.e) {
      const kinds = [["duel"], ["page", "company"], ["why"], ["merger"], ...(l === "en" ? [] : [["ask"]]), ["stop", "back"]][i]!;
      expect(kinds, `${l} : ${e}`).toContain(cmd(e, l).kind);
      const o = await run(e, { kb: kb as Kb, locale: l, base: "", load: async (n) => load(n), ...scope });
      expect(o.reply.ok, `${l} : ${e} → ${o.reply.text}`).toBe(true);
      expect(o.reply.text, e).not.toMatch(/\{\w+\}|undefined|NaN/);
    }
  });
});

describe("copilote : réponse", () => {
  const go = (s: string) => run(s, { kb: kb as Kb, locale: "fr", base: "", load: async (n) => load(n), ...scope });
  it("duel, fusion et variation : chiffres et source", async () => {
    const d = await go("compare STAR et GAT en 2025");
    expect(d.go).toBe(`/fr/duel/?a=c${id("STAR")}&b=c${id("GAT")}&y=2025`);
    expect(d.reply.sources.length).toBeGreaterThan(0);
    const f = await go("fusion de STAR et BIAT en 2025");
    expect(f.reply.text).toMatch(/pas une prévision.*18,9 %/);
    const w = await go("pourquoi les primes ont augmenté en 2025");
    expect(w.reply.text).toContain("419,2");
    expect(w.reply.sources[0]!.label).toBe("FTUSA 2025");
  });
  it("dit qu'il n'a pas compris plutôt que d'inventer", async () => {
    const r = await go("quel temps fait-il demain à Paris");
    expect(r.reply.ok).toBe(false);
    expect(r.go).toBeUndefined();
  });
});
