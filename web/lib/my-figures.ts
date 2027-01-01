// « Mes chiffres face au marché » : lit un classeur .xlsx ou un .csv dans le navigateur (aucun envoi), reconnaît les postes
// par leur libellé, calcule les mêmes ratios que l'Analyse financière et les situe parmi les compagnies publiées.
import { norm } from "./assistant";
import { METRICS, METRICS_EN } from "./assistant-lexicon";
import { toNumber } from "./format";
import type { Analysis } from "./types";

export const FIELDS = ["CA", "CA_1", "PA", "CS", "FG", "RT", "RPLAC", "RN", "CP", "PLAC", "PT", "TA", "DISP", "DCT", "AI"] as const;
export type Field = (typeof FIELDS)[number];
/** Ratios montrés, dans l'ordre ; formules : celles de l'Analyse financière. */
export const SHOWN = ["sp", "frais", "combine", "croissance", "trt", "taux_profit", "roe", "roa", "rendement_plac", "couverture", "tms", "liquidite"];
export const DOWN = new Set(["sp", "frais", "combine"]);
export type Cell = string | number | null;
export const MAX_BYTES = 5 * 1024 * 1024;
const MAX_ROWS = 2000, MAX_SHEETS = 40;

const xml = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&");
const texts = (s: string) => [...s.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => xml(m[1]!)).join("");
const colOf = (ref: string) => [...ref.replace(/\d+/g, "")].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;

