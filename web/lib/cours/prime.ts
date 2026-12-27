/** Calculs du chapitre 5 « Le calcul de la prime ».
 *  Le texte, les figures, les exercices et les simulateurs prennent leurs nombres ici : ils ne peuvent pas se contredire. */

// ---------------------------------------------------------------- Prime pure et chargements

export interface Groupe { contrats: number; sinistres: number; charge: number }

export const frequence = (g: Groupe): number => g.sinistres / g.contrats;
export const coutMoyen = (g: Groupe): number => g.charge / g.sinistres;
export const primePure = (g: Groupe): number => g.charge / g.contrats;

/** Marge de sécurité en part de la prime pure ; frais et bénéfice en part de la prime commerciale ; taxe en part de la prime commerciale. */
export interface Chargements { securite: number; frais: number; benefice: number; taxe: number }
export interface Etages { pure: number; securite: number; risque: number; frais: number; benefice: number; commerciale: number; taxe: number; totale: number }

export function etages(pure: number, c: Chargements): Etages {
  const securite = pure * c.securite;
  const risque = pure + securite;
  const commerciale = risque / (1 - c.frais - c.benefice);
  const taxe = commerciale * c.taxe;
  return { pure, securite, risque, frais: commerciale * c.frais, benefice: commerciale * c.benefice, commerciale, taxe, totale: commerciale + taxe };
}

// ---------------------------------------------------------------- Tarif officiel de la RC automobile (usage personnel)

/** Circulaire du ministre des Finances n° 1/2017 du 28 février 2017 : prime annuelle hors taxes, en dinars. */
export const TARIF_RC = [
  { cv: "2 CV", dt: 94 }, { cv: "3 à 4 CV", dt: 110 }, { cv: "5 à 6 CV", dt: 140 },
  { cv: "7 à 10 CV", dt: 170 }, { cv: "11 à 14 CV", dt: 220 }, { cv: "15 CV et plus", dt: 264 },
] as const;
/** Même circulaire, transport de marchandises pour son propre compte, 3,5 tonnes au plus. */
export const TARIF_RC_MARCHANDISES = [
  { cv: "2 CV", dt: 145 }, { cv: "3 à 4 CV", dt: 171 }, { cv: "5 à 6 CV", dt: 214 },
  { cv: "7 à 10 CV", dt: 262 }, { cv: "11 à 14 CV", dt: 338 }, { cv: "15 CV et plus", dt: 405 },
] as const;

// ---------------------------------------------------------------- Bonus-malus (décision du 8 mai 2019)

/** Coefficient de chaque classe, usage personnel. */
export const CLASSES: readonly number[] = [0.7, 0.8, 0.9, 1, 1.2, 1.4, 1.6, 2, 2.5, 3, 3.5];
/** Coefficient de chaque classe, autres usages. */
export const CLASSES_AUTRES: readonly number[] = [0.8, 0.9, 1, 1.2, 1.5, 1.7, 2];
export const coefficient = (classe: number, echelle: readonly number[] = CLASSES): number => echelle[classe - 1] ?? Number.NaN;

export type AnneeConduite = "aucun" | "materiel" | "corporel";

/** Classe appliquée chaque année. `nouveau` : assuré inconnu de la centrale des risques, rangé en classe 8.
 *  Lecture retenue : une classe de moins par période complète de deux ans sans accident (art. 7) ; un accident remet le compteur à zéro. */
export function parcours(annees: readonly AnneeConduite[], depart = 8, nouveau = depart === 8): number[] {
  let classe = depart, calme = 0, inconnu = nouveau;
  const out: number[] = [];
  for (const a of annees) {
    out.push(classe);
    if (a === "aucun") {
      calme += 1;
      if (calme === 2) {
        classe = inconnu ? 4 : Math.max(1, classe - 1);
        inconnu = false;
        calme = 0;
      }
    } else {
      classe = Math.min(CLASSES.length, classe + (a === "materiel" ? 1 : 2));
      calme = 0;
      inconnu = false;
    }
  }
  return out;
}

// ---------------------------------------------------------------- Quittance de responsabilité civile automobile

export const TAUX_TAXE = 0.12; // taxe unique, code 2026, art. 147
export const TAUX_VICTIMES = 0.02; // fonds de garantie des victimes, loi 2024-48, art. 18
export const ATTESTATION = 0.8; // 0,500 + 0,300 DT par attestation
export const FONDS_ASSURES = 3; // à partir du 1er janvier 2027, loi 2026-22, art. 34

export interface Quittance { base: number; coef: number; prime: number; taxe: number; victimes: number; attestation: number; assures: number; total: number }

export function quittance(base: number, coef: number, annee = 2026): Quittance {
  const prime = base * coef;
  const taxe = prime * TAUX_TAXE, victimes = prime * TAUX_VICTIMES;
  const assures = annee >= 2027 ? FONDS_ASSURES : 0;
  return { base, coef, prime, taxe, victimes, attestation: ATTESTATION, assures, total: prime + taxe + victimes + ATTESTATION + assures };
}

// ---------------------------------------------------------------- Franchise

/** Sinistres d'une année pour 1 000 contrats : nombre et coût (exemple fictif). */
export const SINISTRES_FRANCHISE = [
  { n: 40, cout: 150 }, { n: 35, cout: 600 }, { n: 20, cout: 1500 }, { n: 5, cout: 6000 },
] as const;
export const CONTRATS_FRANCHISE = 1000;

/** Prime pure quand l'assuré garde `franchise` dinars à sa charge sur chaque sinistre. */
export const purAvecFranchise = (franchise: number): number =>
  SINISTRES_FRANCHISE.reduce((s, x) => s + x.n * Math.max(0, x.cout - franchise), 0) / CONTRATS_FRANCHISE;
/** Nombre de sinistres que l'assureur paie encore. */
export const dossiersAvecFranchise = (franchise: number): number =>
  SINISTRES_FRANCHISE.reduce((s, x) => s + (x.cout > franchise ? x.n : 0), 0);

// ---------------------------------------------------------------- Prorata et règle proportionnelle

/** Jours couverts, premier jour compris, dernier jour non compris (dates AAAA-MM-JJ). */
export const jours = (debut: string, fin: string): number => Math.round((Date.parse(`${fin}T00:00:00Z`) - Date.parse(`${debut}T00:00:00Z`)) / 86_400_000);
export const rembourse = (prime: number, joursCourus: number, total = 365): number => (prime * (total - joursCourus)) / total;
/** Indemnité réduite quand le risque a été mal déclaré de bonne foi (code des assurances, art. 8). */
export const reduite = (indemnite: number, payee: number, due: number): number => (indemnite * payee) / due;

// ---------------------------------------------------------------- De la prime nette à la prime TTC, et retour

/** Taxe unique sur les assurances : code des droits d'enregistrement et de timbre 2026, art. 147. */
export const TAUX_NAVIGATION = 0.06;
/** `fixes` : sommes en dinars ajoutées telles quelles ; `victimes` : 2 % en responsabilité civile automobile. */
export interface Ttc { taux: number; accessoires?: number; victimes?: number; fixes?: number }
export const versTtc = (nette: number, { taux, accessoires = 0, victimes = 0, fixes = 0 }: Ttc): number => (nette + accessoires) * (1 + taux) + nette * victimes + fixes;
export const versNette = (ttc: number, { taux, accessoires = 0, victimes = 0, fixes = 0 }: Ttc): number => (ttc - fixes - accessoires * (1 + taux)) / (1 + taux + victimes);
