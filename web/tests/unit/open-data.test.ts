import { describe, expect, it } from "vitest";
import { OPEN_FILES, openApi } from "@/lib/open-data";
import { load } from "./load";

describe("données ouvertes", () => {
  it("chaque fichier du catalogue existe et contient ses clés principales", () => {
    for (const f of OPEN_FILES) {
      const data = load<unknown>(f.fichier);
      const first = Array.isArray(data) ? data[0] : data;
      if (first === undefined) continue;          // fichier vide : rien à vérifier
      for (const k of f.cles.filter((c) => !c.startsWith("<"))) {
        expect(first as object, `${f.fichier} : ${k}`).toHaveProperty(k);
      }
    }
  });

  it("la description OpenAPI liste chaque fichier", () => {
    const api = openApi("https://exemple.test", "1") as { openapi: string; paths: Record<string, unknown> };
    expect(api.openapi).toBe("3.1.0");
    expect(Object.keys(api.paths)).toHaveLength(OPEN_FILES.length);
    expect(api.paths).toHaveProperty("/donnees/market.json");
  });
});
