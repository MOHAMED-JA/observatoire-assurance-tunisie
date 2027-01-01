import { describe, expect, it } from "vitest";
import { OPERATIONS, statut } from "@/lib/operations";

describe("opérations en cours", () => {
  const o = OPERATIONS[0]!;
  const on = (day: string) => o.etapes.map((e) => statut(e, day));
  it("suit le calendrier annoncé par la STAR", () => {
    expect(on("2027-01-01")).toEqual(["fait", "fait", "fait", "enCours", "prevu", "prevu", "prevu"]);
    expect(on("2027-03-15").slice(3)).toEqual(["enCours", "enCours", "enCours", "prevu"]);
    expect(on("2027-04-30").slice(3)).toEqual(["aConfirmer", "aConfirmer", "enCours", "enCours"]);
  });
  it("ne déclare jamais une étape faite parce que sa date est passée", () => {
    expect(on("2030-01-01")).toEqual(["fait", "fait", "fait", "aConfirmer", "aConfirmer", "aConfirmer", "aConfirmer"]);
  });
  it("chaque texte existe en trois langues et la source est officielle", () => {
    for (const x of OPERATIONS) {
      for (const e of x.etapes) for (const l of ["fr", "ar", "en"] as const) expect(e.titre[l] && e.detail[l]).toBeTruthy();
      expect(x.source.url).toMatch(/^https:\/\/www\.cmf\.tn\//);
    }
  });
});
