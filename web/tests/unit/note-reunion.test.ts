import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { BRANCHES } from "@/lib/branches";
import { prepareBenchmark } from "@/lib/benchmark";
import type { Analysis, Company, Market } from "@/lib/types";
import { noteBranche, noteCompagnie } from "@/lib/note-reunion";

const load = <T>(f: string) => JSON.parse(readFileSync(join(__dirname, "../../../data/public", f), "utf-8")) as T;
const companies = load<Company[]>("companies.json");
const s = { market: load<Market>("market.json"), analysis: load<Analysis>("analyse.json"), benchmark: prepareBenchmark(load<Record<string, unknown>>("benchmark.json"), {}), companies };

describe("note de réunion", () => {
  it("chaque compagnie et chaque branche, dans les trois langues : aucun trou, une source, deux pages au plus", () => {
    for (const l of ["fr", "ar", "en"] as const) for (const n of [...companies.map((c) => noteCompagnie(c, s, l)), ...BRANCHES.map((b) => noteBranche(b, s, l)!)]) {
      const x = JSON.stringify(n.blocs).replace("{date}", "");
      expect(x, n.titre).not.toMatch(/undefined|NaN|\{\w\}|\*\*|null/);
      expect(n.fichier).toMatch(/^note-reunion-[a-z0-9-]+$/);
      expect(n.blocs.length, n.titre).toBeLessThan(34);
      for (const b of n.blocs) if (b.genre === "tableau") for (const r of b.lignes) expect(r.length).toBe(b.entetes.length);
    }
  });
  it("reprend la prime et la part publiées par la FTUSA", () => {
    const an = s.market.secteur!.parts!.at(-1)!, p = an.societes.find((x) => x.company_id !== null)!;
    const n = noteCompagnie(companies.find((c) => c.id === p.company_id)!, s, "en");
    const t = n.blocs.find((b) => b.genre === "tableau")!;
    expect(t.genre === "tableau" && t.lignes.at(-1)!.slice(0, 2)).toEqual([String(an.annee), (Number(p.primes_dt) / 1e6).toFixed(1).replace(/\B(?=(\d{3})+\.)/g, ",")]);
  });
});
