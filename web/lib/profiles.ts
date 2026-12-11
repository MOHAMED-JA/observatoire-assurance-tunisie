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

/** Nombre de sociétés et poids dans le chiffre d'affaires de chaque profil. */
export function profileSummary(list: CompanyProfile[]): { profile: Profile; n: number; weight: number }[] {
  const all = list.reduce((a, c) => a + c.total, 0) || 1;
  return PROFILES.map((profile) => {
    const xs = list.filter((c) => c.profile === profile);
    return { profile, n: xs.length, weight: (xs.reduce((a, c) => a + c.total, 0) / all) * 100 };
  }).filter((x) => x.n > 0);
}
