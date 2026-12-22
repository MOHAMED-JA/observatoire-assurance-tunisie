// Phrases « Comprendre une compagnie » : contrôlées sur les vraies données publiées ; cas limites en DEMO-TEST.
import { describe, expect, it } from "vitest";
import { prepareBenchmark } from "@/lib/benchmark";
import { sentence, TOPICS } from "@/lib/i18n-comprendre";
import type { Analysis, Company, Market } from "@/lib/types";
import { understand, type Understanding } from "@/lib/understand";
import { load } from "./load";

const src = {
  market: load<Market>("market.json"), analysis: load<Analysis>("analyse.json"),
  benchmark: prepareBenchmark(load<Parameters<typeof prepareBenchmark>[0]>("benchmark.json")),
};
const companies = load<Company[]>("companies.json");
const of = (nom: string) => understand(companies.find((c) => c.nom === nom)!, src);

describe("comprendre une compagnie", () => {
  it("chaque phrase a son document source, sa page, et aucun champ non rempli", () => {
    for (const c of companies) {
      const u = understand(c, src);
      for (const topic of TOPICS) for (const locale of ["fr", "ar", "en"] as const) {
        const { text } = sentence(topic, u, c.nom, locale, "NA");
        expect(text === null, `${c.nom} ${topic}`).toBe(u[topic] === null);
        if (text === null) continue;
        expect(text).not.toMatch(/[{}]|NaN|undefined|Infinity|\bNA\b/);
        expect(text.split("**").length % 2).toBe(1);
        expect(u[topic]!.ref.url).toMatch(/^https:/);
        expect(u[topic]!.ref.page).toBeGreaterThan(0);
      }
    }
  });

  it("les chiffres sont ceux des documents", () => {
    const u = of("ASTREE");
    // FTUSA 2025 p. 34 ; états financiers 2025 p. 3 : résultat 34 769 144, capitaux propres 169 361 541
    if (u.result!.annee === 2025) {
      expect(u.result).toMatchObject({ net: 34.769144 });
      expect(u.result!.roe).toBeCloseTo((34769144 / 169361541) * 100, 1);
    }
    expect(u.size!.primes).toBeGreaterThan(200);
    expect(u.technical!.kind).toBe("combine");
    expect(u.mix!.top).toHaveLength(2);
  });

  it("société vie : une seule branche, et jamais de ratio combiné non-vie", () => {
    const u = of("ASSURANCES HAYETT");
    expect(u.mix!.top.map((x) => x.branch)).toEqual(["vie"]);
    expect(u.technical!.kind).toBe("rt");
    // BIAT est surtout vie, même si elle publie un ratio combiné non-vie
    expect(of("ASSURANCES BIAT").technical!.kind).toBe("rt");
  });

  it("réassureur : taille lue dans ses comptes, sans rang ni part ; données absentes dites", () => {
    const u = of("TUNIS RE");
    expect(u.size).toMatchObject({ rank: null, share: null, ref: { sourceId: "cmf_etats" } });
    expect(u.mix).toBeNull();
    expect(u.result!.market).toBeNull();
  });

  it("baisse, perte, singulier et capitaux propres négatifs (DEMO-TEST)", () => {
    const ref = { sourceId: "cmf_etats", url: "https://demo.test/", page: 1 };
    const u: Understanding = {
      size: null, mix: null,
      growth: { annee: 2030, year: { value: -4, market: 5 }, avg: { from: 2025, value: 3, market: -1 }, ref },
      technical: { annee: 2030, kind: "rt", value: -1.2, market: 10, ref },
      result: { annee: 2030, net: -1.5, equity: -3, roe: 50, market: 10, ref },
    };
    const s = (k: (typeof TOPICS)[number]) => sentence(k, u, "DEMO", "fr", "NA").text;
    expect(s("size")).toBeNull();
    expect(s("growth")).toBe("En 2030, ses primes ont baissé de **4,0 %** (marché : 5,0 %) ; depuis 2025, elles ont augmenté de **3,0 %** par an en moyenne (marché : −1,0 %).");
    expect(s("technical")).toBe("En 2030, pour 100 dinars de primes, son activité d'assurance a perdu **1,2 dinar** (marché : 10,0).");
    expect(s("result")).toBe("En 2030, elle a perdu **1,5 million de dinars** ; ses capitaux propres étaient négatifs (−3,0 millions de dinars).");
  });
});
