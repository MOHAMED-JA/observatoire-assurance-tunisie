import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CODE_SLUG, delayRows, LF2025, provisionBlock, PROVISIONS, THEMES } from "@/lib/code-provisions";
import type { RegBlock, Reglementation } from "@/lib/types";
import { load } from "./load";

const PUBLIC = join(__dirname, "..", "..", "public");
const blocks = (slug: string, l: "fr" | "ar"): RegBlock[] => {
  const file = load<Reglementation>("reglementation.json").documents.find((d) => d.slug === slug)?.versions[l]?.fichier;
  const path = file && join(PUBLIC, file);
  return path && existsSync(path) ? (JSON.parse(readFileSync(path, "utf-8")) as { blocs: RegBlock[] }).blocs : [];
};

describe("dispositions à retenir du code des assurances", () => {
  for (const l of ["fr", "ar"] as const) {
    it(`chaque extrait est recopié du texte officiel, au bon article (${l})`, () => {
      const code = blocks(CODE_SLUG, l);
      expect(code.length).toBeGreaterThan(300);
      const found = PROVISIONS.map((p) => ({ num: p.num, bloc: provisionBlock(code, p.num, p.extrait[l]) }));
      expect(found.filter((x) => x.bloc === null).map((x) => x.num)).toEqual([]);
      // corps du code, dans l'ordre : jamais un article des textes d'application placés à la suite
      const order = [...found].sort((a, b) => Number(a.num) - Number(b.num)).map((x) => x.bloc!);
      expect(order).toEqual([...order].sort((a, b) => a - b));
      expect(Math.max(...order)).toBeLessThan(330);
    });
  }

  it("la loi de finances 2025 abroge bien les articles du fonds de garantie", () => {
    expect(provisionBlock(blocks(LF2025.slug, "ar"), LF2025.num, LF2025.extrait)).not.toBeNull();
  });

  it("un article par fiche, un thème connu, les deux langues remplies", () => {
    expect(new Set(PROVISIONS.map((p) => p.num)).size).toBe(PROVISIONS.length);
    for (const t of THEMES) expect(PROVISIONS.some((p) => p.theme === t), t).toBe(true);
    for (const p of PROVISIONS) for (const x of [p.titre, p.texte, ...(p.delais ?? []).flatMap((d) => [d.quoi, d.delai])]) {
      expect(x.fr.length && x.ar.length, p.num).toBeTruthy();
      expect(x.ar, p.num).toMatch(/[ء-ي]/);
    }
    expect(delayRows().length).toBe(PROVISIONS.reduce((n, p) => n + (p.delais?.length ?? 0), 0));
  });
});
