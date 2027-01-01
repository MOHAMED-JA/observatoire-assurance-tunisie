import { describe, expect, it } from "vitest";
import { prepareBenchmark } from "@/lib/benchmark";
import { annees, capitalDepart, compagniesVie, effet, eligibles } from "@/lib/filiale-vie";
import { FILIALE_TXT } from "@/lib/i18n-filiale";
import { load } from "./load";

const b = prepareBenchmark(load<Record<string, unknown>>("benchmark.json"));
const star = b.entites.find((e) => e.id === "c5")!, v = star.annees[2025]!.v;

describe("effet d'une filiale vie", () => {
  it("seules les sociétés mixtes qui publient les deux résultats", () => {
    const ids = eligibles(b).map((e) => e.id);
    expect(ids).toEqual(expect.arrayContaining(["c1", "c4", "c5", "c8", "c9"]));
    for (const x of ["c7", "c16", "c2", "c22", "g-gat"]) expect(ids).not.toContain(x);
  });
  it("les montants partagés redonnent le total, pour chaque société et chaque année", () => {
    for (const e of eligibles(b)) for (const y of annees(e)) {
      const r = effet(b, e, y, { capital: 15, dividende: 0 }), rtv = e.annees[y]!.v.RTV!;
      for (const k of ["CA", "PA", "CS", "RT"] as const) { const m = r.montants[k]; expect(Math.abs(m.avant! - m.mere! - m.filiale!), `${e.nom} ${y} ${k}`).toBeLessThan(3); }
      // bénéfice : il se déplace ; perte : l'économie d'impôt disparaît
      const ecart = r.montants.RN.mere! + r.montants.RN.filiale! - e.annees[y]!.v.RN!;
      expect(ecart, `${e.nom} ${y}`).toBeCloseTo(rtv > 0 ? 0 : rtv * r.taux, 0);
    }
  });
  it("le dividende revient à la société mère, le capital ne change que la couverture et le ROE de la filiale", () => {
    const sans = effet(b, star, 2025, { capital: 15, dividende: 0 }), avec = effet(b, star, 2025, { capital: 30, dividende: 1 });
    expect(avec.montants.RN.mere).toBeCloseTo(v.RN!, 0);
    expect(avec.montants.RN.filiale).toBe(sans.montants.RN.filiale);
    expect(avec.couverture).toBeCloseTo(sans.couverture! * 2, 9);
    expect(sans.taux).toBeCloseTo(v.IS! / v.RAI!, 9);
    expect(sans.part!.mere + sans.part!.filiale).toBeCloseTo(sans.part!.avant, 4);
    expect(sans.part!.rang.avant).toBe(1);
  });
  it("capital de départ : annoncé pour la STAR, sinon l'exigence arrondie, 10 MDT au moins", () => {
    expect(capitalDepart(star, 2025)).toBe(15);
    expect(capitalDepart(b.entites.find((e) => e.id === "c11")!, 2025)).toBe(10);
    expect(capitalDepart(b.entites.find((e) => e.id === "c9")!, 2025)).toBe(35);
  });
  it("les compagnies vie servent de repère ; textes complets", () => {
    expect(compagniesVie(b, 2025).map((x) => x.id)).toEqual(expect.arrayContaining(["c7", "c17", "c19", "c20"]));
    for (const l of ["ar", "en"] as const) { expect(Object.keys(FILIALE_TXT[l])).toEqual(Object.keys(FILIALE_TXT.fr)); expect(FILIALE_TXT[l].points).toHaveLength(4); }
  });
});
