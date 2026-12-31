// Mise en forme des nombres, dates et périodes. Chiffres latins en arabe (usage tunisien).
/** Langues du site. */
export type Locale = "fr" | "ar" | "en";
export type SiteLocale = Locale;
/** Langues des textes officiels (codes, lois) et des libellés publiés dans les fichiers de données. */
export type TextLang = "fr" | "ar";
export const LOCALES: Locale[] = ["fr", "ar", "en"];

export const intlLocale = (l: SiteLocale) => (l === "ar" ? "ar-TN-u-nu-latn" : l === "en" ? "en-GB" : "fr-FR");

/** Signes placés selon l'usage de la langue : « 12,3 % » et « Source : » en français, « 12.3% » et « Source: » en anglais. */
export const pctSign = (l: SiteLocale) => (l === "en" ? "%" : " %");
export const colon = (l: SiteLocale) => (l === "fr" ? " :" : ":");
export const withUnit = (v: string, unit: string | undefined, l: SiteLocale) => (!unit ? v : unit === "%" ? `${v}${pctSign(l)}` : `${v} ${unit}`);
/** Unités des montants publiés par la FTUSA, la CGA et le CMF : le sigle français reste sur les pages françaises et arabes. */
export const unitM = (l: SiteLocale) => (l === "en" ? "m TND" : "MDT");
export const unitD = (l: SiteLocale) => (l === "en" ? "TND" : "DT");
/** Objectif publié (« > 9 % ») écrit dans la langue de la page. */
export const fmtTarget = (cible: string | null | undefined, l: SiteLocale) => (cible && l === "en" ? cible.replace(" %", "%").replace(",", ".") : cible ?? null);

// Les objets Intl sont coûteux à créer : un seul par combinaison, réutilisé (fluidité sur mobile).
const cache = new Map<string, Intl.NumberFormat | Intl.DateTimeFormat>();
function numberFormat(locale: SiteLocale, opts: Intl.NumberFormatOptions): Intl.NumberFormat {
  const k = `n|${locale}|${JSON.stringify(opts)}`;
  let f = cache.get(k) as Intl.NumberFormat | undefined;
  if (!f) { f = new Intl.NumberFormat(intlLocale(locale), opts); cache.set(k, f); }
  return f;
}
function dateFormat(locale: SiteLocale, opts: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const k = `d|${locale}|${JSON.stringify(opts)}`;
  let f = cache.get(k) as Intl.DateTimeFormat | undefined;
  if (!f) { f = new Intl.DateTimeFormat(intlLocale(locale), opts); cache.set(k, f); }
  return f;
}
export { numberFormat };

export function toNumber(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function fmtNumber(v: string | number | null | undefined, locale: SiteLocale, digits = 1): string | null {
  const n = toNumber(v);
  if (n === null) return null;
  return numberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

/** Valeur exprimée en milliers de dinars (CMF) → millions de dinars. */
export function kToM(v: string | number | null | undefined): number | null {
  const n = toNumber(v);
  return n === null ? null : n / 1000;
}

export function fmtDate(iso: string | null | undefined, locale: SiteLocale): string | null {
  if (!iso) return null;
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(d.getTime())) return null;
  return dateFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Africa/Tunis" }).format(d);
}

/** « 23 décembre 2026 ». */
/** Espace insécable avant %, deux-points, etc. : la ligne ne se coupe pas devant le signe. */
export const glue = (s: string) => s.replace(/ (?=[%:;?»])/g, "\u00a0").replace(/« /g, "«\u00a0");

export function fmtDayLong(iso: string, locale: SiteLocale): string {
  const s = dateFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Tunis" }).format(new Date(`${iso}T12:00:00Z`));
  return locale === "fr" ? s.replace(/^1 /, "1er ") : s;
}

export function fmtMonth(iso: string | null | undefined, locale: SiteLocale): string | null {
  if (!iso) return null;
  const d = new Date(`${iso.slice(0, 7)}-15T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return null;
  return dateFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
}

export function fmtDateTime(iso: string | null | undefined, locale: SiteLocale): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return dateFormat(locale, {
    day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Tunis",
  }).format(d);
}

export type PeriodKind = "trimestre" | "cumul" | "annee";

export interface Period {
  annee: number;
  trimestre: number | null;
  kind: PeriodKind;
}

/** « 2026-T3 », « 2026-T3-cumul », « 2025 ». */
export function parsePeriod(p: string): Period | null {
  const m = /^(\d{4})(?:-T([1-4])(-cumul)?)?$/.exec(p);
  if (!m) return null;
  const annee = Number(m[1]);
  if (!m[2]) return { annee, trimestre: null, kind: "annee" };
  return { annee, trimestre: Number(m[2]), kind: m[3] ? "cumul" : "trimestre" };
}

export function fmtPeriod(p: string, locale: SiteLocale): string {
  const q = parsePeriod(p);
  if (!q) return p;
  if (q.kind === "annee") return String(q.annee);
  if (locale === "ar") {
    const base = `الثلاثي ${q.trimestre} ${q.annee}`;
    return q.kind === "cumul" ? `${base} (متراكم)` : base;
  }
  if (locale === "en") return q.kind === "cumul" ? `Q1–Q${q.trimestre} ${q.annee}`.replace("Q1–Q1 ", "Q1 ") : `Q${q.trimestre} ${q.annee}`;
  return q.kind === "cumul" ? `Cumul T${q.trimestre} ${q.annee}` : `T${q.trimestre} ${q.annee}`;
}

/** Clé de tri chronologique d'une période. */
export function periodKey(p: string): number {
  const q = parsePeriod(p);
  if (!q) return 0;
  return q.annee * 10 + (q.trimestre ?? 5);
}

export function pctChange(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return ((current - previous) / Math.abs(previous)) * 100;
}

/** Exercice cité dans un titre (« Rapport annuel 2025 – STAR » → 2025), 0 s'il n'y en a pas : sert au tri. */
export function newsYear(titre: string): number {
  const years = [...titre.matchAll(/\b(19|20)\d{2}\b/g)].map((m) => Number(m[0]));
  return years.length ? Math.max(...years) : 0;
}
