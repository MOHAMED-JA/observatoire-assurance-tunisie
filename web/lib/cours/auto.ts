/** Branche automobile ramenée à un véhicule (chapitre 5, figure 5.4). Source : market.json → auto (rapports de la FTUSA). */
import { autoRows, type AutoBranch } from "../auto-branch";

export interface AutoAnnee { annee: number; prime: number; cout: number; sp: number; frais: number }

/** Exercices dont toutes les valeurs sont publiées ; montants en dinars par véhicule, ratios en part des primes acquises. */
export function autoParVehicule(a: AutoBranch): AutoAnnee[] {
  return autoRows(a).flatMap(({ annee, v }) => {
    const { parc, primes_acquises: p, charges_sinistres: s, frais_gestion: f } = v;
    if (parc === null || p === null || s === null || f === null || !parc || !p) return [];
    return [{ annee, prime: (p / parc) * 1e6, cout: ((s + f) / parc) * 1e6, sp: s / p, frais: f / p }];
  });
}

const MOTS = ["zéro", "une", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze"];
/** Petit nombre en lettres, au féminin (« cinq fois ») ; en chiffres au-delà de douze. */
export const enLettres = (n: number): string => MOTS[n] ?? String(n);
/** 2008, 2009 et 2010 */
export const liste = (xs: readonly (string | number)[]): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} et ${xs[xs.length - 1]}`);
