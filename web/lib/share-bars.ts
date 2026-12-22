// Classement (côté serveur, pour la vidéo du mois) : FTUSA d'une année et couleur du logo de chaque compagnie.
import "server-only";
import { getBenchmark, getCompanies, getMarket } from "./data";
import { toNumber } from "./format";

export interface ShareBar { key: string; nom: string; part: number; rang: number; couleur: string }

export function shareBars(year: number): { bars: ShareBar[]; url: string; page: number | null; total: number | null } | null {
  const p = getMarket().secteur?.parts.find((x) => x.annee === year);
  if (!p) return null;
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const colors = new Map(getBenchmark().entites.filter((e) => e.type === "societe").map((e) => [e.membres[0]!, e.couleur?.logo ?? null]));
  const bars: ShareBar[] = [];
  for (const s of p.societes) {
    const part = toNumber(s.part_pct);
    if (part === null) continue;
    bars.push({ key: s.cle, nom: (s.company_id !== null ? names.get(s.company_id) : undefined) ?? s.libelle, part, rang: s.rang,
      couleur: (s.company_id !== null ? colors.get(s.company_id) : null) ?? "#8a94a6" });
  }
  const total = toNumber(p.total_dt);
  return { bars, url: p.url, page: p.page, total: total === null ? null : total / 1e6 };
}
