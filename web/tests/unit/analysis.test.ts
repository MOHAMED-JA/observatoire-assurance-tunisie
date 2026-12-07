import { describe, expect, it } from "vitest";
import { fmtMDT, fmtRatio, meetsTarget, pageUrl } from "@/lib/analysis";

const sp = (s: string | null) => s?.replace(/[  ]/g, " ");

describe("ratios d'analyse financière", () => {
  it("pourcentages et multiples", () => {
    expect(sp(fmtRatio("roe", "0.0912", "fr"))).toBe("9,1 %");
    expect(sp(fmtRatio("rotation_cp", "2.456", "fr"))).toBe("2,46 x");
    expect(fmtRatio("roe", null, "fr")).toBeNull();
  });
  it("objectifs du cours", () => {
    expect(meetsTarget("> 9 %", "0.12")).toBe(true);
    expect(meetsTarget("< 75 %", "0.80")).toBe(false);
    expect(meetsTarget("> 0 %", "-0.01")).toBe(false);
    expect(meetsTarget(null, "0.5")).toBeNull();
    expect(meetsTarget("> 9 %", null)).toBeNull();
  });
  it("montants et pages", () => {
    expect(sp(fmtMDT("1571835370", "fr"))).toBe("1 571,8");
    expect(pageUrl("https://x/a.pdf", 4)).toBe("https://x/a.pdf#page=4");
    expect(pageUrl("https://x/a.pdf", null)).toBe("https://x/a.pdf");
  });
});
