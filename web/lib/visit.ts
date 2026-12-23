// « Depuis votre visite » : date de la visite précédente et taux vus ce jour-là, gardés sur l'appareil, jamais envoyés.
import type { Changes } from "./types";
import type { PressItem } from "./press";

const KEY = "oat.visite";
/** Ancienne clé (date seule), reprise une fois pour ne pas perdre la dernière visite des habitués. */
const OLD_KEY = "oat.derniere-visite";
/** Deux pages ouvertes à moins de 30 minutes d'écart font partie de la même visite. */
export const VISIT_GAP = 30 * 60_000;

export interface VisitMark { at: string; taux: Record<string, string> }
export interface VisitRecord { cur: VisitMark; prev: VisitMark | null }

const mark = (m: unknown): VisitMark | null => {
  const o = m as { at?: unknown; taux?: unknown } | null;
  if (!o || typeof o.at !== "string" || Number.isNaN(Date.parse(o.at))) return null;
  const taux = o.taux && typeof o.taux === "object" ? Object.fromEntries(Object.entries(o.taux).filter(([, v]) => typeof v === "string")) as Record<string, string> : {};
  return { at: o.at, taux };
};

/** Nouvel état après l'ouverture d'une page ; `taux` : valeurs affichées ce jour (null : page qui ne les connaît pas). */
export function nextVisit(rec: VisitRecord | null, now: Date, taux: Record<string, string> | null): VisitRecord {
  const at = now.toISOString();
  if (!rec) return { cur: { at, taux: taux ?? {} }, prev: null };
  const cur = { at, taux: taux ?? rec.cur.taux };
  return now.getTime() - Date.parse(rec.cur.at) > VISIT_GAP ? { cur, prev: rec.cur } : { cur, prev: rec.prev };
}

/** Enregistre la visite en cours et rend la précédente (null : première visite ou stockage refusé). */
export function takeVisit(taux: Record<string, string> | null = null, now = new Date()): VisitMark | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as { cur?: unknown; prev?: unknown } | null;
    let cur = mark(raw?.cur);
    if (!cur) cur = mark({ at: localStorage.getItem(OLD_KEY) });
    const next = nextVisit(cur ? { cur, prev: mark(raw?.prev) } : null, now, taux);
    localStorage.setItem(KEY, JSON.stringify(next));
    localStorage.removeItem(OLD_KEY);
    return next.prev;
  } catch { return null; }
}

/** Fichier léger publié sous /donnees/visite.json : instants de détection, sans les contenus. */
export interface VisitData { publications: string[]; corrections: string[]; actualites: [string, string][] }

const RECENT = 400;
export function buildVisitData(changes: Changes, press: PressItem[]): VisitData {
  const seen = new Map(changes.evenements.map((e) => [e.url, e.date_collecte ?? (e.date ? `${e.date}T23:59:59Z` : "")]));
  const down = (l: string[]) => l.filter(Boolean).sort().reverse().slice(0, RECENT);
  return {
    publications: down(changes.evenements.map((e) => seen.get(e.url)!)),
    corrections: down(changes.revisions.map((r) => (r.document && seen.get(r.document)) || (r.date ? `${r.date}T23:59:59Z` : ""))),
    actualites: press.filter((n) => n.date).map((n) => [n.vu_le ?? `${n.date}T23:59:59Z`, n.date!]),
  };
}

export interface VisitNews { publications: number; corrections: number; actualites: number; taux: { code: string; avant: string; valeur: string }[] }

/** Ce qui est arrivé après `prev`. Une actualité ancienne lue tardivement (plus de 15 jours avant la visite) ne compte pas. */
export function sinceVisit(prev: VisitMark, data: VisitData, taux: Record<string, string>): VisitNews {
  const floor = new Date(Date.parse(prev.at) - 15 * 86_400_000).toISOString().slice(0, 10);
  return {
    publications: data.publications.filter((d) => d > prev.at).length,
    corrections: data.corrections.filter((d) => d > prev.at).length,
    actualites: data.actualites.filter(([seen, day]) => seen > prev.at && day >= floor).length,
    taux: Object.entries(taux).filter(([k, v]) => prev.taux[k] !== undefined && Number(prev.taux[k]) !== Number(v))
      .map(([code, valeur]) => ({ code, valeur, avant: prev.taux[code]! })),
  };
}
