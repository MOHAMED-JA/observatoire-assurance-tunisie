/** Petite grammaire pour écrire un chapitre. Les numéros des sections, figures et tableaux sont posés par `chapitre()`. */
import { numero, partieDe, planDe } from "@/content/cours/plan";
import type { Barres, Bloc, Chapitre, Colonnes, Empile, Etapes, Exercice, Frise, Lignes, Matrice, Reponse, Section, Source, Triangle } from "./types";

type Note = { note?: string; source?: string };
type T = Extract<Bloc, { t: "tableau" }>;

export const p = (x: string): Bloc => ({ t: "p", x });
export const h3 = (x: string): Bloc => ({ t: "h3", x });
export const liste = (...items: string[]): Bloc => ({ t: "liste", items });
export const def = (terme: string, x: string): Bloc => ({ t: "definition", terme, x });
export const citation = (x: string, origine: string, auteur: string): Bloc => ({ t: "citation", x, origine, auteur });
export const formule = (membre: string, signe: string, ...facteurs: string[]): Bloc => ({ t: "formule", membre, signe, facteurs });
/** Lignes : [nom, calcul, résultat, true si c'est le résultat cherché]. */
export const calcul = (titre: string, intro: string, lignes: [string, string, string, true?][], fin?: string): Bloc =>
  ({ t: "calcul", titre, intro, lignes: lignes.map(([nom, c, resultat, fort]) => ({ nom, calcul: c, resultat, ...(fort && { fort }) })), ...(fin && { fin }) });
/** Même encadré, avec des chiffres publiés. */
export const reel = (...a: Parameters<typeof calcul>): Bloc => ({ ...(calcul(...a) as Extract<Bloc, { t: "calcul" }>), reel: true });
export const loi = (titre: string, ref: string, texte: string, ...x: [string] | [string | undefined, string[]]): Bloc =>
  ({ t: "loi", titre, ref, texte, ...(x[0] && { x: x[0] }), ...(x[1] && { items: x[1] }) });
export const erreur = (titre: string, x: string, faux: [string, string], juste: [string, string]): Bloc =>
  ({ t: "erreur", titre, x, faux: { calcul: faux[0], suite: faux[1] }, juste: { calcul: juste[0], suite: juste[1] } });
export const tableau = (titre: string, cols: string[], rows: string[][], o: Pick<T, "droite" | "largeurs" | "total" | "note"> = {}): Bloc => ({ t: "tableau", n: "", titre, cols, rows, ...o });
export const atelier = (id: string, titre: string, x: string): Bloc => ({ t: "atelier", id, titre, x });

const fig = <D,>(id: string) => (titre: string, data: D, o: Note = {}): Bloc => ({ t: "figure", id, n: "", titre, data, ...o });
export const barres = fig<Barres>("barres");
export const colonnes = fig<Colonnes>("colonnes");
export const lignes = fig<Lignes>("lignes");
export const empile = fig<Empile>("empile");
export const etapes = fig<Etapes>("etapes");
export const triangle = fig<Triangle>("triangle");
export const matrice = fig<Matrice>("matrice");
export const frise = fig<Frise>("frise");
export const plan = fig<{ alt: string }>("plan-usine");

export const section = (id: string, titre: string, ...blocs: Bloc[]): Section => ({ id, n: "", titre, blocs });
/** Réponses : [libellé, valeur, unité]. */
export const exo = (titre: string, enonce: string, reponses: [string, number, Reponse["unite"]][], ...corrige: string[]): Exercice =>
  ({ titre, enonce, reponses: reponses.map(([label, valeur, unite]) => ({ label, valeur, unite })), corrige });

const T0 = "https://mohamed-ja.github.io/observatoire-assurance-tunisie/fr/";
/** Source : [titre, détail, page du site]. « reglementation/x » ou toute autre page française. */
export const source = (titre: string, detail: string, page?: string): Source => ({ titre, detail, ...(page && { url: page.startsWith("http") ? page : `${T0}${page}/` }) });
export const CODE = (articles: string): Source => source("Code des assurances", `loi n° 92-24 du 9 mars 1992, ${articles}`, "reglementation/code-assurances");

export const FICTIF = "Les personnes et les compagnies de ce chapitre sont imaginaires, et leurs chiffres sont signalés comme fictifs. Les articles de loi et les données du marché sont réels et sourcés en fin de chapitre.";

export function chapitre(id: string, c: Omit<Chapitre, "id" | "numero" | "partie" | "titre">): Chapitre {
  const n = numero(id);
  let f = 0, t = 0;
  return {
    id, numero: n, partie: partieDe(id), titre: planDe(id).titre, ...c,
    sections: c.sections.map((s, i) => ({
      ...s, n: `${n}.${i + 1}`,
      blocs: s.blocs.map((b): Bloc => (b.t === "figure" ? { ...b, n: `${n}.${++f}` } : b.t === "tableau" ? { ...b, n: `${n}.${++t}` } : b)),
    })),
  };
}
