/** Branche automobile : chapitre dédié du rapport annuel de la FTUSA (market.json → auto), exercices 2003 à aujourd'hui.
 *  Montants en millions de dinars. Une valeur absente reste null, jamais estimée. */
import { sharePct } from "./branches";
import { continuousYears, type FtusaBranch, type Num } from "./ftusa-branch";

export type AutoField = "accidents" | "tues" | "blesses" | "parc" | "primes_emises" | "primes_acquises" | "sinistres_payes"
  | "variation_provision" | "charges_sinistres" | "frais_gestion" | "resultat_technique";

export type AutoBranch = FtusaBranch<AutoField>;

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
  return continuousYears(a).map(({ annee, valeurs }) => {
    const v = valeurs ?? EMPTY;
    return {
      annee, v,
      primeMoyenne: ratio(v.primes_emises, v.parc, 1e6),
      sp: sharePct(v.charges_sinistres, v.primes_acquises),
      frais: sharePct(v.frais_gestion, v.primes_acquises),
      combine: sharePct(plus(v.charges_sinistres, v.frais_gestion), v.primes_acquises),
      accidents10k: ratio(v.accidents, v.parc, 1e4),
      tues10k: ratio(v.tues, v.parc, 1e4),
    };
  });
}
