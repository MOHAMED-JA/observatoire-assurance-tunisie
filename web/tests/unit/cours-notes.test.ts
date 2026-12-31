import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { notesWord, placeDe, ranger, type Note } from "@/lib/cours/notes";
import { crc32, fichiersWord, zip } from "@/lib/docx";

const note = (x: Partial<Note>): Note => ({ id: "a", c: "prime", s: "ttc", t: "5.8 La prime TTC", d: 0, q: "", v: "", n: "", j: "2026-12-31", ...x });

describe("notes : retrouver un passage", () => {
  const texte = "La franchise reste à la charge de l'assuré. La franchise est écrite au contrat.";
  it("à la place notée", () => expect(placeDe(texte, { d: 44, q: "La franchise" })).toBe(44));
  it("la copie la plus proche si le texte a bougé", () => expect(placeDe(`Ajout. ${texte}`, { d: 44, q: "La franchise" })).toBe(51));
  it("nulle part si le passage a disparu, ou s'il n'y en a pas", () => { expect(placeDe(texte, { d: 3, q: "vétusté" })).toBe(-1); expect(placeDe(texte, { d: 0, q: "" })).toBe(-1); });
  it("rangées dans l'ordre du livre, puis des sections, puis de la page", () => {
    const xs = [note({ id: "1", c: "auto", t: "11.1" }), note({ id: "2", t: "5.10", d: 9 }), note({ id: "3", t: "5.2", d: 50 }), note({ id: "4", t: "5.2", d: 4 })];
    expect(ranger(xs, ["prime", "auto"]).map((x) => x.id)).toEqual(["4", "3", "2", "1"]);
  });
});

describe("document Word", () => {
  const blocs = notesWord([note({ q: "x", v: "Prime < 100 & « nette »", n: "À voir\nligne 2" })], [{ id: "prime", n: 5, titre: "Le calcul de la prime" }, { id: "auto", n: 11, titre: "L'auto" }], { titre: "Mes notes", source: "Source", note: "Ma note :", adresse: (c, s) => `https://exemple.tn/${c}/#${s}` });
  it("un titre par chapitre annoté seulement", () => expect(blocs.filter((b) => b.genre === "h1")).toEqual([{ genre: "h1", x: "5. Le calcul de la prime" }]));
  it("CRC-32 de référence", () => expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926));
  it.each([false, true])("archive valide et XML bien formé (arabe : %s)", (rtl) => {
    const f = join(mkdtempSync(join(tmpdir(), "oat-")), "n.docx");
    writeFileSync(f, zip(fichiersWord("Mes notes", [...blocs, { genre: "puce", x: "un\u0007deux" }, { genre: "tableau", entetes: ["Année", "Primes"], lignes: [["2025", "1 234"]] }], rtl)));
    const sortie = execFileSync("python3", ["-I", "-c", "import sys,zipfile,xml.dom.minidom as m\nz=zipfile.ZipFile(sys.argv[1]);assert z.testzip() is None\nfor n in z.namelist(): m.parseString(z.read(n))\nprint(len(z.namelist()))", f], { encoding: "utf8" });
    expect(sortie.trim()).toBe("7");
  });
});
