import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { indHint } from "@/lib/ind-hints";
import type { Benchmark } from "@/lib/benchmark";

const bm = JSON.parse(readFileSync(new URL("../../../data/public/benchmark.json", import.meta.url), "utf-8")) as Benchmark;

describe("explications des indicateurs", () => {
  it("chaque indicateur publié a son explication, dans les trois langues", () => {
    for (const { code } of bm.indicateurs) {
      for (const l of ["fr", "ar", "en"] as const) expect(indHint(code, l), `${code} ${l}`).toBeTruthy();
      expect(indHint(code, "ar")).toMatch(/[\u0600-\u06FF]/);
      expect(new Set([indHint(code, "fr"), indHint(code, "en")]).size).toBe(2);
    }
  });
  it("le S/P vie a son propre texte, l'évolution des effectifs aussi", () => {
    expect(indHint("sp_brut.vie", "fr")).toContain("épargne");
    expect(indHint("sp_brut.auto", "fr")).not.toContain("épargne");
    expect(indHint("effectifs.croissance", "fr")).not.toBe(indHint("effectifs", "fr"));
    expect(indHint("inconnu", "fr")).toBeUndefined();
  });
});
