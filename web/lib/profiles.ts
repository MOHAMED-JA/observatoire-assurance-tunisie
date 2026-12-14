// Profils de compagnies : règles publiées, appliquées au poids de chaque branche dans le chiffre d'affaires
// (affaires directes, annexe FTUSA). Calcul de l'observatoire, sans jugement de qualité.
import { BRANCHES, sharePct, valuesFor, type Branch } from "./branches";
import type { BranchYear } from "./types";

export const PROFILES = ["vie", "dominante_vie", "credit", "auto", "sante", "mixte"] as const;
export type Profile = (typeof PROFILES)[number];

/** Seuils, dans l'ordre où les règles s'appliquent (la première vérifiée l'emporte). */
export const RULES: { profile: Profile; branch: Branch | null; min: number; max?: number }[] = [
  { profile: "vie", branch: "vie", min: 80 },
  { profile: "credit", branch: "credit", min: 80 },
  { profile: "dominante_vie", branch: "vie", min: 50, max: 80 },
  { profile: "auto", branch: "auto", min: 50 },
  { profile: "sante", branch: "sante", min: 30 },
  { profile: "mixte", branch: null, min: 0 },
];

export interface CompanyProfile {
  cle: string;
  libelle: string;
  company_id: number | null;
  profile: Profile;
  /** part de chaque branche dans le total des affaires directes, en % */
  shares: Record<Branch, number | null>;
  total: number;
  /** profil du dernier exercice publié avant celui-ci, s'il diffère */
  before: { annee: number; profile: Profile } | null;
}

export function profileOf(shares: Record<Branch, number | null>): Profile {
  for (const r of RULES) {
    if (r.branch === null) return r.profile;
    const s = shares[r.branch] ?? 0;
    if (s >= r.min && (r.max === undefined || s < r.max)) return r.profile;
  }
  return "mixte";
}

function sharesOf(year: BranchYear, cle: string): { shares: Record<Branch, number | null>; total: number } | null {
  const v = valuesFor(year, cle);
  if (!v || v.total === null || v.total <= 0) return null;
  const shares = Object.fromEntries(BRANCHES.map((b) => [b, sharePct(v.values[b], v.total)])) as Record<Branch, number | null>;
  return { shares, total: v.total };
}

/** Profils des sociétés d'un exercice, de la plus grande à la plus petite (total des affaires directes). */
export function companyProfiles(years: BranchYear[], annee: number): CompanyProfile[] {
  const i = years.findIndex((y) => y.annee === annee);
  const year = years[i];
  if (!year) return [];
  const out: CompanyProfile[] = [];
  for (const s of year.societes) {
    const cur = sharesOf(year, s.cle);
    if (!cur) continue;
    const profile = profileOf(cur.shares);
    let before: CompanyProfile["before"] = null;
    for (let j = i - 1; j >= 0; j--) {
      const prev = sharesOf(years[j]!, s.cle);
      if (prev) {
        const p = profileOf(prev.shares);
        if (p !== profile) before = { annee: years[j]!.annee, profile: p };
        break;
      }
    }
    out.push({ cle: s.cle, libelle: s.libelle, company_id: s.company_id ?? null, profile, shares: cur.shares, total: cur.total, before });
  }
  return out.sort((a, b) => b.total - a.total);
}

/** Compagnie multibranche et sa filiale vie (identifiants des fiches). Lien documenté par les sociétés elles-mêmes :
 * GAT Vie se présente comme « compagnie d'assurance vie de GAT Assurances » (gatvie.com.tn), COMAR place « HAYETT
 * Assurances » dans le menu de son groupe (comar.tn), Maghrebia et Maghrebia Vie, Lloyd et Lloyd Vie partagent un même
 * site (maghrebia.com.tn, lloyd.com.tn), et CARTE détient 98,7 % du capital de Carte Vie (rapport annuel 2016 de Carte
 * Vie déposé au CMF, p. 5 : 1 283 150 actions sur 1 300 000). */
export const GROUPS: { parent: number; vie: number }[] = [
  { parent: 10, vie: 19 }, // GAT + GAT VIE
  { parent: 11, vie: 17 }, // COMAR + HAYETT
  { parent: 2, vie: 7 }, // MAGHREBIA + MAGHREBIA VIE
  { parent: 12, vie: 20 }, // LLOYD TUNISIEN + LLOYD VIE
  { parent: 15, vie: 18 }, // CARTE + CARTE VIE
];

function addAmounts(a: string | null | undefined, b: string | null | undefined): string | null {
  const x = a == null || a === "" ? null : Number(a);
  const y = b == null || b === "" ? null : Number(b);
  if (x === null && y === null) return null;
  return String((x ?? 0) + (y ?? 0));
}

/** Exercices où chaque compagnie et sa filiale vie (GROUPS) forment une seule ligne : montants additionnés branche par
 * branche, sous l'identifiant de la compagnie multibranche. Une filiale absente d'un exercice laisse la ligne telle
 * quelle. `members` donne, par clé de ligne réunie, les libellés réunis. */
export function groupedYears(years: BranchYear[]): { years: BranchYear[]; members: Record<string, string[]> } {
  const members: Record<string, string[]> = {};
  const out = years.map((y) => {
    let societes = [...y.societes];
    for (const g of GROUPS) {
      const parent = societes.find((s) => s.company_id === g.parent);
      const vie = societes.find((s) => s.company_id === g.vie);
      if (!parent || !vie) continue;
      const keys = new Set([...Object.keys(parent.valeurs), ...Object.keys(vie.valeurs)]);
      const valeurs = Object.fromEntries([...keys].map((k) => [k, addAmounts(parent.valeurs[k], vie.valeurs[k])])) as Record<string, string>;
      members[parent.cle] = [parent.libelle, vie.libelle];
      societes = societes.filter((s) => s !== vie).map((s) => (s === parent
        ? { ...parent, libelle: `${parent.libelle} + ${vie.libelle}`, valeurs, deduite: parent.deduite || vie.deduite } : s));
    }
    return { ...y, societes };
  });
  return { years: out, members };
}

/** Nombre de sociétés et poids dans le chiffre d'affaires de chaque profil. */
export function profileSummary(list: CompanyProfile[]): { profile: Profile; n: number; weight: number }[] {
  const all = list.reduce((a, c) => a + c.total, 0) || 1;
  return PROFILES.map((profile) => {
    const xs = list.filter((c) => c.profile === profile);
    return { profile, n: xs.length, weight: (xs.reduce((a, c) => a + c.total, 0) / all) * 100 };
  }).filter((x) => x.n > 0);
}
