// « Mes seuils » : limites fixées par le visiteur, gardées sur l'appareil et comparées aux derniers chiffres publiés.
import { MULTIPLES } from "./analysis";
import { TAUX_EN, ratioLabel } from "./data-labels";
import { fmtDate, fmtNumber, pctSign, toNumber, withUnit, type SiteLocale } from "./format";
import type { Analysis, Company, Market, Rate } from "./types";

export type ThresholdUnit = "%" | "x" | "MDT" | "TND";
/** Point publié : période, valeur dans l'unité affichée, document. */
export type ThresholdPoint = [string, number, string | null];
interface Label { fr: string; ar: string; en: string }
/** Fichier publié sous /donnees/seuils.json : dernière valeur de chaque indicateur suivi. */
export interface ThresholdData {
  indicateurs: (Label & { code: string; unite: ThresholdUnit })[];
  /** id de société (« 0 » : ensemble du secteur) → code → dernier point */
  sujets: { id: number; nom: string; v: Record<string, ThresholdPoint> }[];
  taux: (Label & { code: string; unite: ThresholdUnit; point: ThresholdPoint })[];
}
export const SECTOR = 0;
/** Sujet des taux et cours (BCT, INS). */
export const RATES = -1;
/** `vu` : le visiteur a déjà été prévenu de ce franchissement. */
export interface Threshold { id: string; sujet: number; code: string; dessus: boolean; limite: number; vu: boolean }
export const THRESHOLDS_KEY = "oat.seuils";
export const THRESHOLDS_MAX = 20;

export function buildThresholdData(companies: Company[], analysis: Analysis, market: Market, rates: Record<string, Rate>): ThresholdData {
  const pct = (code: string) => !MULTIPLES.has(code);
  const val = (code: string, v: string | null | undefined) => { const n = toNumber(v); return n === null ? null : pct(code) ? n * 100 : n; };
  const lab = (r: Analysis["ratios"][number]): Label => ({ fr: ratioLabel(r, "fr"), ar: ratioLabel(r, "ar"), en: ratioLabel(r, "en") });
  const parts = market.secteur?.parts.at(-1);
  const sujets = companies.map((c) => {
    const v: Record<string, ThresholdPoint> = {};
    const ex = analysis.societes.find((s) => s.company_id === c.id)?.exercices.at(-1);
    if (ex) for (const r of analysis.ratios) { const n = val(r.code, ex.ratios[r.code]); if (n !== null) v[r.code] = [String(ex.annee), n, ex.url_document]; }
    const p = parts?.societes.find((s) => s.company_id === c.id);
    const primes = toNumber(p?.primes_dt), part = toNumber(p?.part_pct);
    if (parts && primes !== null) v.primes = [String(parts.annee), primes / 1e6, parts.url];
    if (parts && part !== null) v.part = [String(parts.annee), part, parts.url];
    return { id: c.id, nom: c.nom, v };
  }).filter((s) => Object.keys(s.v).length > 0).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const m = analysis.marche.at(-1);
  const sector: Record<string, ThresholdPoint> = {};
  if (m) for (const r of analysis.ratios) { const n = val(r.code, m.secteur[r.code]?.valeur); if (n !== null) sector[r.code] = [String(m.annee), n, null]; }
  return {
    indicateurs: [
      { code: "primes", fr: "Primes (FTUSA)", ar: "الأقساط (الجامعة)", en: "Premiums (FTUSA)", unite: "MDT" },
      { code: "part", fr: "Part de marché", ar: "حصة السوق", en: "Market share", unite: "%" },
      ...analysis.ratios.map((r) => ({ code: r.code, ...lab(r), unite: (pct(r.code) ? "%" : "x") as ThresholdUnit })),
    ],
    sujets: [{ id: SECTOR, nom: "", v: sector }, ...sujets],
    taux: Object.values(rates).flatMap((r) => {
      const n = toNumber(r.derniere?.valeur);
      return n === null || !r.derniere ? [] : [{ code: r.code, fr: r.libelle_fr, ar: r.libelle_ar, en: TAUX_EN[r.code] ?? r.libelle_fr,
        unite: (r.unite === "%" ? "%" : "TND") as ThresholdUnit, point: [r.derniere.date, n, r.derniere.url_document ?? null] as ThresholdPoint }];
    }),
  };
}

