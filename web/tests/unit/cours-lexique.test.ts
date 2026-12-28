import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { termesDuLivre, textesDuLivre } from "@/content/cours/lexique";
import { indexCours } from "@/content/cours/recherche";
import { adresseArticle, citations, TEXTES, texteCite } from "@/content/cours/textes";
import tomes from "@/content/cours/tomes.json";
import { NB_CHAPITRES, PLAN } from "@/content/cours/plan";
import { chercherTermes, chercherTextes, demande } from "@/lib/cours/lexique";
import { chercher, preparer } from "@/lib/cours/recherche";

const termes = termesDuLivre(), textes = textesDuLivre(), cs = citations();
const cite = (lieu: string, texte: string, article: string) => cs.some((c) => `${c.c}#${c.s}` === lieu && c.texte === texte && c.article === article);
/** « Article 57 (Abrogé et remplacé… » : le numéro est dans le texte, pas toujours dans le repère. Les textes sans découpage ne sont pas contrôlés. */
const lire = (page: string) => ["fr", "ar"].map((l) => `public/textes/${page}.${l}.json`).filter(existsSync).flatMap((f) => (JSON.parse(readFileSync(f, "utf8")) as { blocs: { num?: string; x: string }[] }).blocs);

describe("cours : index des textes de loi", () => {
  it("chaque article cité existe dans le texte que le site publie", () => {
    const faux = textes.flatMap((t) => {
      const seul = t.page ? lire(texteCite(t.id).page!) : [];
      if (!seul.some((x) => x.num)) return [];
      // les arrêtés d'application sont aussi dans le recueil du code, mieux découpés
      const b = t.id.startsWith("a2") ? [...seul, ...lire("code-assurances")] : seul;
      const nums = new Set(b.map((x) => x.num?.replace(/^0+/, ""))), plein = b.map((x) => x.x).join("\n");
      return t.articles.filter((a) => !nums.has(a.n) && !new RegExp(`(?:Article|article|Art\\.|الفصل) ?0?${a.n}(?!\\d)`).test(plein)).map((a) => `${t.nom}, article ${a.n}`);
    });
    expect(faux).toEqual([]);
  });
  it("rattache un article cité seul au bon texte", () => {
    expect(cite("prime#temps", "ca", "11")).toBe(true);
    expect(cite("conformite#audit", "traite-agent", "11")).toBe(true);
    expect(cite("conformite#audit", "ca", "11")).toBe(false);
    for (const [l, t, a] of [["responsabilites#sante", "2024-32", "43"], ["accidentstravail#arret", "94-28", "35"], ["navires#exclus", "ccm", "330"], ["caution#solidaire", "coc", "1496"], ["appeloffres#dossier", "d2014-1039", "60"], ["prime#quittance", "c2017", "4"], ["fiscalite#trois", "lf2026", "87"], ["proces#tribunal", "cpcc", "201"], ["vie#fiscalite", "irpp", "38"], ["distribution#recouvrement", "ca", "41"]] as const) expect(cite(l, t, a), `${l} ${t} ${a}`).toBe(true);
    // une suite « 95 à 98 » donne chaque article
    expect(["95", "96", "97", "98"].every((n) => cite("incendie#construction", "ca", n))).toBe(true);
    expect(cs.some((c) => c.c === "accueil" && c.article === "9")).toBe(false);
  });
  it("chaque texte du catalogue sert, et les adresses mènent à un repère", () => {
    expect(TEXTES.filter((t) => !textes.some((x) => x.id === t.id)).map((t) => t.id)).toEqual([]);
    // le traité type est une image : sa page existe, sans texte lu
    expect(TEXTES.filter((t) => t.page && !lire(t.page).length).map((t) => t.id)).toEqual(["traite-agent"]);
    expect(adresseArticle("ca", "11")).toBe("reglementation/code-assurances/#art-11");
    // l'article 5 du code, et non celui de la loi de 1992 placée en tête du recueil
    expect(adresseArticle("ca", "5")).not.toBe("reglementation/code-assurances/#art-5");
    expect(adresseArticle("csc", "117")).toBeNull();
  });
  it("cherche « article 11 », avec ou sans le nom du texte, en arabe aussi", () => {
    expect(demande("Art. 113 bis du code")).toEqual({ article: "113 bis", reste: "du code" });
    for (const q of ["article 11", "ARTICLE 11", "art. 11", "الفصل 11"]) {
      const r = chercherTextes(textes, q);
      expect(r[0]!.id, q).toBe("ca");
      expect(r.length, q).toBeGreaterThan(3);
      expect(r[0]!.articles[0]!.ou.map((o) => o.lien), q).toEqual(expect.arrayContaining(["prime/#temps", "distribution/#recouvrement", "contrat/#vie"]));
    }
    expect(chercherTextes(textes, "article 11 code des assurances").map((t) => t.id)).toEqual(["ca"]);
    expect(chercherTextes(textes, "article 9999")).toEqual([]);
    expect(chercherTextes(textes, "maritime").map((t) => t.id)).toEqual(["ccm"]);
  });
});

describe("cours : lexique", () => {
  it("chaque terme a trois noms, au moins une section, et une définition pour la moitié d'entre eux", () => {
    expect(termes.length).toBeGreaterThan(300);
    expect(termes.filter((t) => !t.fr || !t.en || !t.ar || !t.ou.length || /\*\*|\[\[/.test(t.def ?? "")).map((t) => t.id)).toEqual([]);
    expect(termes.filter((t) => t.def).length).toBeGreaterThan(termes.length / 2 - 1);
  });
  it("trouve un terme en trois langues, le nom exact d'abord", () => {
    for (const q of ["prime pure", "pure premium", "القسط الصافي"]) expect(chercherTermes(termes, q)[0]!.id, q).toBe("prime-pure");
    expect(chercherTermes(termes, "zzzzqq")).toEqual([]);
  });
});

describe("cours : recherche affinée et parties du PDF", () => {
  const index = preparer(indexCours());
  it("les mots exacts, dans cet ordre", () => {
    const large = chercher(index, "prime pure").trouvailles.length, exact = chercher(index, "prime pure", true).trouvailles;
    expect(exact.length).toBeGreaterThan(0);
    expect(exact.length).toBeLessThan(large);
    expect(chercher(index, "« prime pure »").trouvailles.length).toBe(exact.length);
    expect(chercher(index, "pure prime", true).trouvailles).toEqual([]);
  });
  it("les parties du PDF se suivent sans trou ni page en double", () => {
    expect(tomes.length).toBe(PLAN.length + 1);
    expect(tomes.slice(1).filter((t, i) => t.de !== tomes[i]!.a + 1)).toEqual([]);
    expect(PLAN.reduce((n, p) => n + p.chapitres.length, 0)).toBe(NB_CHAPITRES);
  });
});
