import { describe, expect, it } from "vitest";
import { load } from "./load";
import { buildCity, FOOTPRINT, heightOf, MAX_HEIGHT, PITCH, spiral, walk } from "@/lib/city";
import { buildMarketYears } from "@/lib/market-years";
import type { Company, Market } from "@/lib/types";

const years = buildMarketYears(load<Market>("market.json").secteur!.parts, Object.fromEntries(load<Company[]>("companies.json").map((c) => [c.id, c.nom])));
const city = buildCity(years);

describe("ville 3D", () => {
  it("une parcelle par compagnie, sans superposition, la plus grande au centre", () => {
    const keys = new Set(years.flatMap((y) => y.compagnies.map((p) => p.key)));
    expect(city.lots.map((l) => l.key).sort()).toEqual([...keys].sort());
    expect(new Set(city.lots.map((l) => `${l.x},${l.z}`)).size).toBe(city.lots.length);
    expect(city.lots[0]).toMatchObject({ x: 0, z: 0, peak: city.max });
    expect(spiral(9).every(([x, z]) => Math.abs(x) <= 1 && Math.abs(z) <= 1)).toBe(true);
  });
  it("hauteur strictement proportionnelle aux primes, même échelle pour toutes les années", () => {
    expect(heightOf(city.max, city.max)).toBe(MAX_HEIGHT);
    expect(heightOf(city.max / 2, city.max)).toBe(MAX_HEIGHT / 2);
    expect(heightOf(0, city.max)).toBe(0);
    for (const y of years) for (const p of y.compagnies) expect(heightOf(p.primes, city.max)).toBeLessThanOrEqual(MAX_HEIGHT);
  });
  it("on ne traverse pas les immeubles et on ne sort pas de la ville", () => {
    const b = [{ x: 0, z: 0 }];
    expect(walk([5, 0], [1, 0], b, 40)).toEqual([5, 0]);
    expect(walk([5, 0], [2, 3.5], b, 40)).toEqual([2, 3.5]);
    expect(walk([39, 10], [41, 11], b, 40)).toEqual([39, 11]);
    expect(FOOTPRINT + 1.4).toBeLessThan(PITCH); // la rue laisse passer
  });
});
