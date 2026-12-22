// Salle de contrôle : un écran mural qui fait défiler les indicateurs, les dernières publications et les alertes.
// Tout vient des fichiers publiés ; une alerte n'est qu'un constat (taux modifié, collecte en retard, valeurs révisées).
import { byRecency } from "./news";
import { toNumber, type Locale } from "./format";
import type { Changes, NewsItem, Rate } from "./types";

export interface CrKpi { id: string; label: Record<Locale, string>; value: number; unit: string; digits: number; date: string; url: string; sourceId: string; prev: number | null }
export interface CrTick { date: string; text: Record<Locale, string>; url: string; titre?: true }
export interface CrRateChange { code: string; label: { fr: string; ar: string }; from: number; to: number; date: string; unit: string; url: string }

/** Le dernier changement de valeur d'un taux, s'il date de moins de `days` jours avant sa dernière valeur. */
export function rateChange(r: Rate, days = 45): CrRateChange | null {
  const last = r.derniere;
  const to = last ? toNumber(last.valeur) : null;
  if (!last || to === null) return null;
  const pts = [...r.serie].filter((p) => p.date < last.date).sort((a, b) => b.date.localeCompare(a.date));
  const prev = pts.find((p) => toNumber(p.valeur) !== null && toNumber(p.valeur) !== to);
  if (!prev) return null;
  // la valeur actuelle court depuis le point qui suit le dernier point différent
  const since = r.serie.filter((p) => p.date > prev.date).map((p) => p.date).sort()[0] ?? last.date;
  const age = (Date.parse(last.date) - Date.parse(since)) / 86400000;
  if (age > days) return null;
  return { code: r.code, label: { fr: r.libelle_fr, ar: r.libelle_ar }, from: toNumber(prev.valeur)!, to, date: since, unit: r.unite, url: last.url_document };
}

/** Bandeau : publications des sociétés (journal des changements) et rapports du secteur, du plus récent au plus ancien. */
export function tickerItems(changes: Changes, news: NewsItem[], names: Record<number, string>,
  types: Record<Locale, Record<string, string>>, n = 24): CrTick[] {
  const ev: CrTick[] = changes.evenements.filter((e) => e.date).map((e) => {
    const who = (e.company_id !== null ? names[e.company_id] : undefined) ?? "";
    const per = e.trimestre ? ` T${e.trimestre} ${e.annee}` : e.annee ? ` ${e.annee}` : "";
    return { date: e.date!, url: e.url, text: { fr: `${who} · ${types.fr[e.type] ?? e.type}${per}`, ar: `${who} · ${types.ar[e.type] ?? e.type}${per}`, en: `${who} · ${types.en[e.type] ?? e.type}${e.trimestre ? ` Q${e.trimestre} ${e.annee}` : e.annee ? ` ${e.annee}` : ""}` } };
  });
  const nw: CrTick[] = [...news].filter((x) => x.date && x.company_id === null).sort(byRecency).slice(0, n)
    .map((x) => ({ date: x.date!, url: x.url, titre: true, text: { fr: x.titre, ar: x.titre, en: x.titre } }));
  const seen = new Set<string>();
  return [...ev, ...nw].sort((a, b) => b.date.localeCompare(a.date)).filter((x) => !seen.has(x.url) && seen.add(x.url)).slice(0, n);
}

/** Valeurs révisées par les sociétés dans les `days` jours qui précèdent la révision la plus récente. */
export function recentRevisions(changes: Changes, days = 90): { n: number; companies: number; date: string } | null {
  const dates = changes.revisions.map((r) => r.date).filter((d): d is string => !!d).sort();
  const lastDate = dates.at(-1);
  if (!lastDate) return null;
  const from = new Date(Date.parse(lastDate) - days * 86400000).toISOString().slice(0, 10);
  const rs = changes.revisions.filter((r) => r.date && r.date >= from);
  return { n: rs.length, companies: new Set(rs.map((r) => r.company_id)).size, date: lastDate };
}

/** Âge de la dernière collecte réussie, en heures. */
export const ageHours = (iso: string | null | undefined, now: number) => (iso ? (now - Date.parse(iso)) / 3600000 : null);
