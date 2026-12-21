/** Calendrier et ponctualité des publications : échéances de la loi n° 94-117 (articles 3, 21 et 21 bis) et dates de mise en
 *  ligne relevées dans les listes du CMF. Aucune date n'est prévue ou estimée. La loi vise le dépôt au CMF ; la mise en ligne
 *  peut le suivre de quelques jours : on mesure un délai de publication, jamais une infraction. */
import type { Publications } from "./types";

export type Kind = "trimestre" | "semestre" | "annuel";
export const KINDS: Kind[] = ["trimestre", "semestre", "annuel"];
/** Nombre de périodes récentes prises en compte pour la ponctualité : deux ans de trimestres, cinq semestres ou exercices. */
export const WINDOW: Record<Kind, number> = { trimestre: 8, semestre: 5, annuel: 5 };

export const LAW_URL = "https://www.cmf.tn/sites/default/files/pdfs/reglementation/textes-reference/loi_94117_141194_fr.pdf";
export const LAW: Record<Kind, { article: string; page: number }> = {
  trimestre: { article: "21", page: 7 }, semestre: { article: "21 bis", page: 8 }, annuel: { article: "3", page: 2 },
};

export interface Period { kind: Kind; annee: number; trimestre: number | null; end: string; deadline: string }

const Q_END = ["03-31", "06-30", "09-30", "12-31"] as const;
const Q_DEADLINE = ["04-20", "07-20", "10-20", "01-20"] as const;

export function period(kind: Kind, annee: number, trimestre: number | null = null): Period {
  if (kind === "annuel") return { kind, annee, trimestre: null, end: `${annee}-12-31`, deadline: `${annee + 1}-04-30` };
  if (kind === "semestre") return { kind, annee, trimestre: null, end: `${annee}-06-30`, deadline: `${annee}-08-31` };
  const q = trimestre! - 1;
  return { kind, annee, trimestre, end: `${annee}-${Q_END[q]}`, deadline: `${q === 3 ? annee + 1 : annee}-${Q_DEADLINE[q]}` };
}

/** Toutes les périodes des exercices `from` à `to`, par échéance croissante. */
export function periods(from: number, to: number): Period[] {
  const out: Period[] = [];
  for (let y = from; y <= to; y++) out.push(...[1, 2, 3, 4].map((q) => period("trimestre", y, q)), period("semestre", y), period("annuel", y));
  return out.sort((a, b) => a.deadline.localeCompare(b.deadline) || a.end.localeCompare(b.end));
}

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
export const periodKey = (p: Pick<Period, "kind" | "annee" | "trimestre">) => `${p.kind}-${p.annee}-${p.trimestre ?? 0}`;

export interface Filing { company_id: number; date: string; url: string }

/** Première mise en ligne de chaque société pour chaque période. Le CMF a daté en bloc du 31 décembre les documents mis en
 *  ligne jusqu'en 2015 : ces dates ne disent rien de la publication et sont écartées. */
export function filings(pub: Publications): Map<string, Map<number, Filing>> {
  const out = new Map<string, Map<number, Filing>>();
  const add = (key: string, end: string, id: number | null, date: string | null, url: string) => {
    if (id === null || !date || date <= end || (date <= "2015-12-31" && date.endsWith("-12-31"))) return;
    const m = out.get(key) ?? out.set(key, new Map()).get(key)!;
    const known = m.get(id);
    if (!known || date < known.date) m.set(id, { company_id: id, date, url });
  };
  for (const x of pub.indicateurs_trimestriels) {
    const p = period("trimestre", x.annee, x.trimestre);
    add(periodKey(p), p.end, x.company_id, x.date_publication, x.url);
  }
  for (const x of pub.etats_financiers) {
    if (x.annee === null || x.periode !== (x.nature === "annuel" ? "31/12" : "30/06")) continue;
    const p = period(x.nature === "annuel" ? "annuel" : "semestre", x.annee);
    add(periodKey(p), p.end, x.company_id, x.date_publication, x.url);
  }
  return out;
}

