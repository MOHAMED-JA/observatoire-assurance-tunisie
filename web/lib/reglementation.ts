// Rubrique réglementaire : recherche tolérante (accents, voyelles arabes), filtres et repérage des occurrences.
import { fmtDate, type Locale, type TextLang } from "./format";
import { getDict, t } from "./i18n";
import type { RegBlock, RegDocument } from "./types";

const AR_MAP: Record<string, string> = { "أ": "ا", "إ": "ا", "آ": "ا", "ٱ": "ا", "ى": "ي", "ة": "ه", "ؤ": "و", "ئ": "ي" };

/** Forme de recherche d'un caractère : minuscule, sans accent ; en arabe sans voyelles ni tatouil, alif, ya et ta
 * marbouta unifiés. Peut être vide (signe diacritique) ou faire plusieurs caractères (« œ » → « oe »). */
export function foldChar(c: string): string {
  if (/[ً-ٰٟـ]/.test(c)) return "";
  if (AR_MAP[c]) return AR_MAP[c]!;
  const base = c.normalize("NFKD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return base === "œ" ? "oe" : base === "æ" ? "ae" : base.replace(/[’‘`´]/g, "'");
}

/** Texte replié et correspondance position repliée → position d'origine (pour surligner le texte affiché). */
export interface Folded { text: string; map: number[] }

export function foldWithMap(s: string): Folded {
  let text = "";
  const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const f = foldChar(s[i]!);
    for (const ch of f) { text += ch; map.push(i); }
  }
  map.push(s.length);
  return { text, map };
}

export function fold(s: string): string {
  return foldWithMap(s).text;
}

/** Mots de la requête, repliés ; une expression entre guillemets compte pour un seul terme. */
export function queryTerms(q: string): string[] {
  const terms: string[] = [];
  const re = /"([^"]+)"|«\s*([^»]+?)\s*»|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(q))) {
    const t = fold((m[1] ?? m[2] ?? m[3] ?? "").trim());
    if (t.length >= 2 || /\d/.test(t)) terms.push(t);
  }
  return [...new Set(terms)];
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Occurrences (début, fin) dans le texte d'origine de l'un des termes. */
export function findRanges(folded: Folded, terms: string[]): [number, number][] {
  if (!terms.length) return [];
  const re = new RegExp(terms.map(escapeRe).sort((a, b) => b.length - a.length).join("|"), "g");
  const out: [number, number][] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(folded.text))) {
    if (m[0].length === 0) { re.lastIndex++; continue; }
    out.push([folded.map[m.index]!, folded.map[m.index + m[0].length - 1]! + 1]);
  }
  return out;
}

/** Un bloc correspond si tous les termes y figurent (ET), comme dans un moteur de recherche. */
export function blockMatches(folded: Folded, terms: string[]): boolean {
  return terms.length > 0 && terms.every((t) => folded.text.includes(t));
}

/** Découpe un texte en segments, en marquant les occurrences. */
export function splitRanges(text: string, ranges: [number, number][]): { s: string; hit: boolean }[] {
  const out: { s: string; hit: boolean }[] = [];
  let pos = 0;
  for (const [a, b] of ranges) {
    if (a < pos) continue;
    if (a > pos) out.push({ s: text.slice(pos, a), hit: false });
    out.push({ s: text.slice(a, b), hit: true });
    pos = b;
  }
  if (pos < text.length) out.push({ s: text.slice(pos), hit: false });
  return out;
}

/** Titre principal d'un document dans la langue demandée, sinon dans l'autre. */
export function docTitle(doc: RegDocument, locale: Locale): string {
  return (locale === "en" ? null : doc.titres[locale]) ?? doc.titres.fr ?? doc.titres.ar ?? doc.slug;
}
/** Langue du titre affiché : les titres officiels ne sont pas traduits, ils restent en français ou en arabe. */
export function docTitleLang(doc: RegDocument, locale: Locale): TextLang {
  const l: TextLang = locale === "ar" ? "ar" : "fr";
  return doc.titres[l] ? l : doc.titres.fr ? "fr" : "ar";
}
/** Langue des textes officiels à proposer d'abord sur une page. */
export const textLangFor = (locale: Locale): TextLang => (locale === "ar" ? "ar" : "fr");

