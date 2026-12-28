/** Lexique et index des textes : types et recherche, sans serveur. */
import { mots, plier } from "./recherche";

export interface Renvoi { n: string; titre: string; lien: string }
export interface TermeVu { id: string; fr: string; ar: string; en: string; /** terme arabe d'usage */ usage?: true; def?: string; ou: Renvoi[] }
export interface ArticleVu { n: string; page?: string; ou: Renvoi[] }
export interface TexteVu { id: string; nom: string; page?: string; ailleurs?: true; articles: ArticleVu[]; ou: Renvoi[] }

const ARTICLE = /(?<![\p{L}\p{N}])(?:art|articles?|الفصل|فصل)\.? ?(\d+(?: (?:bis|ter|quater))?)(?![\p{L}\p{N}])/u;
/** « article 11 du code des assurances » : le numéro demandé, puis les mots qui restent pour choisir le texte. */
export function demande(q: string): { article?: string; reste: string } {
  const p = plier(q).trim(), m = ARTICLE.exec(p);
  return m ? { article: m[1]!, reste: `${p.slice(0, m.index)} ${p.slice(m.index + m[0].length)}`.trim() } : { reste: p };
}
const contient = (texte: string, reste: string) => { const t = plier(texte).replace(/[^\p{L}\p{N}]+/gu, " "); return mots(reste).every((m) => t.includes(m.mot)); };

/** Textes qui citent l'article demandé. Un nom de texte tapé en plus resserre la liste, s'il correspond. */
export function chercherTextes(xs: TexteVu[], q: string): TexteVu[] {
  const { article, reste } = demande(q);
  if (!article) return mots(reste).length ? xs.filter((t) => contient(t.nom, reste)) : [];
  const vus = xs.flatMap((t) => { const articles = t.articles.filter((a) => a.n === article); return articles.length ? [{ ...t, articles, ou: [] }] : []; });
  // le nom écrit en entier l'emporte sur les noms qui en partagent les mots
  const nom = reste.replace(/^(?:du|de la|de l|de|des) /, ""), entier = nom ? vus.filter((t) => plier(t.nom).includes(nom)) : [];
  const precis = entier.length ? entier : mots(reste).length ? vus.filter((t) => contient(t.nom, reste)) : [];
  return precis.length ? precis : vus;
}

/** Termes dont le nom, dans une des trois langues, contient tous les mots ; le nom exact d'abord, puis le plus court. */
export function chercherTermes(xs: TermeVu[], q: string): TermeVu[] {
  const p = plier(q).trim();
  if (!mots(q).length) return [];
  const rang = (t: TermeVu) => ([t.fr, t.en, t.ar].some((n) => plier(n) === p) ? 0 : [t.fr, t.en, t.ar].some((n) => plier(n).startsWith(p)) ? 1 : 2);
  return xs.filter((t) => contient(`${t.fr} | ${t.en} | ${t.ar}`, q)).sort((a, b) => rang(a) - rang(b) || a.fr.length - b.fr.length);
}
