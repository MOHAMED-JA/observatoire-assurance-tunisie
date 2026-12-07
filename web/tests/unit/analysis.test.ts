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

describe("guide des ratios en langage courant", async () => {
  const { RATIO_PLAIN, POSTE_PLAIN, direction, ratioParts } = await import("@/lib/ratio-guide");
  const { readFileSync } = await import("node:fs");
  const data = JSON.parse(readFileSync(new URL("../../../data/public/analyse.json", import.meta.url), "utf8"));
  it("chaque ratio et chaque poste publiés ont une explication en français et en arabe", () => {
    for (const r of data.ratios) {
      expect(RATIO_PLAIN[r.code]?.q.fr, r.code).toBeTruthy();
      expect(RATIO_PLAIN[r.code]?.read.ar, r.code).toBeTruthy();
      for (const k of [...r.numerateur, ...r.moins, ...r.denominateur]) expect(POSTE_PLAIN[k]?.ar, k).toBeTruthy();
    }
  });
  it("calcul détaillé : numérateur, soustraction et coefficient", () => {
    const tms = { numerateur: ["CP"], moins: ["AI"], denominateur: ["CA"], coef: "0.2" };
    const p = ratioParts(tms, { CP: { valeur: "120" }, AI: { valeur: "20" }, CA: { valeur: "250" } });
    expect(p).toEqual({ num: 100, den: 50 });
    expect(ratioParts(tms, { CP: { valeur: "120" }, CA: { valeur: "250" } })).toBeNull();
    expect(ratioParts({ numerateur: ["RN"], moins: [], denominateur: ["CP"], coef: "1" }, { RN: { valeur: "5" }, CP: { valeur: "0" } })).toBeNull();
  });
  it("sens de lecture tiré de l'objectif", () => {
    expect(direction("> 9 %")).toBe("up");
    expect(direction("< 75 %")).toBe("down");
    expect(direction(null)).toBeNull();
  });
  it("les ratios recalculés à partir des postes donnent la valeur publiée", () => {
    let n = 0;
    for (const s of data.societes) for (const ex of s.exercices) for (const r of data.ratios) {
      const p = ratioParts(r, ex.postes);
      const v = ex.ratios[r.code];
      if (!p || v === null) continue;
      expect(Math.abs(p.num / p.den - Number(v)), `${s.company_id} ${ex.annee} ${r.code}`).toBeLessThan(0.00006);
      n++;
    }
    expect(n).toBeGreaterThan(0);
  });
});
