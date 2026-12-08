import { describe, expect, it } from "vitest";
import { parseVisits } from "@/lib/analytics";

describe("parseVisits", () => {
  it("lit le total quel que soit le séparateur de milliers", () => {
    expect(parseVisits({ count: "1 234" })).toBe(1234); // DEMO-TEST
    expect(parseVisits({ count: "1,234" })).toBe(1234);
    expect(parseVisits({ count: "1 234" })).toBe(1234);
    expect(parseVisits({ count: 42 })).toBe(42);
  });
  it("refuse une réponse inattendue plutôt que d'inventer un chiffre", () => {
    for (const p of [null, "x", {}, { count: "" }, { count: "n/a" }, { count: -3 }, { count: Number.NaN }]) {
      expect(parseVisits(p)).toBeNull();
    }
  });
});
