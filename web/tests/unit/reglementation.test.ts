import { describe, expect, it } from "vitest";
import {
  REG_NO_FILTER, blockAnchor, blockAnchors, blockMatches, docTitle, docVersionYear, docYear, filterDocs, filtersFromQuery,
  filtersToQuery, findRanges, fold, foldWithMap, queryTerms, refLine, splitRanges,
} from "@/lib/reglementation";
import type { RegDocument, RegVersion } from "@/lib/types";

// DEMO-TEST : documents fictifs, pour les tests uniquement.
function version(over: Partial<RegVersion> = {}): RegVersion {
  return {
    source_id: "cga_reglementation", url: "https://example.test/a.pdf", page: "https://example.test/", lisible: true, motif: null,
    pages: 3, nb_articles: 2, nb_caracteres: 100, version: { annee: 2020, date: null, base: "texte" }, modificatifs: [],
    date_collecte: "2026-12-07T00:00:00Z", fichier: "textes/x.fr.json", ...over,
  };
}
function doc(over: Partial<RegDocument> = {}): RegDocument {
  return {
    slug: "loi-2015-26", cle: "loi:2015:26", type: "loi", numero: 26, annee: 2015, date: null, code: null, theme: "cga",
    titres: { fr: "Loi relative à la réassurance" }, versions: { fr: version() }, doublons: [], ...over,
  };
}

describe("repliement", () => {
  it("ignore accents, casse, voyelles arabes et variantes d'alif", () => {
    expect(fold("Réassurance ŒUVRE")).toBe("reassurance oeuvre");
    expect(fold("الأَوَّلُ")).toBe("الاول");
    expect(fold("مؤسسة")).toBe("موسسه");
  });
  it("garde la correspondance vers le texte d'origine", () => {
    const f = foldWithMap("Été œuf");
    const [r] = findRanges(f, ["oeuf"]);
    expect("Été œuf".slice(r![0], r![1])).toBe("œuf");
  });
});

describe("requête", () => {
  it("découpe les mots et garde les expressions entre guillemets", () => {
    expect(queryTerms('assurance "contrat de réassurance" a 5')).toEqual(["assurance", "contrat de reassurance", "5"]);
    expect(queryTerms("« prime nette »")).toEqual(["prime nette"]);
  });
  it("exige tous les termes dans un bloc et surligne chacun", () => {
    const f = foldWithMap("La prime est payée par l'assuré.");
    expect(blockMatches(f, ["prime", "assure"])).toBe(true);
    expect(blockMatches(f, ["prime", "sinistre"])).toBe(false);
    expect(blockMatches(f, [])).toBe(false);
    const parts = splitRanges("La prime est payée par l'assuré.", findRanges(f, ["prime", "assure"]));
    expect(parts.filter((p) => p.hit).map((p) => p.s)).toEqual(["prime", "assuré"]);
    expect(parts.map((p) => p.s).join("")).toBe("La prime est payée par l'assuré.");
  });
});

describe("documents", () => {
  it("titre, année et version", () => {
    const d = doc({ titres: { ar: "قانون" }, versions: { fr: version(), ar: version({ version: { annee: 2024, date: null, base: "modificatifs" } }) } });
    expect(docTitle(d, "fr")).toBe("قانون");
    expect(docYear(d)).toBe(2015);
    expect(docVersionYear(d)).toBe(2024);
    expect(docVersionYear(doc({ versions: {} }))).toBeNull();
  });
  it("filtre par thème, type, langue, source, texte et mots", () => {
    const docs = [
      doc(),
      doc({ slug: "b", type: "circulaire", theme: "circulaires", titres: { ar: "منشور" }, versions: { ar: version({ source_id: "ftusa_reglementation", lisible: false, fichier: null }) } }),
    ];
    expect(filterDocs(docs, REG_NO_FILTER)).toHaveLength(2);
    expect(filterDocs(docs, { ...REG_NO_FILTER, type: "circulaire" }).map((d) => d.slug)).toEqual(["b"]);
    expect(filterDocs(docs, { ...REG_NO_FILTER, theme: "cga" }).map((d) => d.slug)).toEqual(["loi-2015-26"]);
    expect(filterDocs(docs, { ...REG_NO_FILTER, lang: "ar" }).map((d) => d.slug)).toEqual(["b"]);
    expect(filterDocs(docs, { ...REG_NO_FILTER, source: "ftusa_reglementation" }).map((d) => d.slug)).toEqual(["b"]);
    expect(filterDocs(docs, { ...REG_NO_FILTER, text: true }).map((d) => d.slug)).toEqual(["loi-2015-26"]);
    expect(filterDocs(docs, { ...REG_NO_FILTER, q: "reassurance 2015" }).map((d) => d.slug)).toEqual(["loi-2015-26"]);
  });
  it("aller-retour des filtres dans l'adresse", () => {
    const f = { q: "prime", theme: "cga", type: "loi", lang: "ar" as const, source: "jibaya_codes", text: true };
    expect(filtersFromQuery(filtersToQuery(f))).toEqual(f);
    expect(filtersToQuery(REG_NO_FILTER)).toBe("");
    expect(filtersFromQuery("?langue=xx").lang).toBe("all");
  });
  it("ancres des blocs", () => {
    expect(blockAnchor({ t: "a", x: "", num: "12 bis" }, 3)).toBe("art-12-bis");
    expect(blockAnchor({ t: "h", x: "" }, 3)).toBe("titre-3");
    expect(blockAnchor({ t: "p", x: "" }, 3)).toBe("bloc-3");
  });
  it("ancres uniques quand un numéro d'article se répète", () => {
    // DEMO-TEST
    expect(blockAnchors([{ t: "a", x: "", num: "4" }, { t: "a", x: "(مكرر)", num: "4" }, { t: "p", x: "" }]))
      .toEqual(["art-4", "art-4-1", "bloc-2"]);
  });
});

describe("référence courte", () => {
  it("suit l'usage tunisien selon le type", () => {
    expect(refLine(doc(), "fr")).toBe("Loi n° 2015-26");
    expect(refLine(doc({ type: "reglement", numero: 1, annee: 2025, date: "2025-03-14" }), "fr")).toBe("Règlement du CGA n° 01/2025 du 14/03/2025");
    expect(refLine(doc({ type: "code", numero: null }), "fr")).toBe("Code");
    expect(refLine(doc({ type: "arrete", numero: null, annee: 2015, date: null }), "fr")).toBe("Arrêté 2015");
    expect(refLine(doc({ type: "norme", numero: 26, annee: null }), "fr")).toBe("Norme comptable n° 26");
    expect(refLine(doc({ type: "inconnu" }), "ar")).toBe("وثيقة عدد 26/2015");
  });
});
