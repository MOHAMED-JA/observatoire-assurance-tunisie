// Comparaison de deux versions d'un même texte réglementaire (calculée par le collecteur, oat.versions_textes).
import { fmtDate, type Locale } from "./format";
import { fold } from "./reglementation";
import type { RegAmendment } from "./types";

export const STATUTS = ["modifie", "abroge", "ajoute", "apres_fin", "absent", "graphie", "non_repere", "identique"] as const;
export type Statut = (typeof STATUTS)[number];

export interface VersionRef { source_id: string; url: string; annee: number | null; lue_le: string; remplacee_le?: string | null }
export interface RegComparison {
  langue: "fr" | "ar"; fichier: string; ancienne: VersionRef; recente: VersionRef; nb_articles: number;
  statuts: Partial<Record<Statut, number>>;
}
/** signe : 0 commun aux deux versions, -1 seulement dans l'ancienne, 1 seulement dans la récente */
export type Segment = [0 | 1 | -1, string];
export interface ComparedArticle {
  num: string; bloc: number | null; statut: Statut; segments: Segment[]; mentions?: string[]; actes?: RegAmendment[];
}
export interface VersionFilter { statut: Statut | "tous"; q: string; actes: boolean }

/** Identifiant court d'une comparaison dans l'adresse : « code-assurances.fr ». */
export function comparisonId(c: RegComparison): string {
  return c.fichier.replace(/^.*\//, "").replace(/\.json$/, "");
}

/** Année du dernier texte intégré à la copie ; à défaut, date à laquelle elle a été lue. */
export function versionLabel(v: VersionRef, locale: Locale): string {
  return v.annee ? String(v.annee) : fmtDate(v.lue_le, locale) ?? "";
}

/** Nombre d'articles par statut. */
export function countStatuts(articles: ComparedArticle[]): Partial<Record<Statut, number>> {
  const out: Partial<Record<Statut, number>> = {};
  for (const a of articles) out[a.statut] = (out[a.statut] ?? 0) + 1;
  return out;
}

export function filterArticles(articles: ComparedArticle[], f: VersionFilter): ComparedArticle[] {
  const terms = fold(f.q).split(/\s+/).filter(Boolean);
  return articles.filter((a) => {
    if (f.statut !== "tous" && a.statut !== f.statut) return false;
    if (f.actes && !a.actes?.length) return false;
    if (!terms.length) return true;
    if (terms.length === 1 && /^\d+$/.test(terms[0]!)) return a.num.split(" ")[0] === terms[0];
    const text = fold(`${a.num} ${a.segments.map((s) => s[1]).join(" ")}`);
    return terms.every((x) => text.includes(x));
  });
}

/** Raccourcit les longs passages communs autour des différences : garde quelques mots de part et d'autre. */
export function condense(segments: Segment[], words = 14): { segments: (Segment | "gap")[]; cut: boolean } {
  const out: (Segment | "gap")[] = [];
  let cut = false;
  segments.forEach(([sign, text], i) => {
    const w = text.split(/\s+/);
    const first = i === 0, last = i === segments.length - 1;
    if (sign !== 0 || segments.length === 1 || w.length <= words * (first || last ? 1 : 2) + 6) { out.push([sign, text]); return; }
    cut = true;
    if (!first) out.push([0, w.slice(0, words).join(" ")]);
    out.push("gap");
    if (!last) out.push([0, w.slice(-words).join(" ")]);
  });
  return { segments: out, cut };
}
