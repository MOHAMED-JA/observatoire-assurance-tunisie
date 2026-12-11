import { describe, expect, it } from "vitest";
import { parquetReadObjects } from "hyparquet";
import { toParquet } from "@/lib/parquet-export";

describe("export Parquet", () => {
  it("écrit un fichier relisible, valeurs manquantes comprises (DEMO-TEST)", async () => {
    const buf = toParquet(["societe", "annee", "valeur"], [["DEMO-TEST A", 2024, 1.5], ["DEMO-TEST B", 2025, null]]);
    expect(new TextDecoder().decode(new Uint8Array(buf, 0, 4))).toBe("PAR1");
    const rows = await parquetReadObjects({ file: buf });
    expect(rows).toEqual([
      { societe: "DEMO-TEST A", annee: 2024, valeur: 1.5 },
      { societe: "DEMO-TEST B", annee: 2025, valeur: null },
    ]);
  });
});