export function median(v: number[]): number | null {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

export interface Upcoming {
  period: Period; daysLeft: number;
  /** documents de cette période déjà en ligne */
  online: number;
  /** même période un an plus tôt : première, médiane et dernière mise en ligne */
  previous: { period: Period; first: string; middle: string; last: string; n: number } | null;
}

/** Échéances légales à venir, dans l'ordre, avec les dates constatées un an plus tôt. */
export function upcoming(f: ReturnType<typeof filings>, today: string, count = 6): Upcoming[] {
  const y = Number(today.slice(0, 4));
  return periods(y - 1, y + 1).filter((p) => p.deadline >= today).slice(0, count).map((p) => {
    const prev = period(p.kind, p.annee - 1, p.trimestre);
    const dates = [...(f.get(periodKey(prev))?.values() ?? [])].map((x) => x.date).sort();
    return {
      period: p, daysLeft: daysBetween(today, p.deadline), online: f.get(periodKey(p))?.size ?? 0,
      previous: dates.length ? { period: prev, first: dates[0]!, middle: dates[(dates.length - 1) >> 1]!, last: dates.at(-1)!, n: dates.length } : null,
    };
  });
}

export interface PunctualityRow {
  company_id: number; n: number;
  /** jours entre la fin de la période et la mise en ligne */
  median: number | null; min: number | null; max: number | null;
  /** documents en ligne au plus tard le jour de l'échéance */
  onTime: number;
  last: (Filing & { days: number }) | null;
}
export interface Punctuality { kind: Kind; periods: Period[]; legalDays: number; rows: PunctualityRow[] }

/** Délais des dernières périodes dont l'échéance est passée, la société la plus rapide d'abord. */
export function punctuality(f: ReturnType<typeof filings>, kind: Kind, today: string, companies: number[]): Punctuality {
  const y = Number(today.slice(0, 4));
  const ps = periods(y - 7, y).filter((p) => p.kind === kind && p.deadline < today).slice(-WINDOW[kind]);
  const latest = ps.at(-1)!;
  const rows = companies.map((id): PunctualityRow => {
    const docs = ps.flatMap((p) => { const x = f.get(periodKey(p))?.get(id); return x ? [{ p, x, days: daysBetween(p.end, x.date) }] : []; });
    const days = docs.map((d) => d.days);
    const last = docs.find((d) => d.p === latest);
    return {
      company_id: id, n: docs.length, median: median(days), min: days.length ? Math.min(...days) : null, max: days.length ? Math.max(...days) : null,
      onTime: docs.filter((d) => d.x.date <= d.p.deadline).length, last: last ? { ...last.x, days: last.days } : null,
    };
  });
  rows.sort((a, b) => (a.median ?? Infinity) - (b.median ?? Infinity) || b.n - a.n || a.company_id - b.company_id);
  return { kind, periods: ps, legalDays: daysBetween(latest.end, latest.deadline), rows };
}

/** Délai médian des états annuels, exercice par exercice (exercices dont l'échéance est passée). */
export function annualTrend(f: ReturnType<typeof filings>, today: string, from = 2015): { annee: number; median: number | null; n: number }[] {
  return periods(from, Number(today.slice(0, 4))).filter((p) => p.kind === "annuel" && p.deadline < today).map((p) => {
    const v = [...(f.get(periodKey(p))?.values() ?? [])].map((x) => daysBetween(p.end, x.date));
    return { annee: p.annee, median: median(v), n: v.length };
  });
}

export interface IcsEvent { uid: string; date: string; summary: string; description: string }

/** Fichier iCalendar (RFC 5545) : événements d'une journée, lignes repliées à 75 octets. */
export function ics(name: string, stamp: string, events: IcsEvent[]): string {
  const esc = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
  const compact = (iso: string) => iso.replace(/[-:]/g, "").replace(/\.\d+/, "");
  const next = (iso: string) => compact(new Date(Date.parse(iso) + 86_400_000).toISOString().slice(0, 10));
  const enc = new TextEncoder();
  const fold = (line: string) => {
    let out = "", size = 0;
    for (const ch of line) {
      const n = enc.encode(ch).length;
      if (size + n > 74) { out += "\r\n "; size = 1; }
      out += ch; size += n;
    }
    return out;
  };
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Observatoire Assurance Tunisie//Echeances//FR", "CALSCALE:GREGORIAN", `X-WR-CALNAME:${esc(name)}`];
  for (const e of events)
    lines.push("BEGIN:VEVENT", `UID:${e.uid}@observatoire-assurance-tunisie`, `DTSTAMP:${compact(stamp)}`, `DTSTART;VALUE=DATE:${compact(e.date)}`,
      `DTEND;VALUE=DATE:${next(e.date)}`, `SUMMARY:${esc(e.summary)}`, `DESCRIPTION:${esc(e.description)}`, "TRANSP:TRANSPARENT", "END:VEVENT");
  return [...lines, "END:VCALENDAR", ""].map(fold).join("\r\n");
}