export interface ThresholdState { who: string; label: string; unit: ThresholdUnit; point: ThresholdPoint; crossed: boolean }
/** État d'un seuil ; null si l'indicateur n'est pas (ou plus) publié pour ce sujet. */
export function thresholdState(t: Pick<Threshold, "sujet" | "code" | "dessus" | "limite">, data: ThresholdData, locale: SiteLocale, sector: string): ThresholdState | null {
  const crossed = (v: number) => (t.dessus ? v > t.limite : v < t.limite);
  if (t.sujet === RATES) {
    const r = data.taux.find((x) => x.code === t.code);
    return r ? { who: "", label: r[locale], unit: r.unite, point: r.point, crossed: crossed(r.point[1]) } : null;
  }
  const s = data.sujets.find((x) => x.id === t.sujet), i = data.indicateurs.find((x) => x.code === t.code), point = s?.v[t.code];
  return s && i && point ? { who: s.id === SECTOR ? sector : s.nom, label: i[locale], unit: i.unite, point, crossed: crossed(point[1]) } : null;
}

export function fmtThreshold(v: number, unit: ThresholdUnit, locale: SiteLocale, exact = false): string {
  const digits = unit === "TND" ? 4 : unit === "x" ? 2 : unit === "MDT" ? 1 : 2;
  const n = exact ? (Number.isInteger(v) ? fmtNumber(v, locale, 0)! : fmtNumber(v, locale, Math.min(4, String(v).split(".")[1]?.length ?? 0))!) : fmtNumber(v, locale, digits)!;
  return unit === "%" ? `${n}${pctSign(locale)}` : unit === "x" ? `${n} x` : withUnit(n, unit, locale);
}
/** Période d'un point : exercice (« 2025 ») ou date. */
export const thresholdWhen = (p: ThresholdPoint, locale: SiteLocale) => (/^\d{4}$/.test(p[0]) ? p[0] : fmtDate(p[0], locale) ?? p[0]);

/** Nombre tapé avec virgule, point, espaces ou chiffres arabes ; null s'il n'est pas lisible. */
export function parseLimit(raw: string): number | null {
  const s = raw.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/٫/g, ".").replace(/[\s\u00a0\u202f%٪]/g, "").replace(/^−/, "-").replace(",", ".");
  return /^-?\d+(\.\d+)?$/.test(s) ? Number(s) : null;
}

export function sanitizeThresholds(raw: unknown): Threshold[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r): Threshold[] => {
    const o = r as Record<string, unknown> | null;
    return o && typeof o === "object" && typeof o.id === "string" && Number.isInteger(o.sujet) && typeof o.code === "string"
      && typeof o.dessus === "boolean" && typeof o.limite === "number" && Number.isFinite(o.limite)
      ? [{ id: o.id, sujet: o.sujet as number, code: o.code, dessus: o.dessus, limite: o.limite, vu: o.vu === true }] : [];
  }).slice(0, THRESHOLDS_MAX);
}
export function readThresholds(): Threshold[] {
  try { return sanitizeThresholds(JSON.parse(localStorage.getItem(THRESHOLDS_KEY) ?? "[]")); } catch { return []; }
}
export function writeThresholds(list: Threshold[]): boolean {
  try { localStorage.setItem(THRESHOLDS_KEY, JSON.stringify(list)); return true; } catch { return false; }
}

/** Franchissements dont le visiteur n'a pas encore été prévenu. */
export const newlyCrossed = (list: Threshold[], data: ThresholdData) => list.filter((t) => !t.vu && thresholdState(t, data, "fr", "")?.crossed);
/** Après affichage de la liste : un seuil franchi est « vu » ; repassé de l'autre côté, il pourra prévenir à nouveau. */
export const acknowledge = (list: Threshold[], data: ThresholdData): Threshold[] =>
  list.map((t) => { const s = thresholdState(t, data, "fr", ""); return s ? { ...t, vu: s.crossed } : t; });
