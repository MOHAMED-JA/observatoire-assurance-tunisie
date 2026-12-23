import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardFile, fitSize, wrapText } from "@/lib/share-card";
import { DOSSIER_RATIOS, peersOf, signalsOf } from "@/lib/dossier";
import { getShareDict } from "@/lib/i18n-share";
import { getDossierDict } from "@/lib/i18n-dossier";
import { qrGrid, qrPath } from "@/lib/qr";
import type { Analysis, Company, Market } from "@/lib/types";

const file = <T,>(f: string) => JSON.parse(readFileSync(new URL(`../../../data/public/${f}.json`, import.meta.url), "utf8")) as T;
const analysis = file<Analysis>("analyse"), market = file<Market>("market"), companies = file<Company[]>("companies");

describe("QR code", () => {
  it("dessine les trois repères d'angle et accepte une adresse longue avec filtres", () => {
    const g = qrGrid("https://mohamed-ja.github.io/observatoire-assurance-tunisie/fr/duel/?a=5&b=2&annee=2025")!;
    const n = g.length;
    expect((n - 17) % 4).toBe(0);
    for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]] as const) expect(g.slice(r, r + 7).map((l) => l.slice(c, c + 7).map(Number).join("")).join("|")).toBe("1111111|1000001|1011101|1011101|1011101|1000001|1111111");
    expect(qrPath(g).startsWith("M4 4h1v1h-1z")).toBe(true);
    expect(qrGrid(`https://exemple.tn/?q=${"a".repeat(5000)}`)).toBeNull();
  });
});

describe("carte à partager", () => {
  const m = (s: string) => s.length * 10;
  it("coupe les titres aux mots et signale un texte abrégé", () => {
    expect(wrapText("Taux moyen mensuel du marché monétaire", 200, m, 3)).toEqual(["Taux moyen mensuel", "du marché monétaire"]);
    const cut = wrapText("un deux trois quatre cinq six", 90, m, 2);
    expect(cut).toHaveLength(2);
    expect(cut[1]).toMatch(/…$/);
    expect(cut.every((l) => m(l) <= 90)).toBe(true);
  });
  it("réduit un grand nombre et nomme le fichier sans accents", () => {
    expect([fitSize(900, 190, 800, 80), fitSize(900, 190, 1800, 80), fitSize(900, 190, 9000, 80)]).toEqual([190, 95, 80]);
    expect(cardFile({ label: "Ratio combiné", who: "STAR", value: "1", source: "" })).toBe("carte-ratio-combine-star.png");
    expect(cardFile({ label: "النسبة", value: "1", source: "" })).toMatch(/\.png$/);
  });
});

describe("dossier de réunion", () => {
  it("compare aux compagnies voisines du classement, y compris aux deux extrémités", () => {
    const ranked = market.secteur!.parts.at(-1)!.societes.filter((s) => s.company_id !== null).sort((a, b) => Number(b.primes_dt) - Number(a.primes_dt));
    for (const s of [ranked[0]!, ranked[Math.floor(ranked.length / 2)]!, ranked.at(-1)!]) {
      const p = peersOf(s.company_id!, market, analysis, companies)!;
      expect(p.rows).toHaveLength(5);
      expect(p.rows.map((r) => r.id)).toContain(s.company_id);
      expect([...p.rows].sort((a, b) => b.primes! - a.primes!)).toEqual(p.rows);
    }
    expect(peersOf(-1, market, analysis, companies)).toBeNull();
  });
  it("un point à surveiller réunit deux signes défavorables, jamais dans les deux listes", () => {
    let seen = 0;
    for (const c of companies) {
      const s = signalsOf(c.id, analysis);
      if (!s) continue;
      for (const w of s.watch) expect([w.target, w.year?.good, w.sector?.good].filter((x) => x === false).length).toBeGreaterThanOrEqual(2);
      for (const w of s.strong) expect([w.target, w.year?.good, w.sector?.good].filter((x) => x === true).length).toBeGreaterThanOrEqual(2);
      const both = new Set(s.watch.map((w) => w.ratio.code));
      expect(s.strong.some((w) => both.has(w.ratio.code))).toBe(false);
      seen += s.watch.length + s.strong.length;
    }
    expect(seen).toBeGreaterThan(20);
    expect(signalsOf(-1, analysis)).toBeNull();
    expect(DOSSIER_RATIOS.every((k) => analysis.ratios.some((r) => r.code === k))).toBe(true);
  });
  it("textes complets dans les trois langues", () => {
    for (const l of ["ar", "en"] as const) {
      expect(Object.keys(getShareDict(l)).sort()).toEqual(Object.keys(getShareDict("fr")).sort());
      expect(Object.keys(getDossierDict(l)).sort()).toEqual(Object.keys(getDossierDict("fr")).sort());
    }
  });
});