export interface Sheet { nom: string; lignes: Cell[][] }
/** Toutes les feuilles d'un classeur .xlsx, chaque valeur à sa place (ligne et colonne du classeur). */
export async function readBook(data: ArrayBuffer | Uint8Array): Promise<Sheet[]> {
  const { default: JSZip } = await import("jszip");
  const zip = await JSZip.loadAsync(data);
  const read = async (p: string) => (await zip.file(p)?.async("string")) ?? "";
  const book = await read("xl/workbook.xml"), rels = [...(await read("xl/_rels/workbook.xml.rels")).matchAll(/<Relationship\s[^>]*>/g)].map((m) => m[0]);
  const shared = [...(await read("xl/sharedStrings.xml")).matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/g)].map((m) => texts(m[1]!));
  const out: Sheet[] = [];
  for (const [k, sh] of [...book.matchAll(/<sheet\s[^>]*>/g)].map((m) => m[0]).slice(0, MAX_SHEETS).entries()) {
    const rid = sh.match(/r:id="([^"]+)"/)?.[1], target = rels.find((r) => r.includes(`Id="${rid}"`))?.match(/Target="([^"]+)"/)?.[1];
    const sheet = await read(target ? (target.startsWith("/") ? target.slice(1) : `xl/${target}`) : `xl/worksheets/sheet${k + 1}.xml`);
    if (!sheet) continue;
    const lignes: Cell[][] = [];
    for (const r of sheet.matchAll(/<row(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
      const at = Number(r[1]?.match(/\sr="(\d+)"/)?.[1] ?? lignes.length + 1) - 1;
      if (at >= MAX_ROWS) break;
      const row: Cell[] = [];
      for (const c of (r[2] ?? "").matchAll(/<c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const ref = c[1]?.match(/\sr="([A-Z]+\d+)"/)?.[1], type = c[1]?.match(/\st="([^"]+)"/)?.[1], body = c[2] ?? "";
        const i = ref ? colOf(ref) : row.length;
        if (i > 200) continue;
        const raw = body.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/)?.[1];
        const v: Cell = type === "s" ? shared[Number(raw)] ?? null : type === "inlineStr" ? texts(body) : type === "str" ? xml(raw ?? "") : type === "e" || raw === undefined ? null : Number(raw);
        while (row.length < i) row.push(null);
        row[i] = v;
      }
      while (lignes.length < at) lignes.push([]);
      lignes[at] = row;
    }
    out.push({ nom: xml(sh.match(/\sname="([^"]*)"/)?.[1] ?? String(k + 1)), lignes });
  }
  if (!out.length) throw new Error("xlsx");
  return out;
}

/** Première feuille d'un classeur .xlsx, sans ses lignes vides. */
export const readXlsx = async (data: ArrayBuffer | Uint8Array): Promise<Cell[][]> => (await readBook(data))[0]!.lignes.filter((r) => r.length > 0);

export function readCsv(text: string): Cell[][] {
  const t = text.replace(/^\ufeff/, ""), head = t.split(/\r?\n/).slice(0, 5).join("\n");
  const sep = [";", "\t", ","].map((s) => [s, head.split(s).length] as const).sort((a, b) => b[1] - a[1])[0]![0];
  const rows: Cell[][] = [];
  let row: string[] = [], cur = "", q = false;
  for (let i = 0; i <= t.length && rows.length < MAX_ROWS; i++) {
    const c = t[i];
    if (q) { if (c === '"' && t[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else if (c === undefined) { q = false; i--; } else cur += c; continue; }
    if (c === '"') q = true;
    else if (c === sep) { row.push(cur); cur = ""; }
    else if (c === "\n" || c === undefined) { row.push(cur.replace(/\r$/, "")); if (row.some((x) => x.trim())) rows.push(row); row = []; cur = ""; }
    else cur += c;
  }
  return rows;
}

/** Nombre écrit à la française ou à l'anglaise, parenthèses comptables comprises : « (1 234,5) » = -1234,5. */
export function amount(c: Cell): number | null {
  if (typeof c === "number") return Number.isFinite(c) ? c : null;
  if (!c) return null;
  let s = c.replace(/[\s\u00a0\u202f]/g, "").replace(/(dt|tnd|mdt|kdt)$/i, "");
  const neg = /^\(.*\)$/.test(s) || /^[-−]/.test(s);
  s = s.replace(/[()−+-]/g, "");
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) && (s.match(/,/g)!.length > 1 || s.includes("."))) s = s.replace(/,/g, "");
  else s = s.replace(",", ".");
  return /^\d+(\.\d+)?$/.test(s) ? Number(s) * (neg ? -1 : 1) : null;
}

const EXTRA: Record<string, string[]> = {
  CA_1: ["primes emises n 1", "primes emises de l exercice precedent", "primes emises annee precedente", "written premiums previous year", "previous year written premiums", "الاقساط الصادره للسنه السابقه"],
  CA: ["primes emises et acceptees"], RT: ["resultat technique"], RN: ["resultat net de l exercice"], CP: ["capitaux propres avant resultat"], PT: ["provisions techniques brutes"], TA: ["total de l actif"],
  DISP: ["disponibilites", "avoirs en banque", "cash", "cash and bank", "السيوله المتاحه"], DCT: ["autres dettes", "other liabilities", "ديون اخرى"],
};
const LABELS: [string, Field][] = FIELDS.flatMap((f) => [...(EXTRA[f] ?? []), ...(METRICS.find((m) => m.id === `ef:${f}`)?.phrases ?? []), ...(METRICS_EN[`ef:${f}`] ?? [])]
  .map((p) => norm(p)).filter((p) => p.length > 2 && !["net", "production", "activite", "size", "taille", "prime", "result"].includes(p)).map((p) => [p, f] as [string, Field]))
  .sort((a, b) => b[0].length - a[0].length);

/** Poste reconnu dans un libellé : d'abord le code ou le libellé exact, puis la plus longue expression contenue. */
export function guessField(label: string): Field | null {
  const up = label.trim().toUpperCase().replace(/-/g, "_");
  if ((FIELDS as readonly string[]).includes(up)) return up as Field;
  const l = norm(label);
  if (!l) return null;
  const exact = LABELS.find(([p]) => p === l);
  if (exact) return exact[1];
  // un montant cédé, net de réassurance ou d'une branche n'est pas le poste demandé
  if (/(ced|nette? de reass|part des reass|net of reins|ceded|مسند)/.test(l)) return null;
  return LABELS.find(([p]) => ` ${l} `.includes(` ${p} `))?.[1] ?? null;
}

export interface Line { label: string; values: (number | null)[]; field: Field | null }
/** Lignes utiles d'une feuille : un libellé suivi d'au moins un nombre. Un poste n'est attribué qu'une fois. */
export function readLines(rows: Cell[][]): { lines: Line[]; heads: string[] } {
  const width = Math.max(0, ...rows.map((r) => r.length));
  const lines: Line[] = [], taken = new Set<Field>();
  let heads: string[] = [];
  for (const r of rows) {
    const at = r.findIndex((c) => typeof c === "string" && c.trim() !== "" && amount(c) === null);
    if (at < 0) continue;
    const rest = Array.from({ length: width }, (_, i) => (i > at ? r[i] ?? null : null)).slice(1);
    const values = rest.map(amount);
    const label = String(r[at]).trim();
    if (!lines.length && !guessField(label)) { heads = rest.map((c) => (c === null ? "" : String(c))); continue; }
    if (values.every((v) => v === null)) continue;
    let field = guessField(label);
    if (field && taken.has(field)) field = null;
    if (field) taken.add(field);
    lines.push({ label, values, field });
  }
  const used = Array.from({ length: Math.max(0, width - 1) }, (_, i) => i).filter((i) => lines.some((l) => l.values[i] !== null));
  return { lines: lines.map((l) => ({ ...l, values: used.map((i) => l.values[i] ?? null) })), heads: used.map((i, k) => heads[i] || String(k + 1)) };
}

export interface RatioDef { code: string; num: string[]; moins: string[]; den: string[]; coef: number; cible: string | null; fr: string; ar: string }
export interface MarketRow { code: string; secteur: number | null; valeurs: { id: number; v: number }[] }
export interface MyMarket { annee: number; ratios: RatioDef[]; rows: MarketRow[]; primes: number | null; primesUrl: string | null; primesPage: number | null }

export function buildMyMarket(a: Analysis, parts: { annee: number; total_dt: string | null; url: string; page: number | null }[] | undefined): MyMarket {
  const m = [...a.marche].sort((x, y) => y.annee - x.annee)[0]!, p = parts?.find((x) => x.annee === m.annee);
  const ratios = SHOWN.flatMap((c) => { const r = a.ratios.find((x) => x.code === c); return r ? [{ code: c, num: r.numerateur, moins: r.moins, den: r.denominateur, coef: Number(r.coef), cible: r.cible, fr: r.fr, ar: r.ar }] : []; });
  return { annee: m.annee, ratios, primes: toNumber(p?.total_dt ?? null), primesUrl: p?.url ?? null, primesPage: p?.page ?? null,
    rows: ratios.map((r) => ({ code: r.code, secteur: toNumber(m.secteur[r.code]?.valeur ?? null), valeurs: a.societes.flatMap((s) => { const v = toNumber(s.exercices.find((e) => e.annee === m.annee)?.ratios[r.code] ?? null); return v === null ? [] : [{ id: s.company_id, v }]; }) })) };
}

export function ratioOf(r: RatioDef, v: Partial<Record<string, number>>): number | null {
  const sum = (ks: string[]) => ks.reduce<number | null>((s, k) => (s === null || v[k] === undefined ? null : s + v[k]!), 0);
  const n = sum(r.num), m = sum(r.moins), d = sum(r.den);
  return n === null || m === null || d === null || d * r.coef <= 0 ? null : (n - m) / (d * r.coef);
}
/** Rang parmi les compagnies publiées (1 = la meilleure position), la vôtre comprise. */
export function rankAmong(row: MarketRow, v: number): { rang: number; sur: number } {
  const down = DOWN.has(row.code);
  return { rang: 1 + row.valeurs.filter((x) => (down ? x.v < v : x.v > v)).length, sur: row.valeurs.length + 1 };
}
