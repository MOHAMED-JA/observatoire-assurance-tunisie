import { describe, expect, it } from "vitest";
import { companyName } from "@/lib/company-name";

describe("companyName", () => {
  it("garde les sigles, écrit les autres mots normalement", () => {
    expect(companyName("ASSURANCES MAGHREBIA VIE")).toBe("Assurances Maghrebia Vie");
    expect(companyName("ASSURANCES BIAT")).toBe("Assurances BIAT");
    expect(companyName("ASSURANCES AT-TAKAFULIA")).toBe("Assurances At-Takafulia");
    expect(companyName("GAT VIE")).toBe("GAT Vie");
    expect(companyName("TUNIS RE")).toBe("Tunis Re");
    expect(companyName("ASTREE")).toBe("Astrée");
    expect(companyName("STAR")).toBe("STAR");
  });
  it("laisse un nom déjà écrit en minuscules", () => {
    expect(companyName("BNA Assurances")).toBe("BNA Assurances");
    expect(companyName("Secteur")).toBe("Secteur");
  });
});
