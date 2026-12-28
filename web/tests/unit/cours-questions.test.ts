import { describe, expect, it } from "vitest";
import { brut, indexCours } from "@/content/cours/recherche";
import { lireChapitre } from "@/content/cours/edition";
import { IDS } from "@/content/cours/plan";
import { NB_QUESTIONS, THEMES } from "@/content/cours/questions";
import { plier, preparerReponses, repondre, reponsesDe } from "@/lib/cours/recherche";

const toutes = THEMES.flatMap((t) => t.questions);
const textes = new Map(IDS.map((id) => [id, brut(JSON.stringify(lireChapitre(id)))]));
/** Nombres écrits en chiffres, sans les espaces des milliers. */
const nombres = (s: string) => new Set((s.replace(/(?<=\d)[\s\u00a0\u202f](?=\d{3}(?!\d))/g, "").match(/\d+(?:,\d+)?/g) ?? []));

describe("cours : questions-réponses", () => {
  it("au moins 500 questions, toutes différentes, écrites comme des questions", () => {
    expect(NB_QUESTIONS).toBeGreaterThanOrEqual(500);
    const vues = toutes.map((x) => plier(x.q).replace(/[^a-z0-9]+/g, " ").trim());
    expect(vues.filter((x, i) => vues.indexOf(x) !== i)).toEqual([]);
    expect(toutes.filter((x) => !x.q.endsWith(" ?")).map((x) => x.q)).toEqual([]);
    expect(toutes.filter((x) => x.r.length > 190 || !x.r.endsWith(".")).map((x) => `${x.r.length} ${x.r}`)).toEqual([]);
  });
  it("chaque réponse renvoie à une section qui existe, et chaque chapitre a sa question", () => {
    expect(toutes.filter((x) => !IDS.includes(x.c) || !lireChapitre(x.c).sections.some((s) => s.id === x.s)).map((x) => `${x.c}#${x.s}`)).toEqual([]);
    expect(IDS.filter((id) => id !== "examen" && !toutes.some((x) => x.c === id))).toEqual([]);
  });
  it("chaque nombre d'une réponse figure dans le chapitre cité", () => {
    const manquants = toutes.flatMap((x) => { const la = nombres(textes.get(x.c) ?? ""); return [...nombres(x.r)].filter((n) => !la.has(n)).map((n) => `${n} · ${x.c} · ${x.r}`); });
    expect(manquants).toEqual([]);
  });
});

describe("cours : poser une question", () => {
  const xs = preparerReponses(reponsesDe(indexCours()));
  it("toutes les questions sont dans l'index de recherche", () => expect(xs).toHaveLength(NB_QUESTIONS));
  it.each([
    ["ma voiture est volée", "auto/#garanties"], ["comment calculer la prime ttc", "prime/#ttc"], ["je vends ma voiture", "contrat/#vie"], ["qui paie après une inondation", "climat/#paie"], ["c'est quoi un ibnr", "provisions/#ibnr"],
    ["ouvrir une agence", "ouvriragence/#argent"], ["je ne paie pas ma prime", "contrat/#delais"], ["accident sans constat", "auto/#constat"], ["franchise", "prime/#franchise"], ["salarié blessé au travail", "accidentstravail/#systeme"],
  ])("« %s » : %s dans les trois premières réponses", (q, lien) => expect(repondre(xs, q).reponses.slice(0, 3).map((x) => x.lien)).toContain(lien));
  it("une question sans rapport ne donne rien", () => expect(repondre(xs, "recette du couscous au poisson").reponses).toEqual([]));
});
