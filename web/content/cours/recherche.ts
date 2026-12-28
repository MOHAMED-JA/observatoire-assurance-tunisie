/** Index de recherche du cours : une entrée par section, avec les termes traduits et la page du PDF. */
import { TERMES } from "@/lib/cours/termes";
import type { SectionIndexee } from "@/lib/cours/recherche";
import type { Bloc } from "@/lib/cours/types";
import { typo } from "@/lib/cours/typo";
import { lireChapitre } from "./edition";
import { IDS } from "./plan";
import { FICHES, LETTRES } from "./modeles";
import { THEMES } from "./questions";
import pages from "./pages-pdf.json";

const terme = (id: string) => (TERMES as Record<string, { fr: string; ar: string; en: string }>)[id];
/** Texte affiché, sans les marques de mise en forme. */
export const brut = (s: string): string =>
  typo(s.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, id: string, x?: string) => x ?? terme(id)?.fr ?? id).replace(/\[([^\]]+)\]\([^)\s]+\)/g, "$1").replace(/\*\*(.+?)\*\*/g, "$1").replace(/(?<![\p{L}\d])_([^_]+)_(?![\p{L}\d])/gu, "$1"));

/** Morceaux d'un bloc : [titre éventuel, textes]. Les figures ne donnent que leur titre et leurs étapes. */
function morceaux(b: Bloc): string[] {
  switch (b.t) {
    case "p": case "h3": return [b.x];
    case "liste": return b.items;
    case "citation": return [`${b.x} ${b.auteur}`];
    case "definition": return [`${terme(b.terme)?.fr ?? b.terme} : ${b.x}`];
    case "formule": return [`${b.membre} = ${b.facteurs.join(` ${b.signe} `)}`];
    case "calcul": return [b.titre, b.intro ?? "", b.lignes.map((l) => `${l.nom} : ${l.calcul ? `${l.calcul} = ` : ""}${l.resultat}`).join(" ; "), b.fin ?? ""];
    case "loi": return [b.titre, b.x ?? "", ...(b.items ?? []), b.ref];
    case "erreur": return [b.titre, b.x, `${b.faux.calcul}. ${b.faux.suite}`, `${b.juste.calcul}. ${b.juste.suite}`];
    case "tableau": return [b.titre, ...b.rows.map((r) => r.filter(Boolean).join(" : ")), b.note ?? ""];
    case "figure": return [b.titre, ...((b.data as { etapes?: { t: string; x: string }[] } | undefined)?.etapes ?? []).map((e) => `${e.t} : ${e.x}`), b.note ?? ""];
    case "atelier": return [`${b.titre} : ${b.x}`];
    case "quiz": return b.questions.map((q) => `${q.q} ${q.choix[q.bonne]}. ${q.pourquoi}`);
    case "bilan": return [];
  }
}
const FORTS = new Set<Bloc["t"]>(["h3", "definition", "formule"]);

export function indexCours(): SectionIndexee[] {
  const questions = new Map<string, [string, string][]>();
  for (const x of THEMES.flatMap((t) => t.questions)) { const k = `${x.c}#${x.s}`; questions.set(k, [...(questions.get(k) ?? []), [typo(x.q), typo(x.r)]]); }
  // un modèle est rangé dans sa première section
  const modeles = new Map<string, [string, string, string][]>();
  for (const x of [...LETTRES, ...FICHES]) { const k = `${x.ou[0]!.c}#${x.ou[0]!.s}`; modeles.set(k, [...(modeles.get(k) ?? []), [x.id, typo(x.titre), typo(x.quand)]]); }
  return IDS.flatMap((id) => {
    const ch = lireChapitre(id), base = { c: id, n: ch.numero, ch: typo(ch.titre) };
    const entree = (s: string, sn: string, titre: string, blocs: Bloc[]): SectionIndexee => {
      const ids = [...new Set([...JSON.stringify(blocs).matchAll(/\[\[([^\]|]+)|"terme":"([^"]+)"/g)].map((m) => (m[1] ?? m[2])!))];
      const page = (pages as Record<string, number>)[`${id}#${s}`];
      return {
        ...base, s, sn, t: brut(titre), x: blocs.flatMap(morceaux).filter(Boolean).map(brut),
        f: [...new Set(blocs.flatMap((b) => ("titre" in b ? [b.titre] : FORTS.has(b.t) ? morceaux(b) : [])))].map(brut),
        m: ids.map(terme).filter((t) => !!t).map((t) => `${typo(t.fr)} · ${t.en} · ${t.ar}`), ...(page && { p: page }), ...(questions.has(`${id}#${s}`) && { q: questions.get(`${id}#${s}`)! }),
        ...(modeles.has(`${id}#${s}`) && { l: modeles.get(`${id}#${s}`)! }),
      };
    };
    const p = (x: string): Bloc => ({ t: "p", x });
    return [
      ...ch.sections.map((s) => entree(s.id, s.n, s.titre, s.blocs)),
      entree("essentiel", "", "L'essentiel", ch.essentiel.map(p)),
      entree("exercices", "", "Exercices", ch.exercices.map((e) => p(`${e.titre} : ${e.enonce}`))),
    ];
  });
}
