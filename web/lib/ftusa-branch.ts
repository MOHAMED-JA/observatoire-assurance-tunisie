/** Chapitre d'une branche dans les rapports annuels de la FTUSA (market.json → auto, vie). Chaque valeur garde l'édition et la
 *  page où elle est imprimée ; une valeur absente reste null, jamais estimée. */
import { pageUrl } from "./intermediaries";

export type Num = number | null;

export interface FtusaYear<F extends string> {
  annee: number;
  valeurs: Record<F, Num>;
  /** édition du rapport et page du PDF où la valeur retenue est imprimée */
  sources: Partial<Record<F, { rapport: number; page: number }>>;
  /** valeur de la première édition quand elle a été révisée de plus de 0,5 % */
  revisions: { champ: F; rapport: number; page: number; valeur: number }[];
}
export interface FtusaBranch<F extends string> {
  source_id: string; methode: string; annees: FtusaYear<F>[];
  rapports: Record<string, string>;
  problemes: { rapport: number; message: string }[];
}

/** Axe continu du premier au dernier exercice : un exercice manquant donne null. */
export function continuousYears<F extends string>(b: FtusaBranch<F>): { annee: number; valeurs: Record<F, Num> | null }[] {
  if (!b.annees.length) return [];
  const by = new Map(b.annees.map((y) => [y.annee, y.valeurs]));
  const first = b.annees[0]!.annee;
  return Array.from({ length: b.annees.at(-1)!.annee - first + 1 }, (_, i) => ({ annee: first + i, valeurs: by.get(first + i) ?? null }));
}

/** Lien vers la page du rapport où la valeur retenue est imprimée. */
export function fieldSource<F extends string>(b: FtusaBranch<F>, annee: number, champ: F): { url: string | null; page: number | null; rapport: number | null } {
  const s = b.annees.find((y) => y.annee === annee)?.sources[champ];
  const url = s ? b.rapports[String(s.rapport)] : undefined;
  return { url: s && url ? pageUrl(url, s.page) : null, page: s?.page ?? null, rapport: s?.rapport ?? null };
}
