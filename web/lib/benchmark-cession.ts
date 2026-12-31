// Comptes avant et après cession aux réassureurs, à partir des postes publiés (annexe 13 en non-vie, état technique en vie).
import type { Entite } from "./benchmark";

export interface Line {
  avant: number | null;
  /** part des réassureurs, au signe qui fait passer de « avant » à « après » (null pour un ratio) */
  part: number | null;
  apres: number | null;
}

export interface Cession { branch: string; primes: Line; charges: Line; sp: Line; resultat: Line; taux: number | null }

const diff = (a: number | null, b: number | null) => (a === null || b === null ? null : a - b);
const neg = (a: number | null) => (a === null ? null : a === 0 ? 0 : -a);
const ratio = (n: number | null, d: number | null) => (n === null || d === null || d <= 0 ? null : n / d);

/** Une branche avant et après cession, ou null si la société n'y a pas de primes publiées. */
export function cessionOf(e: Entite, year: number | string, branch: string): Cession | null {
  const v = e.annees[String(year)]?.v;
  if (!v) return null;
  const g = (k: string) => v[k] ?? null;
  const vie = branch === "vie";
  const pa = vie ? g("PAV") : g(`${branch}.pa`);
  if (pa === null || pa === 0) return null;
  const ced = vie ? diff(pa, g("PAVN")) : g(`${branch}.ced`);
  const charges = vie ? g("CSV") : g(`${branch}.charges`);
  const chc = vie ? diff(charges, g("CSVN")) : g(`${branch}.chc`);
  const rt = vie ? g("RTV") : g(`${branch}.rt`);
  // vie : le solde de réassurance n'est pas publié à part, le résultat avant cession reste non disponible
  const sr = vie ? null : g(`${branch}.sr`);
  const primesNet = diff(pa, ced), chargesNet = diff(charges, chc);
  return {
    branch,
    primes: { avant: pa, part: neg(ced), apres: primesNet },
    charges: { avant: charges, part: neg(chc), apres: chargesNet },
    sp: { avant: ratio(charges, pa), part: null, apres: ratio(chargesNet, primesNet) },
    resultat: { avant: diff(rt, sr), part: sr, apres: rt },
    taux: ratio(ced, pa),
  };
}

export const CESSION_BRANCHES = ["nv", "auto", "incendie", "transport", "sante", "rds", "vie"];

/** Branches publiées par la société pour l'exercice, le total non-vie d'abord. */
export const cessionsOf = (e: Entite, year: number | string): Cession[] =>
  CESSION_BRANCHES.map((c) => cessionOf(e, year, c)).filter((c): c is Cession => c !== null);

/** Presque tout est cédé : le S/P après cession porte sur très peu de primes et n'est plus parlant. */
export const thin = (c: Cession) => c.taux !== null && c.taux > 0.85;
