// DEMO-TEST : séries fictives, uniquement pour vérifier la logique « telle que publiée à une date ».
import { describe, expect, it } from "vitest";
import { cleSerie, corrections, dateParDefaut, enMDT, lignes, parseCle, societes, versionA, type Millesimes } from "@/lib/millesimes";

const m: Millesimes = {
  methode: "DEMO-TEST",
  depuis: "2030-01-20",
  jusqu_a: "2031-04-20",
  indicateurs: [{ code: "primes_emises.total", fr: "Primes émises", ar: "الأقساط الصادرة", unite: "kTND" }],
  documents: ["https://exemple.test/a.pdf", "https://exemple.test/b.pdf"],
  series: {
    "primes_emises.total|7|2030-T1": [["2030-04-20", "1000", 0, 2], ["2031-04-20", "1100", 1, 3]],
    "primes_emises.total|7|2030-T2": [["2030-07-20", "2000", 0, null]],
    "primes_emises.total|3|2030-T1": [["2030-04-21", "500", null, null]],
    "ef.CA|9|2030": [["2031-04-01", "10", null, null]],
  },
  nb_revisions: 1,
};

describe("millésimes (DEMO-TEST)", () => {
  it("choisit la dernière version publiée au plus tard à la date", () => {
    const v = m.series["primes_emises.total|7|2030-T1"]!;
    expect(versionA(v, "2030-04-19")).toBeNull();
    expect(versionA(v, "2030-04-20")?.[1]).toBe("1000");
    expect(versionA(v, "2031-12-31")?.[1]).toBe("1100");
  });

  it("liste les sociétés d'un indicateur et lit les clés", () => {
    expect(societes(m, "primes_emises.total")).toEqual([3, 7]);
    expect(parseCle(cleSerie("ef.CA", 9, "2030"))).toEqual({ code: "ef.CA", companyId: 9, periode: "2030" });
  });

  it("construit le tableau à une date, période la plus récente d'abord", () => {
    const rows = lignes(m, "primes_emises.total", 7, "2030-12-31");
    expect(rows.map((r) => r.periode)).toEqual(["2030-T2", "2030-T1"]);
    expect(rows[1]!.corrigee).toBe(true);
    expect(rows[1]!.aDate?.[1]).toBe("1000");
    expect(rows[1]!.actuelle[1]).toBe("1100");
    expect(rows[0]!.corrigee).toBe(false);
    const avant = lignes(m, "primes_emises.total", 7, "2030-05-01");
    expect(avant.find((r) => r.periode === "2030-T2")!.aDate).toBeNull();
  });

  it("liste les corrections et propose la veille de la dernière", () => {
    const c = corrections(m);
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ companyId: 7, periode: "2030-T1" });
    expect(dateParDefaut(m)).toBe("2031-04-19");
    expect(dateParDefaut({ ...m, series: {} })).toBe("2031-04-20");
  });

  it("convertit en millions de dinars selon l'unité", () => {
    expect(enMDT("1500", "kTND")).toBe(1.5);
    expect(enMDT("2500000", "TND")).toBe(2.5);
    expect(enMDT("3", "MDT")).toBe(3);
  });
});
