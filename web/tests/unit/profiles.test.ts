// Profils de compagnies : règles appliquées à des tableaux fabriqués (DEMO-TEST).
import { describe, expect, it } from "vitest";
import { companyProfiles, profileOf, profileSummary } from "@/lib/profiles";
import type { BranchYear } from "@/lib/types";

function year(annee: number, rows: Record<string, Record<string, string>>): BranchYear {
  const societes = Object.entries(rows).map(([cle, valeurs]) => ({ cle, libelle: `DEMO-TEST ${cle}`, company_id: null as unknown as number, deduite: false, valeurs }));
  return { annee, url: "https://exemple.invalid/demo.pdf", page: 1, rapport_annee: annee, total: {}, notes: [], societes };
}
const none = { auto: null, sante: null, vie: null, risques_divers: null, incendie: null, transport: null, credit: null, agricole: null, accidents_travail: null };

describe("profils", () => {
  it("applique les règles dans l'ordre publié", () => {
    expect(profileOf({ ...none, vie: 85 })).toBe("vie");
    expect(profileOf({ ...none, vie: 60, auto: 40 })).toBe("dominante_vie");
    expect(profileOf({ ...none, credit: 90 })).toBe("credit");
    expect(profileOf({ ...none, auto: 55, sante: 35 })).toBe("auto");
    expect(profileOf({ ...none, auto: 40, sante: 30 })).toBe("sante");
    expect(profileOf({ ...none, auto: 40, incendie: 30, vie: 30 })).toBe("mixte");
  });

  it("classe les sociétés, signale un changement de profil et résume", () => {
    const years = [
      year(2020, { A: { auto: "700", vie: "300", total_directes: "1000" }, V: { vie: "500", total_directes: "500" } }),
      year(2022, { A: { auto: "400", vie: "600", total_directes: "1000" }, V: { vie: "900", total_directes: "900" },
        Z: { auto: "0", total_directes: "0" } }),
    ];
    const list = companyProfiles(years, 2022);
    expect(list.map((c) => c.cle)).toEqual(["A", "V"]);            // total nul : pas de profil
    expect(list[0]!.profile).toBe("dominante_vie");
    expect(list[0]!.before).toEqual({ annee: 2020, profile: "auto" });
    expect(list[1]!.before).toBeNull();
    expect(list[0]!.shares.vie).toBeCloseTo(60);
    const sum = profileSummary(list);
    expect(sum).toEqual([{ profile: "vie", n: 1, weight: expect.closeTo(47.37, 1) }, { profile: "dominante_vie", n: 1, weight: expect.closeTo(52.63, 1) }]);
    expect(companyProfiles(years, 1999)).toEqual([]);
  });
});
