/** Branche automobile : chapitre dédié du rapport annuel de la FTUSA (market.json → auto), exercices 2003 à aujourd'hui.
 *  Montants en millions de dinars. Une valeur absente reste null, jamais estimée. */
import { sharePct } from "./branches";
import { pageUrl } from "./intermediaries";

export type AutoField = "accidents" | "tues" | "blesses" | "parc" | "primes_emises" | "primes_acquises" | "sinistres_payes"
  | "variation_provision" | "charges_sinistres" | "frais_gestion" | "resultat_technique";

export interface AutoYear {
  annee: number;
  valeurs: Record<AutoField, number | null>;
  /** édition du rapport et page du PDF où la valeur retenue est imprimée */
  sources: Partial<Record<AutoField, { rapport: number; page: number }>>;
  /** valeur de la première édition quand elle a été révisée de plus de 0,5 % */
  revisions: { champ: AutoField; rapport: number; page: number; valeur: number }[];
}
export interface AutoBranch {
  source_id: string; methode: string; annees: AutoYear[];
  rapports: Record<string, string>;
  problemes: { rapport: number; message: string }[];
}

type Num = number | null;
const ratio = (a: Num, b: Num, k: number): Num => (a === null || b === null || b === 0 ? null : (a / b) * k);
const plus = (a: Num, b: Num): Num => (a === null || b === null ? null : a + b);

export interface AutoRow {
  annee: number;
  v: Record<AutoField, Num>;
  /** primes émises / parc de véhicules, en dinars */
  primeMoyenne: Num;
  /** charges de sinistres / primes acquises, en % */
  sp: Num;
  /** frais de gestion / primes acquises, en % */
  frais: Num;
  /** S/P + frais, en % : au-dessus de 100, les primes ne couvrent pas les sinistres et les frais */
  combine: Num;
  /** accidents et tués pour 10 000 véhicules du parc */
  accidents10k: Num;
  tues10k: Num;
}

const EMPTY: Record<AutoField, Num> = {
  accidents: null, tues: null, blesses: null, parc: null, primes_emises: null, primes_acquises: null, sinistres_payes: null,
  variation_provision: null, charges_sinistres: null, frais_gestion: null, resultat_technique: null,
};

/** Une ligne par exercice, axe continu (un exercice manquant reste vide), avec les indicateurs calculés. */
export function autoRows(a: AutoBranch): AutoRow[] {
  if (!a.annees.length) return [];
  const by = new Map(a.annees.map((y) => [y.annee, y.valeurs]));
  const first = a.annees[0]!.annee;
  return Array.from({ length: a.annees.at(-1)!.annee - first + 1 }, (_, i) => {
    const v = by.get(first + i) ?? EMPTY;
    return {
      annee: first + i, v,
      primeMoyenne: ratio(v.primes_emises, v.parc, 1e6),
      sp: sharePct(v.charges_sinistres, v.primes_acquises),
      frais: sharePct(v.frais_gestion, v.primes_acquises),
      combine: sharePct(plus(v.charges_sinistres, v.frais_gestion), v.primes_acquises),
      accidents10k: ratio(v.accidents, v.parc, 1e4),
      tues10k: ratio(v.tues, v.parc, 1e4),
    };
  });
}

/** Lien vers la page du rapport où la valeur retenue est imprimée. */
export function autoSource(a: AutoBranch, annee: number, champ: AutoField): { url: string | null; page: number | null; rapport: number | null } {
  const s = a.annees.find((y) => y.annee === annee)?.sources[champ];
  const url = s ? a.rapports[String(s.rapport)] : undefined;
  return { url: s && url ? pageUrl(url, s.page) : null, page: s?.page ?? null, rapport: s?.rapport ?? null };
}
