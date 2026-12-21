/** Assurance vie : chapitre dédié du rapport annuel de la FTUSA (market.json → vie), exercices 2003 à aujourd'hui, en MDT. */
import { sharePct } from "./branches";
import { continuousYears, type FtusaBranch, type Num } from "./ftusa-branch";

export type LifeField = "primes_emises" | "prestations_payees" | "variation_provision" | "provision_mathematique"
  | "frais_gestion" | "solde_financier" | "resultat_technique";
export type LifeBranch = FtusaBranch<LifeField>;

const EMPTY: Record<LifeField, Num> = {
  primes_emises: null, prestations_payees: null, variation_provision: null, provision_mathematique: null,
  frais_gestion: null, solde_financier: null, resultat_technique: null,
};

export interface LifeRow {
  annee: number;
  v: Record<LifeField, Num>;
  /** en % des primes émises */
  prestations: Num;
  frais: Num;
  resultat: Num;
}

export function lifeRows(b: LifeBranch): LifeRow[] {
  return continuousYears(b).map(({ annee, valeurs }) => {
    const v = valeurs ?? EMPTY;
    const pct = (x: Num) => sharePct(x, v.primes_emises);
    return { annee, v, prestations: pct(v.prestations_payees), frais: pct(v.frais_gestion), resultat: pct(v.resultat_technique) };
  });
}