export function docYear(doc: RegDocument): number | null {
  return doc.annee ?? doc.versions.fr?.version.annee ?? doc.versions.ar?.version.annee ?? null;
}

/** Année de la version la plus à jour, toutes langues. */
export function docVersionYear(doc: RegDocument): number | null {
  const ys = [doc.versions.fr?.version.annee, doc.versions.ar?.version.annee].filter((y): y is number => !!y);
  return ys.length ? Math.max(...ys) : null;
}

export interface RegFilters { q: string; theme: string; type: string; lang: "all" | "fr" | "ar"; source: string; text: boolean }
export const REG_NO_FILTER: RegFilters = { q: "", theme: "all", type: "all", lang: "all", source: "all", text: false };

export function filterDocs(docs: RegDocument[], f: RegFilters): RegDocument[] {
  const terms = queryTerms(f.q);
  return docs.filter((d) => {
    if (f.theme !== "all" && d.theme !== f.theme) return false;
    if (f.type !== "all" && d.type !== f.type) return false;
    if (f.lang !== "all" && !d.versions[f.lang]) return false;
    if (f.source !== "all" && !Object.values(d.versions).some((v) => v?.source_id === f.source)) return false;
    if (f.text && !Object.values(d.versions).some((v) => v?.lisible)) return false;
    if (terms.length) {
      const ref = [d.numero ?? "", d.annee ?? "", d.date ?? "", d.cle ?? ""].join(" ");
      const hay = fold(`${d.titres.fr ?? ""} ${d.titres.ar ?? ""} ${ref}`);
      if (!terms.every((t) => hay.includes(t))) return false;
    }
    return true;
  });
}

export function filtersToQuery(f: RegFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.theme !== "all") p.set("theme", f.theme);
  if (f.type !== "all") p.set("type", f.type);
  if (f.lang !== "all") p.set("langue", f.lang);
  if (f.source !== "all") p.set("source", f.source);
  if (f.text) p.set("texte", "1");
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function filtersFromQuery(search: string): RegFilters {
  const p = new URLSearchParams(search);
  const lang = p.get("langue");
  return {
    q: p.get("q") ?? "", theme: p.get("theme") ?? "all", type: p.get("type") ?? "all",
    lang: lang === "fr" || lang === "ar" ? lang : "all", source: p.get("source") ?? "all", text: p.get("texte") === "1",
  };
}

/** Repère du bloc pour l'adresse (#art-12, #titre-3, #bloc-40). */
export function blockAnchor(b: RegBlock, i: number): string {
  if (b.t === "a" && b.num) return `art-${b.num.replace(/\s+/g, "-")}`;
  if (b.t === "h") return `titre-${i}`;
  return `bloc-${i}`;
}

/** Repères de tous les blocs d'un texte, uniques (un numéro d'article répété reçoit le rang du bloc). */
export function blockAnchors(blocks: RegBlock[]): string[] {
  const used = new Set<string>();
  return blocks.map((b, i) => {
    let anchor = blockAnchor(b, i);
    if (used.has(anchor)) anchor = `${anchor}-${i}`;
    used.add(anchor);
    return anchor;
  });
}

/** Référence courte : « Loi n° 26 du 07/08/2015 ». */
export function refLine(doc: RegDocument, locale: Locale): string {
  const r = getDict(locale).regulation;
  const parts = [r.types[doc.type] ?? r.types.autre!];
  if (doc.type === "code") return parts[0]!;
  // usage tunisien : « loi n° 2015-26 », mais « règlement n° 01/2025 », « note commune n° 10 »
  const yearFirst = ["loi", "decret", "decret_loi", "arrete"].includes(doc.type);
  if (doc.numero !== null) {
    const n = !doc.annee || doc.type === "norme" ? String(doc.numero)
      : yearFirst ? `${doc.annee}-${doc.numero}` : `${String(doc.numero).padStart(2, "0")}/${doc.annee}`;
    parts.push(t(r.refNum, { n }));
  }
  const date = fmtDate(doc.date, locale);
  if (date) parts.push(t(r.refDate, { date }));
  else if (doc.annee && doc.numero === null) parts.push(String(doc.annee));
  return parts.join(" ");
}

