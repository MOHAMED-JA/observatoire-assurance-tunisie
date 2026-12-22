// Primes et parts de marché publiées par la FTUSA, par exercice et par compagnie (ville 3D). Aucune valeur n'est
// ajoutée ; la croissance est calculée d'une année publiée à la suivante.
import { toNumber } from "./format";
import type { SectorShareYear } from "./types";

export interface MarketCompany {
  key: string;
  nom: string;
  company_id: number | null;
  rang: number;
  /** primes émises, en millions de dinars */
  primes: number;
  /** part de marché publiée, en % */
  part: number;
  /** croissance des primes par rapport à l'année précédente (en %), seulement si cette année-là est publiée */
  croissance: number | null;
}

export interface MarketYear {
  annee: number;
  /** primes émises du secteur, en millions de dinars */
  total: number | null;
  nb: number;
  url: string;
  page: number | null;
  compagnies: MarketCompany[];
}

/** Clé stable d'une société d'une année à l'autre : son identifiant de fiche, sinon la clé lue dans le rapport. */
export const companyKey = (s: { company_id: number | null; cle: string }) => (s.company_id !== null ? `c${s.company_id}` : `f:${s.cle}`);

export function buildMarketYears(parts: SectorShareYear[], names: Record<number, string>): MarketYear[] {
  const years = [...parts].sort((a, b) => a.annee - b.annee);
  const byYear = new Map<number, Map<string, number>>();
  for (const y of years) {
    const m = new Map<string, number>();
    for (const s of y.societes) { const v = toNumber(s.primes_dt); if (v !== null) m.set(companyKey(s), v / 1e6); }
    byYear.set(y.annee, m);
  }
  return years.map((y) => {
    const prev = byYear.get(y.annee - 1);
    const compagnies: MarketCompany[] = [];
    for (const s of y.societes) {
      const primes = toNumber(s.primes_dt);
      const part = toNumber(s.part_pct);
      if (primes === null || part === null) continue;
      const key = companyKey(s);
      const p0 = prev?.get(key);
      const mdt = primes / 1e6;
      compagnies.push({
        key, nom: (s.company_id !== null ? names[s.company_id] : undefined) ?? s.libelle, company_id: s.company_id, rang: s.rang,
        primes: mdt, part, croissance: p0 && p0 > 0 ? Math.round(((mdt / p0 - 1) * 100) * 10) / 10 : null,
      });
    }
    compagnies.sort((a, b) => a.rang - b.rang);
    const total = toNumber(y.total_dt);
    return { annee: y.annee, total: total === null ? null : total / 1e6, nb: y.nb_societes, url: y.url, page: y.page, compagnies };
  });
}
