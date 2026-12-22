import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { codeChanges, foldLaw, LAW_YEARS } from "@/lib/code-changes";
import type { LoisFinances } from "@/lib/lois-finances";
import type { RegBlock, Reglementation } from "@/lib/types";
import { load } from "./load";

const lois = load<LoisFinances>("lois_finances.json").lois;
const PUBLIC = join(__dirname, "..", "..", "public");

describe("changements du code des assurances par les lois de finances", () => {
  it("chaque passage cité se trouve dans l'article indiqué de la loi", () => {
    for (const y of LAW_YEARS) for (const m of y.mesures) {
      const a = lois.find((l) => l.annee === y.annee)?.articles.find((x) => String(x.n) === m.num);
      expect(foldLaw(`${a?.titre} ${a?.texte}`), `${y.annee} art. ${m.num}`).toContain(foldLaw(m.extrait));
    }
  });

  it("chaque passage cité est lisible dans le lecteur du site", () => {
    const docs = load<Reglementation>("reglementation.json").documents;
    for (const y of LAW_YEARS) for (const m of y.mesures) {
      const loi = lois.find((l) => l.annee === y.annee)!;
      const file = docs.find((d) => d.slug === loi.slug)?.versions[loi.langue as "fr" | "ar"]?.fichier;
      expect(file && existsSync(join(PUBLIC, file)), String(y.annee)).toBeTruthy();
      const blocs = (JSON.parse(readFileSync(join(PUBLIC, file!), "utf-8")) as { blocs: RegBlock[] }).blocs;
      expect(blocs.some((b) => foldLaw(b.x).includes(foldLaw(m.extrait))), `${y.annee} art. ${m.num}`).toBe(true);
    }
  });

  it("aucune loi n'est oubliée, et les lois dites sans mesure n'en contiennent pas", () => {
    expect(LAW_YEARS.map((y) => y.annee)).toEqual([2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027]);
    for (const y of LAW_YEARS) {
      const loi = lois.find((l) => l.annee === y.annee)!;
      const insured = loi.articles.filter((a) => a.assurance.length).map((a) => a.n);
      expect(insured.length, String(y.annee)).toBe(loi.nb_assurance);
      if (!y.mesures.length && !y.autres) expect(loi.nb_assurance, String(y.annee)).toBe(0);
      // hors mesures décrites (2020 : une ligne pour les articles 11 à 20 et 22), rien n'est passé sous silence
      if (!y.autres && y.annee !== 2020) expect(insured, String(y.annee)).toEqual(y.mesures.map((m) => Number(m.num)));
    }
    expect(lois.find((l) => l.annee === 2020)!.articles.filter((a) => a.assurance.length).map((a) => a.n))
      .toEqual([11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]);
  });

  it("deux lois seulement modifient le code ; textes remplis dans les deux langues", () => {
    expect(codeChanges().map((c) => [c.annee, c.num])).toEqual([[2020, "21"], [2025, "18"]]);
    for (const m of LAW_YEARS.flatMap((y) => y.mesures)) expect(m.texte.fr.length && m.texte.ar).toMatch(/[ء-ي]/);
  });
});
