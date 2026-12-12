// Frise des textes réglementaires sur les graphiques du marché : quels textes, quelle année, quels repères.
import type { RegDocument } from "./types";

export type FriseGroup = "lf" | "lois" | "cga" | "lbaft";
export const FRISE_GROUPS: FriseGroup[] = ["lf", "lois", "cga", "lbaft"];
/** Groupes affichés par défaut : la lutte contre le blanchiment ne touche pas directement l'activité. */
export const FRISE_DEFAULT: FriseGroup[] = ["lf", "lois", "cga"];

export type FriseEvent = { annee: number; slug: string; group: FriseGroup; type: string; date: string | null; titre: { fr: string; ar: string } };
export type FriseMark = { x: string; n: number };

const LOIS_TYPES = new Set(["loi", "decret", "arrete"]);
const CGA_TYPES = new Set(["reglement", "decision", "circulaire", "avis"]);
const OUT_THEMES = new Set(["acces_information"]);

/** Groupe d'un texte sur la frise ; null pour un texte qui n'y figure pas (code consolidé, note commune, norme,
 * avenant, document non daté ou sans type reconnu). */
export function friseGroup(doc: Pick<RegDocument, "type" | "theme">): FriseGroup | null {
  if (OUT_THEMES.has(doc.theme)) return null;
  if (doc.theme === "lois_finances") return "lf";
  if (doc.theme === "lbaft") return LOIS_TYPES.has(doc.type) || CGA_TYPES.has(doc.type) ? "lbaft" : null;
  if (LOIS_TYPES.has(doc.type)) return "lois";
  if (doc.theme === "cga" || CGA_TYPES.has(doc.type)) return CGA_TYPES.has(doc.type) ? "cga" : null;
  return null;
}

/** Année d'un texte sur la frise. Une loi de finances est placée sur l'année qu'elle régit (« لسنة 2026 »,
 * votée en décembre 2025) ; les autres textes sur l'année de leur date, à défaut celle de leur référence. */
export function friseYear(doc: Pick<RegDocument, "theme" | "annee" | "date" | "titres">): number | null {
  if (doc.theme === "lois_finances") {
    const m = `${doc.titres.ar ?? ""} ${doc.titres.fr ?? ""}`.match(/(?:لسنة|ann[ée]e|pour)\s*(\d{4})/);
    if (m) return Number(m[1]);
  }
  if (doc.date) return Number(doc.date.slice(0, 4));
  return doc.annee ?? null;
}

export function friseEvents(docs: RegDocument[]): FriseEvent[] {
  const out: FriseEvent[] = [];
  for (const doc of docs) {
    const group = friseGroup(doc);
    const annee = friseYear(doc);
    if (!group || annee === null) continue;
    const fr = doc.titres.fr ?? doc.titres.ar ?? doc.slug;
    const ar = doc.titres.ar ?? doc.titres.fr ?? doc.slug;
    out.push({ annee, slug: doc.slug, group, type: doc.type, date: doc.date, titre: { fr, ar } });
  }
  return out.sort((a, b) => b.annee - a.annee || (a.date ?? "").localeCompare(b.date ?? "") || a.slug.localeCompare(b.slug));
}

/** Textes des groupes choisis, par année (de la plus récente à la plus ancienne), dans l'intervalle donné. */
export function eventsByYear(events: FriseEvent[], groups: readonly FriseGroup[], from: number, to: number): [number, FriseEvent[]][] {
  const by = new Map<number, FriseEvent[]>();
  for (const e of events) {
    if (!groups.includes(e.group) || e.annee < from || e.annee > to) continue;
    by.set(e.annee, [...(by.get(e.annee) ?? []), e]);
  }
  return [...by.entries()].sort((a, b) => b[0] - a[0]);
}

/** Repères d'un graphique : une ligne par année de l'axe où paraît au moins un texte des groupes choisis. */
export function chartMarks(events: FriseEvent[], groups: readonly FriseGroup[], categories: readonly string[]): FriseMark[] {
  const set = new Set(categories);
  const count = new Map<string, number>();
  for (const e of events) {
    const x = String(e.annee);
    if (groups.includes(e.group) && set.has(x)) count.set(x, (count.get(x) ?? 0) + 1);
  }
  return categories.filter((x) => count.has(x)).map((x) => ({ x, n: count.get(x)! }));
}

export function parseGroups(raw: string): FriseGroup[] | undefined {
  const list = raw.split(",").filter((g): g is FriseGroup => (FRISE_GROUPS as string[]).includes(g));
  return list.length || raw === "" ? FRISE_GROUPS.filter((g) => list.includes(g)) : undefined;
}
