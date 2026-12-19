// Données de la maquette 3D (côté serveur) : classement FTUSA d'une année et couleur du logo de chaque compagnie.
import "server-only";
import type { ArBar } from "./ar-model";
import { getBenchmark, getCompanies, getMarket } from "./data";
import { toNumber } from "./format";

export function arYears(): number[] {
  return (getMarket().secteur?.parts ?? []).map((p) => p.annee).sort((a, b) => a - b);
}

export function arBars(year: number): { bars: ArBar[]; url: string; page: number | null; total: number | null } | null {
  const p = getMarket().secteur?.parts.find((x) => x.annee === year);
  if (!p) return null;
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const colors = new Map(getBenchmark().entites.filter((e) => e.type === "societe").map((e) => [e.membres[0]!, e.couleur?.logo ?? null]));
  const bars: ArBar[] = [];
  for (const s of p.societes) {
    const part = toNumber(s.part_pct);
    if (part === null) continue;
    bars.push({ key: s.cle, nom: (s.company_id !== null ? names.get(s.company_id) : undefined) ?? s.libelle, part, rang: s.rang,
      couleur: (s.company_id !== null ? colors.get(s.company_id) : null) ?? "#8a94a6" });
  }
  const total = toNumber(p.total_dt);
  return { bars, url: p.url, page: p.page, total: total === null ? null : total / 1e6 };
}
