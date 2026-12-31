import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { agenda, dateValide, ecart, echeance, SITUATIONS } from "@/lib/delais";
import { getDelaisDict } from "@/lib/i18n-delais";
import type { RegBlock } from "@/lib/types";

const blocs = (JSON.parse(readFileSync(join(__dirname, "..", "..", "public", "textes", "code-assurances.fr.json"), "utf-8")) as { blocs: (RegBlock & { num?: string; x?: string })[] }).blocs;
const loi = (num: string) => blocs.slice(0, 330).filter((b) => b.num === num).map((b) => b.x ?? "").join("\n");
/** Ce que dit l'article, mot pour mot. */
const MOTS: Record<string, string> = {
  declarer: "cinq jours ouvrés", declarerVol: "deux jours ouvrés en cas de vol", declarerBetail: "vingt-quatre heures en cas de mortalité du bétail", agir: "délai de deux ans", agirRoute: "délai de trois ans", saisir: "trois ans à compter de la date où elle a eu connaissance de la non assurance",
  reclamer: "délai maximum d’un mois", offre: "délai maximum de six mois", payer: "délai maximum de trente jours", suspension: "vingt jours après l'envoi", resiliation: "dix jours à partir de l'expiration du délai", prevenir: "deux mois", signaler: "délai de huit jours", suspendu: "dix jours après la date d'aliénation", fini: "délai de deux mois",
};

describe("délais du code des assurances", () => {
  it("chaque durée est écrite dans l'article cité", () => {
    const xs = SITUATIONS.flatMap((s) => [...s.echeances]);
    expect(xs.filter((e) => !loi(e.num).includes(MOTS[e.id]!)).map((e) => `${e.id} article ${e.num}`)).toEqual([]);
  });
  it("les trois langues décrivent les mêmes situations", () => {
    for (const l of ["fr", "ar", "en"] as const) {
      const d = getDelaisDict(l);
      for (const s of SITUATIONS) { expect(d.situations[s.id].every(Boolean)).toBe(true); for (const e of s.echeances) expect(d.echeances[e.id].every(Boolean)).toBe(true); }
    }
  });
  it("jours ouvrés : l'exemple du Grand Livre, du jeudi au jeudi suivant", () => {
    expect(echeance("2026-12-31", { unite: "ouvres", n: 5 })).toBe("2027-01-07");
    expect(echeance("2027-01-01", { unite: "ouvres", n: 2 })).toBe("2027-01-05");
    expect(echeance("2027-01-02", { unite: "ouvres", n: 2 })).toBe("2027-01-05");
  });
  it("mise en demeure du 3 avril : 23 avril, puis 3 mai", () => {
    expect(echeance("2027-04-03", { unite: "jours", n: 20 })).toBe("2027-04-23");
    expect(echeance("2027-04-03", { unite: "jours", n: 30 })).toBe("2027-05-03");
  });
  it("mois et années : fins de mois et années bissextiles", () => {
    expect(echeance("2027-04-30", { unite: "mois", n: 2, avant: true })).toBe("2027-02-28");
    expect(echeance("2027-12-31", { unite: "mois", n: 2 })).toBe("2028-02-29");
    expect(echeance("2028-02-29", { unite: "ans", n: 3 })).toBe("2031-02-28");
    expect(echeance("2027-01-15", { unite: "mois", n: 2, avant: true })).toBe("2026-11-15");
  });
  it("dates impossibles refusées, écart en jours", () => {
    expect(["2027-02-30", "", "27-01-01", "2027-13-01"].map(dateValide)).toEqual([false, false, false, false]);
    expect(ecart("2026-12-30", "2027-01-02")).toBe(3);
  });
  it("agenda : lignes de 75 octets au plus, virgules protégées", () => {
    const x = agenda([{ date: "2027-01-07", titre: "التصريح بالحادث, vite; oui", detail: getDelaisDict("ar").echeances.agir[1] }], new Date("2026-12-31T10:00:00Z"));
    expect(x.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true);
    expect(x.replace(/\r\n /g, "")).toContain("SUMMARY:التصريح بالحادث\\, vite\\; oui");
    expect(x).toContain("DTSTART;VALUE=DATE:20270107");
  });
});
