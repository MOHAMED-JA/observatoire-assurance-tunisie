import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { plusLongueHausse, recordsSecteur } from "@/lib/records";
import type { Analysis, Market } from "@/lib/types";

const load = <T>(f: string) => JSON.parse(readFileSync(join(__dirname, "../../../data/public", f), "utf-8")) as T;
const market = load<Market>("market.json"), analysis = load<Analysis>("analyse.json");

describe("records du secteur", () => {
  it("série de hausses : la plus longue, la plus récente à égalité", () => {
    const s = (...v: number[]) => plusLongueHausse(v.map((x, i) => ({ annee: 2000 + i, v: x })));
    expect(s(1, 2, 3, 2, 3)).toEqual({ n: 2, de: 2000, a: 2002 });
    expect(s(1, 2, 1, 2)).toEqual({ n: 1, de: 2002, a: 2003 });
    expect(s(3, 2)).toBeNull();
  });
  it("records réels : source, année et valeur ; aucun ne dépasse son maximum publié", () => {
    const r = recordsSecteur(market, analysis);
    if (process.env.VOIR) console.info(r.map((x) => [x.id, x.valeur, x.de, x.annee, x.compagnie?.id, x.branche, x.dernier, x.ref.page].join(" ")).join("\n"));
    expect(new Set(r.map((x) => x.id)).size).toBe(r.length);
    for (const x of r) { expect(Number.isFinite(x.valeur), x.id).toBe(true); expect(x.ref.url, x.id).toMatch(/^https:/); }
    const tot = market.secteur!.parts.map((a) => Number(a.total_dt) / 1e6);
    expect(r.find((x) => x.id === "primes")!.valeur).toBeCloseTo(Math.max(...tot), 6);
  });
  it("un nouveau rapport met le record à jour, sans rien changer d'autre (DEMO-TEST)", () => {
    const m = structuredClone(market), a = structuredClone(m.secteur!.parts.at(-1)!);
    a.annee += 1; a.total_dt = String(Number(a.total_dt) * 2); m.secteur!.parts.push(a);
    const r = recordsSecteur(m, analysis);
    expect(r.find((x) => x.id === "primes")).toMatchObject({ annee: a.annee, dernier: true });
    expect(r.find((x) => x.id === "hausse")!.valeur).toBeCloseTo(100, 6);
  });
});
