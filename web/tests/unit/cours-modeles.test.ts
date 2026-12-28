import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lireChapitre } from "@/content/cours/edition";
import { FICHES, LETTRES, THEMES_FICHES, THEMES_LETTRES } from "@/content/cours/modeles";
import { ARTICLE_11 } from "@/content/cours/modeles/lettres";
import { brut, indexCours } from "@/content/cours/recherche";
import { champs, enTexte, remplir } from "@/lib/cours/modeles";
import { modelesDe, preparerReponses, repondre } from "@/lib/cours/recherche";

const tous = [...LETTRES, ...FICHES];
const nombres = (s: string) => new Set((s.replace(/(?<=\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, "").match(/\d+(?:,\d+)?/g) ?? []));
const chapitre = new Map([...new Set(tous.flatMap((x) => x.ou.map((o) => o.c)))].map((c) => [c, nombres(brut(JSON.stringify(lireChapitre(c))))]));

describe("cours : lettres et fiches", () => {
  it("identifiants uniques, chaque modèle rangé dans un groupe et relié à une section qui existe", () => {
    expect(new Set(tous.map((x) => x.id)).size).toBe(tous.length);
    expect([...THEMES_LETTRES, ...THEMES_FICHES].reduce((n, g) => n + g.modeles.length, 0)).toBe(tous.length);
    expect(tous.flatMap((x) => x.ou.filter((o) => !lireChapitre(o.c).sections.some((s) => s.id === o.s)).map((o) => `${x.id} ${o.c}#${o.s}`))).toEqual([]);
  });
  it("chaque nombre écrit figure dans un chapitre cité", () => {
    const faux = tous.flatMap((x) => {
      const texte = "points" in x ? [x.quand, ...x.points] : [x.quand, x.envoi, x.objet, ...x.corps.filter((c) => !ARTICLE_11.includes(c)), ...x.pieces];
      return [...nombres(texte.join("\n").replace(/\{[^}]+\}/g, ""))].filter((n) => !x.ou.some((o) => chapitre.get(o.c)!.has(n))).map((n) => `${x.id} : ${n}`);
    });
    expect(faux).toEqual([]);
  });
  it("chaque champ a un exemple, et aucun repère ne reste dans le texte", () => {
    for (const l of LETTRES) {
      expect(champs(l).filter((c) => !c.exemple).map((c) => `${l.id} ${c.nom}`)).toEqual([]);
      const plein = enTexte(l, Object.fromEntries(champs(l).map((c) => [c.nom, "X"])));
      expect(plein).not.toMatch(/[{}|]|\[\[|undefined/);
      expect(plein).toContain("[Nom de la personne qui signe]");
    }
    expect(FICHES.filter((f) => f.points.length < 6 || f.points.length > 10 || f.points.some((p) => !p.endsWith("."))).map((f) => f.id)).toEqual([]);
  });
  it("un champ vide reste visible, un champ rempli est repris partout", () => {
    expect(remplir("n° {Numéro|A} et {Numéro}", {})).toBe("n° [Numéro] et [Numéro]");
    expect(remplir("n° {Numéro|A} et {Numéro}", { Numéro: " B " })).toBe("n° B et B");
  });
  it("l'article 11 de la mise en demeure est celui du code des assurances", () => {
    const { blocs } = JSON.parse(readFileSync("public/textes/code-assurances.fr.json", "utf8")) as { blocs: { num?: string; x: string }[] };
    expect(blocs.filter((b) => b.num === "11").map((b) => b.x)).toContain(ARTICLE_11);
    expect(LETTRES.find((l) => l.id === "mise-en-demeure")!.corps.join("\n")).toContain(ARTICLE_11);
  });
  it("chaque article du code cité en référence existe", () => {
    const { blocs } = JSON.parse(readFileSync("public/textes/code-assurances.fr.json", "utf8")) as { blocs: { num?: string }[] };
    const connus = new Set(blocs.map((b) => b.num));
    const cites = LETTRES.filter((l) => l.loi.startsWith("Code des assurances")).flatMap((l) => l.loi.match(/\d+/g) ?? []);
    expect(cites.filter((n) => !connus.has(n))).toEqual([]);
  });
  it.each([["résilier mon contrat", "resilier"], ["on m'a volé ma voiture", "declarer-vol"], ["vendre ma voiture", "vente-voiture"], ["changer le bénéficiaire", "beneficiaire"], ["réserves au transporteur", "reserves"]])("recherche « %s » : %s", (q, id) => {
    const xs = preparerReponses(modelesDe(indexCours()));
    expect(xs).toHaveLength(tous.length);
    expect(repondre(xs, q).reponses.slice(0, 3).map((x) => x.lien)).toContain(`modeles/#${id}`);
  });
});
