// Test de résistance : on rejoue l'exercice publié d'une compagnie en y ajoutant des chocs choisis par le visiteur.
// C'est un calcul sur des comptes publiés, ni une prévision ni un avis sur une compagnie :
//  1. perte = choc de sinistres × sinistres non-vie nets de réassurance + baisse × placements
//             + catastrophe × primes incendie conservées + complément × provisions techniques ;
//  2. le bénéfice publié amortit d'abord la perte, puis les capitaux propres ;
//  3. la marge estimée (art. 58 du code des assurances, même calcul que le Benchmark) baisse d'autant, l'exigence ne bouge pas.
// Sont ignorés : l'impôt, la réassurance déclenchée par le choc, les réactions de la compagnie. Un poste absent : null.
import type { Benchmark, Entite, SourceRef } from "./benchmark";

export const SHOCKS = ["claims", "assets", "disaster", "reserves"] as const;
export type ShockKey = (typeof SHOCKS)[number];
/** Chocs en pour cent (20 = +20 % de sinistres). */
export type Shocks = Record<ShockKey, number>;
export const SHOCK_MAX: Record<ShockKey, number> = { claims: 100, assets: 50, disaster: 500, reserves: 20 };
export const PRESETS: Record<string, Shocks> = {
  calm: { claims: 0, assets: 0, disaster: 0, reserves: 0 },
  quake: { claims: 0, assets: 5, disaster: 300, reserves: 0 },
  crash: { claims: 0, assets: 20, disaster: 0, reserves: 0 },
  surge: { claims: 25, assets: 0, disaster: 0, reserves: 0 },
  storm: { claims: 20, assets: 15, disaster: 200, reserves: 5 },
};

export interface StressBase {
  id: string; nom: string; annee: number; categorie: string;
  cp: number; rn: number;
  /** ce que frappe chaque choc, en dinars ; null si la compagnie ne publie pas le poste */
  on: Record<ShockKey, number | null>;
  /** marge et exigence estimées ; null si l'estimation n'est pas possible */
  marge: number | null; exigence: number | null;
  sources: SourceRef[];
}

/** Postes de départ d'un exercice, ou null si le bilan, le résultat ou les sinistres nets manquent. */
export function stressBase(b: Benchmark, e: Entite, year: number): StressBase | null {
  const a = e.annees[String(year)];
  if (!a) return null;
  const v = (k: string) => a.v[k] ?? null;
  const cp = v("CP"), rn = v("RN");
  // en vie, les prestations sont surtout de l'épargne rendue, déjà provisionnée : la hausse ne frappe que la non-vie
  const claims = e.categorie === "vie" ? 0 : v("CSNN");
  if (cp === null || rn === null || claims === null) return null;
  const pe = v("incendie.pe"), ced = v("incendie.ced");
  const fire = e.categorie === "vie" ? 0 : pe === null || ced === null ? null : Math.max(0, pe - ced);
  const seen = new Map<string, SourceRef>();
  for (const k of ["CP", "RN", "CSNN", "PLAC", "PT", "incendie.pe"]) for (const [d, page] of a.src[k] ?? []) {
    const url = b.documents[d];
    if (url) seen.set(`${d}:${page}`, { url, page });
  }
  return { id: e.id, nom: e.nom, annee: year, categorie: e.categorie, cp, rn, on: { claims, assets: v("PLAC"), disaster: fire, reserves: v("PT") }, marge: v("SOL.C"), exigence: v("SOL.E"), sources: [...seen.values()] };
}

/** Dernier exercice exploitable de chaque compagnie, celui qui permet aussi d'estimer la marge s'il est assez récent. */
export function stressBases(b: Benchmark): { bases: StressBase[]; missing: string[] } {
  const bases: StressBase[] = [], missing: string[] = [];
  const years = [...b.annees].sort((x, y) => y - x).slice(0, 2);
  for (const e of b.entites.filter((x) => x.type === "societe")) {
    const all = years.map((y) => stressBase(b, e, y)).filter((x): x is StressBase => x !== null);
    const best = all.find((x) => x.marge !== null && x.exigence !== null) ?? all[0];
    if (best) bases.push(best); else missing.push(e.nom);
  }
  return { bases, missing };
}

/** absorbed : le bénéfice suffit ; dented : les capitaux propres sont entamés ; below : marge estimée sous l'exigence ; gone : capitaux propres épuisés. */
export type Status = "absorbed" | "dented" | "below" | "gone";
export interface StressResult {
  base: StressBase; perte: number; parts: Record<ShockKey, number>; resultat: number; cp: number;
  /** part des capitaux propres perdue, en fraction */
  entame: number;
  avant: number | null; apres: number | null; statut: Status;
}

/** null si un choc demandé frappe un poste que la compagnie ne publie pas. */
export function stress(base: StressBase, s: Shocks): StressResult | null {
  const parts = {} as Record<ShockKey, number>;
  for (const k of SHOCKS) {
    if (!s[k]) { parts[k] = 0; continue; }
    const x = base.on[k];
    if (x === null) return null;
    parts[k] = (x * s[k]) / 100;
  }
  const perte = SHOCKS.reduce((t, k) => t + parts[k], 0);
  const resultat = base.rn - perte;
  // seule la perte due au choc entame les capitaux propres : une perte déjà publiée est dans le point de départ
  const hit = Math.max(0, perte - Math.max(0, base.rn));
  const cp = base.cp - hit;
  const has = base.marge !== null && base.exigence !== null && base.exigence > 0;
  const avant = has ? base.marge! / base.exigence! : null, apres = has ? (base.marge! - hit) / base.exigence! : null;
  const statut: Status = cp <= 0 ? "gone" : apres !== null && apres < 1 ? "below" : hit > 0 ? "dented" : "absorbed";
  return { base, perte, parts, resultat, cp, entame: base.cp > 0 ? hit / base.cp : hit > 0 ? 1 : 0, avant, apres, statut };
}

/** Choc unique (en %) qui efface le bénéfice, puis celui qui ramène la marge estimée à l'exigence ; null si non calculable. */
export function breaking(base: StressBase, k: ShockKey): { profit: number | null; margin: number | null } {
  const x = base.on[k];
  if (!x || x <= 0) return { profit: null, margin: null };
  const gain = Math.max(0, base.rn);
  const cushion = base.marge !== null && base.exigence !== null ? base.marge - base.exigence : null;
  return { profit: (gain / x) * 100, margin: cushion === null || cushion < 0 ? null : ((gain + cushion) / x) * 100 };
}
