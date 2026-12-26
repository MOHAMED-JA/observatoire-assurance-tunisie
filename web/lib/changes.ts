// Journal des nouveautés : libellés, sociétés suivies (stockage local) et flux Atom.
import type { ChangeEvent } from "./types";
import { fmtDate, type Locale } from "./format";
import { fill, getPlusDict } from "./i18n-plus";

export function eventDay(e: ChangeEvent): string {
  return e.date ?? (e.date_collecte ?? "").slice(0, 10);
}

/** Langue d'un titre repris tel quel du document ; indéfinie quand la phrase est écrite dans la langue de la page. */
export function eventLang(e: ChangeEvent): "fr" | "ar" | undefined {
  if (!e.titre || ["indicateurs", "etats", "etats_semestre"].includes(e.type)) return undefined;
  return /[\u0600-\u06FF]/.test(e.titre) ? "ar" : "fr";
}

export function eventTitle(e: ChangeEvent, companyName: string | undefined, locale: Locale): string {
  const t = getPlusDict(locale).updates;
  const a = String(e.annee ?? "");
  const what = e.type === "indicateurs" ? fill(t.evIndic, { t: e.trimestre ?? "", a })
    : e.type === "etats" ? fill(t.evEtats, { a })
    : e.type === "etats_semestre" ? fill(t.evSemestre, { a })
    : e.titre ?? t.type[e.type] ?? "";
  return companyName ? `${companyName} – ${what}` : what;
}

/** Un élément est nouveau s'il a été détecté (ou publié) après la dernière visite. */
export function isNewSince(e: ChangeEvent, lastVisit: string | null): boolean {
  if (!lastVisit) return false;
  const seen = e.date_collecte ?? (e.date ? `${e.date}T23:59:59Z` : "");
  return seen > lastVisit;
}

const FOLLOW_KEY = "oat.suivi";

export function readFollowed(): number[] {
  try {
    const v = JSON.parse(localStorage.getItem(FOLLOW_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((n): n is number => Number.isInteger(n)) : [];
  } catch { return []; }
}
export function writeFollowed(ids: number[]): void {
  try { localStorage.setItem(FOLLOW_KEY, JSON.stringify(ids)); } catch { /* stockage refusé */ }
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Flux Atom (RFC 4287) des nouveautés, du plus récent au plus ancien. */
export function atomFeed({ events, names, locale, siteUrl, selfUrl, title }: {
  events: ChangeEvent[]; names: Map<number, string>; locale: Locale; siteUrl: string; selfUrl: string; title: string;
}): string {
  const t = getPlusDict(locale).updates;
  const updated = events.length ? `${eventDay(events[0]!)}T00:00:00Z` : "2025-01-01T00:00:00Z";
  const entries = events.slice(0, 100).map((e) => {
    const name = e.company_id != null ? names.get(e.company_id) : undefined;
    const day = eventDay(e);
    const summary = [t.type[e.type], e.date ? fill(t.published, { d: fmtDate(e.date, locale) ?? e.date }) : null,
      e.lu === true ? t.read : e.lu === false ? t.notRead : null].filter(Boolean).join(" · ");
    return `  <entry>
    <title>${esc(eventTitle(e, name, locale))}</title>
    <link rel="alternate" href="${esc(e.url)}"/>
    <id>${esc(e.url)}</id>
    <updated>${day}T00:00:00Z</updated>
    <summary>${esc(summary)}</summary>
    <category term="${e.type}"/>
  </entry>`;
  }).join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${locale}">
  <title>${esc(title)}</title>
  <link rel="self" href="${esc(selfUrl)}"/>
  <link rel="alternate" href="${esc(`${siteUrl}/${locale}/nouveautes/`)}"/>
  <id>${esc(selfUrl)}</id>
  <updated>${updated}</updated>
  <author><name>${locale === "en" ? "Tunisia Insurance Observatory" : "Observatoire Assurance Tunisie"}</name></author>
${entries}
</feed>
`;
}
