import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardFile, fitSize, wrapText } from "@/lib/share-card";
import { DOSSIER_RATIOS, peersOf, signalsOf } from "@/lib/dossier";
import { getShareDict } from "@/lib/i18n-share";
import { getDossierDict } from "@/lib/i18n-dossier";
import { eraseRules, flatten, skew } from "@/lib/photo-clean";
import { cleanText, columns, doubtful, sureShare, targetScale } from "@/lib/photo-read";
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

describe("photo d'un document", () => {
  const W = 200, H = 120, page = (f: (x: number, y: number) => number) => Uint8ClampedArray.from({ length: W * H }, (_, i) => f(i % W, Math.floor(i / W)));
  it("aplanit une ombre sans effacer le texte", () => {
    // papier de 240 à 80 de gauche à droite, un trait de lettre dans la partie sombre
    const g = flatten(page((x, y) => { const paper = 240 - 0.8 * x; return x >= 150 && x < 153 && y > 50 && y < 60 ? paper * 0.3 : paper; }), W, H);
    expect(g[100 * W + 10]!).toBeGreaterThan(225);
    expect(g[100 * W + 190]!).toBeGreaterThan(225);
    expect(g[55 * W + 151]!).toBeLessThan(110);
  });
  it("efface le quadrillage d'un tableau et garde les lettres et les virgules", () => {
    const rule = (x: number, y: number) => y % 40 === 5 || x % 60 === 5, ink = (x: number, y: number) => x >= 20 && x < 24 && y >= 15 && y < 27;
    const g = page((x, y) => (rule(x, y) || ink(x, y) ? 0 : 255));
    expect(eraseRules(g, W, H)).toBe(true);
    expect(g[5 * W + 100]).toBe(255);
    expect(g[20 * W + 21]).toBe(0);
    const plain = page((x, y) => (ink(x, y) ? 0 : 255));
    expect(eraseRules(plain, W, H)).toBe(false);
    expect(plain[20 * W + 21]).toBe(0);
  });
  it("mesure l'inclinaison des lignes", () => {
    const lines = (deg: number) => page((x, y) => { const v = y - x * Math.tan((deg * Math.PI) / 180); return (((v % 20) + 20) % 20) < 7 && x % 9 < 6 ? 0 : 255; });
    for (const d of [0, 4, -6]) expect(Math.abs(skew(lines(d), W, H) - d)).toBeLessThanOrEqual(0.5);
    expect(skew(page(() => 255), W, H)).toBe(0);
  });
  it("signale les nombres mal lus et les virgules sans doute perdues", () => {
    const w = (text: string, confidence = 95) => ({ text, confidence });
    expect(doubtful([w("482,8"), w("11,4%"), w("318,2"), w("75%"), w("2025"), w("7,1", 40)])).toEqual(["75%", "7,1"]);
    expect(doubtful([w("2025"), w("482,8"), w("114")])).toEqual(["114"]);
    expect(doubtful([w("article"), w("56"), w("2016")])).toEqual([]);
    expect(sureShare([w("abcd"), w("efgh", 10)])).toBe(0.5);
    expect([targetScale(4800, 100), targetScale(2000, 100), targetScale(700, 100)]).toEqual([0.5, 1, 2]);
    const at = (text: string, x0: number, x1: number) => ({ text, bbox: { x0, x1, y0: 0, y1: 20 } });
    expect(columns([at("Primes", 0, 60), at("2025", 66, 100), at("482,8", 160, 200)])).toBe("Primes 2025\t482,8");
    const down = (text: string, y0: number, y1: number) => ({ text, bbox: { x0: 0, x1: 20, y0, y1 } });
    expect(columns([down("Primes", 0, 60), down("2025", 66, 100), down("482,8", 160, 200)])).toBe("Primes 2025\t482,8");
    expect(cleanText("| STAR | 482,8 |\n—— \n\n Part  11 ")).toBe("STAR 482,8\nPart 11");
  });
});
