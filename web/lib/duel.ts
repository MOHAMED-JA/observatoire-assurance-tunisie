// Duel de deux compagnies : chaque critère compare deux chiffres publiés (ou calculés par le Benchmark à partir des
// comptes publiés). Un critère n'est attribué que si les deux valeurs existent et si l'indicateur a un sens (une part
// plus haute, une sinistralité plus basse). Aucune note globale pondérée : on compte seulement les points gagnés.
import { pageUrl } from "./analysis";
import type { DuelDict } from "./i18n-duel";
import { fill } from "./i18n-plus";
import { label, sourcesOf, valueOf, type Benchmark, type Entite, type Indicateur } from "./benchmark";
import type { SiteLocale } from "./format";

export const DUEL_THEMES = [
  { id: "taille", codes: ["part.total", "croissance"] },
  { id: "sinistres", codes: ["sp_brut.global", "sp_net.global", "combine.nv"] },
  { id: "rentabilite", codes: ["rt_pa.global", "ror", "roe", "rendement_plac"] },
  { id: "solidite", codes: ["solvabilite", "plac_pt", "creances_pe"] },
] as const;
export type DuelTheme = (typeof DUEL_THEMES)[number]["id"];
/** Part de marché par branche (hors total et non-vie, déjà comptés ailleurs). */
export const DUEL_BRANCHES = ["auto", "sante", "incendie", "transport", "rds", "vie"] as const;

export type Side = "a" | "b";
export interface DuelRow {
  ind: Indicateur;
  a: number | null;
  b: number | null;
  /** qui est devant ; « tie » : égalité ; null : une valeur manque */
  winner: Side | "tie" | null;
}
export interface Duel {
  themes: { id: DuelTheme; rows: DuelRow[] }[];
  branches: DuelRow[];
  /** critères gagnés (hors parts par branche) et critères comparables */
  score: { a: number; b: number; tie: number; comparable: number; total: number };
}

/** Deux valeurs sont à égalité quand elles s'affichent de la même façon (0,1 point pour un taux, 0,01 pour un multiple). */
export function winnerOf(ind: Indicateur, a: number | null, b: number | null): DuelRow["winner"] {
  if (a === null || b === null || !ind.sens) return null;
  const k = ind.unite === "%" ? 1000 : ind.unite === "x" ? 100 : 1;
  const x = Math.round(a * k), y = Math.round(b * k);
  if (x === y) return "tie";
  return (ind.sens === "up" ? x > y : x < y) ? "a" : "b";
}

export function buildDuel(bm: Benchmark, a: Entite, b: Entite, year: number): Duel {
  const row = (code: string): DuelRow | null => {
    const ind = bm.indicateurs.find((i) => i.code === code);
    if (!ind) return null;
    const va = valueOf(a, code, year), vb = valueOf(b, code, year);
    return { ind, a: va, b: vb, winner: winnerOf(ind, va, vb) };
  };
  const rows = (codes: readonly string[]) => codes.map(row).filter((r): r is DuelRow => r !== null);
  const themes = DUEL_THEMES.map((t) => ({ id: t.id, rows: rows(t.codes) }));
  const all = themes.flatMap((t) => t.rows);
  const n = (w: DuelRow["winner"]) => all.filter((r) => r.winner === w).length;
  return {
    themes, branches: rows(DUEL_BRANCHES.map((x) => `part.${x}`)),
    score: { a: n("a"), b: n("b"), tie: n("tie"), comparable: all.filter((r) => r.winner !== null).length, total: all.length },
  };
}

/** Exercices où les deux entités ont au moins un indicateur, du plus récent au plus ancien. */
export function duelYears(bm: Benchmark, a: Entite, b: Entite): number[] {
  const has = (e: Entite, y: number) => Object.keys(e.annees[String(y)]?.ratios ?? {}).length > 0;
  return bm.annees.filter((y) => has(a, y) && has(b, y)).sort((x, y) => y - x);
}

/** Une compagnie et le groupe qui la contient ne s'affrontent pas. */
export const overlaps = (a: Entite, b: Entite) => a.id === b.id || a.membres.some((m) => b.membres.includes(m));

/** Libellés courts des critères gagnés par un camp, dans l'ordre des thèmes. */
export function wins(d: Duel, side: Side, locale: SiteLocale): string[] {
  return d.themes.flatMap((t) => t.rows).filter((r) => r.winner === side).map((r) => label(r.ind, locale));
}

/** Écart perceptible entre deux couleurs #rrggbb (distance dans OKLab × 100) : sous 15, on ne les distingue pas assez. */
export function colorDistance(x: string, y: string): number {
  const lab = (hex: string) => {
    const h = hex.replace("#", "");
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s] as const;
  };
  const p = lab(x), q = lab(y);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 100;
}

/** Couleurs des deux camps : celles des compagnies ; si elles se ressemblent trop, le second prend un orange lisible. */
export function duelColors(a: Entite, b: Entite): { clair: [string, string]; sombre: [string, string] } {
  const pick = (x: string, y: string, alt: [string, string]): [string, string] =>
    [x, colorDistance(x, y) >= 15 ? y : colorDistance(x, alt[0]) >= 15 ? alt[0] : alt[1]];
  return {
    clair: pick(a.couleur.clair, b.couleur.clair, ["#d4540f", "#1a6fd0"]),
    sombre: pick(a.couleur.sombre, b.couleur.sombre, ["#ff9a5c", "#6ea8ff"]),
  };
}

/** Phrase du verdict, sans jugement : un décompte de critères. */
export function verdict(duel: Duel, a: Entite, b: Entite, t: DuelDict): string {
  const { score } = duel;
  if (score.a === score.b) return fill(t.duel.verdictTie, { n: score.a, t: score.comparable });
  const [w, n] = score.a > score.b ? [a, score.a] as const : [b, score.b] as const;
  return fill(t.duel.verdict, { nom: w.nom, n, t: score.comparable });
}

/** Documents d'où viennent les chiffres affichés, sans doublon. */
export function duelSources(bm: Benchmark, es: Entite[], inds: Indicateur[], year: number) {
  const m = new Map<string, { url: string; page: number | null; noms: Set<string> }>();
  for (const e of es) for (const i of inds) for (const s of sourcesOf(bm, e, i, year)) {
    const x = m.get(s.url) ?? { ...s, noms: new Set<string>() };
    x.noms.add(e.nom);
    m.set(s.url, x);
  }
  return [...m.values()].map((s) => ({ url: s.url, page: s.noms.size === 1 ? s.page : null, noms: [...s.noms], nom: /ftusa/.test(s.url) ? "FTUSA" : /cmf\.tn/.test(s.url) ? "CMF" : /cga\.gov\.tn|drive\.google/.test(s.url) ? "CGA" : new URL(s.url).hostname.replace(/^www\./, "") }));
}
