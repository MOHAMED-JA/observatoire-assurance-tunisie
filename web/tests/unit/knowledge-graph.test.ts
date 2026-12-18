import { describe, expect, it } from "vitest";
import { buildGraph, layout, neighbours, type KgEdge, type KgNode } from "@/lib/knowledge-graph";
import type { Changes, Company, NewsItem, Reglementation } from "@/lib/types";

// DEMO-TEST : petites données inventées pour les tests, jamais affichées sur le site
const co = (id: number, type: Company["type"], cotee: boolean): Company => ({ id, nom: `DEMO-TEST ${id}`, cle: `D${id}`, type, alias: [], cotee, cotee_source_id: null, cotee_verifiee_le: null, cotee_url: null, code_bvmt: null, sources: [] });
const companies = [co(1, "non_vie", true), co(2, "vie", false), co(3, "mixte", false)];
const changes: Changes = { revisions: [], evenements: [
  { type: "etats", company_id: 1, url: "u1", date: null, date_collecte: null, source_id: "cmf" },
  { type: "etats", company_id: 1, url: "u2", date: null, date_collecte: null, source_id: "cmf" },
  { type: "indicateurs", company_id: 2, url: "u3", date: null, date_collecte: null, source_id: "cmf" },
  { type: "actualite", company_id: 3, url: "u4", date: null, date_collecte: null, source_id: "x" },
] };
const news: NewsItem[] = [
  { titre: "r", source_id: "cmf_rapports", url: "n1", date: null, categorie: "rapport", langue: "fr", date_collecte: "", company_id: 3 },
  { titre: "r", source_id: "cmf_rapports", url: "n1", date: null, categorie: "rapport", langue: "fr", date_collecte: "", company_id: 3 },
];
const v = (mods: { type: string; annee: number; numero: number }[]) => ({ source_id: "cga", url: "", page: "", lisible: true, motif: null, pages: 1, nb_articles: 1, nb_caracteres: 1,
  version: { annee: null, date: null, base: null }, modificatifs: mods, date_collecte: "" });
const reg = { date_export: "", nb_doublons: 0, codes_manquants: [], themes: { assurance: { fr: "Assurance", ar: "تأمين" } }, documents: [
  { slug: "code", cle: "code:1992:24", type: "code", numero: 24, annee: 1992, date: null, code: null, theme: "assurance", titres: { fr: "Code DEMO-TEST" }, versions: { fr: v([{ type: "loi", annee: 2008, numero: 8 }]) }, doublons: [] },
  { slug: "loi-2008", cle: "loi:2008:8:art1", type: "loi", numero: 8, annee: 2008, date: null, code: null, theme: "assurance", titres: { fr: "Loi DEMO-TEST" }, versions: { fr: v([{ type: "loi", annee: 1999, numero: 1 }]) }, doublons: [] },
  { slug: "isole", cle: "arrete:2001:3", type: "arrete", numero: 3, annee: 2001, date: null, code: null, theme: "assurance", titres: { fr: "Arrêté isolé" }, versions: {}, doublons: [] },
] } as unknown as Reglementation;
const g = buildGraph({ companies, groups: [{ id: "g-x", nom: "Groupe DEMO-TEST", membres: [1, 2, 99] }], changes, news, reg, shares: { 1: 20, 2: 5 } });
const has = (a: string, b: string, rel: KgEdge["rel"]) => g.edges.some((e) => e.a === a && e.b === b && e.rel === rel);

describe("graphe de connaissances", () => {
  it("relie compagnies, groupes, catégories, cotation et contrôle", () => {
    expect(has("g:g-x", "c1", "membre") && has("g:g-x", "c2", "membre")).toBe(true);
    expect(g.edges.some((e) => e.b === "c99")).toBe(false);           // membre inconnu : pas de lien inventé
    expect(has("t:non_vie", "c1", "categorie") && has("bourse", "c1", "cotee") && !has("bourse", "c2", "cotee")).toBe(true);
    expect(companies.every((c) => has("cga", `c${c.id}`, "controle"))).toBe(true);
    expect(g.nodes.find((n) => n.id === "c1")!.weight).toBeGreaterThan(g.nodes.find((n) => n.id === "c3")!.weight);
  });
  it("compte les documents publiés par société, sans doublon d'adresse", () => {
    expect(g.edges.find((e) => e.a === "c1" && e.b === "d:etats")!.n).toBe(2);
    expect(g.edges.find((e) => e.a === "c3" && e.b === "d:rapports")!.n).toBe(1);
    expect(g.nodes.some((n) => n.id === "d:actualite")).toBe(false);
  });
  it("ne relie que les textes cités présents dans la rubrique (clé ou préfixe d'article)", () => {
    expect(has("r:code", "r:loi-2008", "cite")).toBe(true);           // « loi:2008:8 » trouve « loi:2008:8:art1 »
    expect(g.nodes.some((n) => n.id === "r:isole")).toBe(false);      // ni code ni cité : absent
    expect(g.edges.filter((e) => e.rel === "cite")).toHaveLength(1);  // la loi de 1999 n'est pas dans la rubrique
    expect(has("th:assurance", "r:code", "theme") && has("cga", "th:assurance", "theme")).toBe(true);
    expect(neighbours("r:loi-2008", g.edges).find((x) => x.rel === "cite")).toMatchObject({ id: "r:code", out: false });
  });
  it("donne une disposition déterministe dans [-1, 1]", () => {
    const copy = (ns: KgNode[]) => ns.map((n) => ({ ...n }));
    const a = copy(g.nodes), b = copy(g.nodes);
    layout(a, g.edges); layout(b, g.edges);
    expect(a.map((n) => [n.x, n.y])).toEqual(b.map((n) => [n.x, n.y]));
    expect(a.every((n) => Math.abs(n.x) <= 1 && Math.abs(n.y) <= 1)).toBe(true);
    expect(new Set(a.map((n) => `${n.x},${n.y}`)).size).toBe(a.length);
  });
});
