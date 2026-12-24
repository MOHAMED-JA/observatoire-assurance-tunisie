// Détecteur de faux chiffres : chaque nombre d'un texte collé est rapproché des chiffres publiés (FTUSA, CMF, CGA, BCT, INS).
// Règles écrites et testées, sans IA ni envoi : le texte reste dans la page. Trois réponses seulement :
//  - « match »   : un chiffre publié correspond, à l'arrondi du texte près ;
//  - « differs » : le même indicateur, pour la même entité et la même année, est publié avec une autre valeur ;
//  - « unknown » : l'indicateur, l'entité, l'unité ou l'année n'est pas reconnu ou pas publié. Jamais de verdict par défaut.
import { parse, norm, type Kb } from "./assistant";
import { METRICS } from "./assistant-lexicon";

export type Unit = "DT" | "%" | "x" | "n" | "DT_HAB";
/** Chiffre publié : valeur dans l'unité de base (dinars, pour cent, multiple, nombre). */
export interface Fact { m: string; c: number | null; b?: string; y: number; v: number; u: Unit; src: string; url: string; page?: number | null; calc?: boolean }
export type Verdict = "match" | "differs" | "unknown";
export type Why = "metric" | "unit" | "company" | "year" | "none";
export interface Claim {
  /** position du nombre dans le texte d'origine */
  start: number; end: number; raw: string;
  value: number; unit: Unit | null; kind: "value" | "growth" | "rank";
  metric: string | null; company: number | null; branch: string | null; year: number | null; approx: boolean;
  verdict: Verdict; why?: Why; fact?: Fact; /** exercice précédent, pour une évolution */ prev?: Fact;
  /** écart relatif du texte à la valeur publiée, en fraction (valeurs) ou en points (pour cent) */
  gap?: number;
  /** indicateur supposé (primes) : un montant sans indicateur écrit ; ne sert qu'à confirmer, jamais à contredire */
  assumed?: boolean;
}

/** Faits qui ne sont pas dans la base de l'assistant : branches et indicateurs du secteur (FTUSA). */
export type Extra = Fact[];

const DIGIT = /[0-9]/;
/** Chiffres arabes en chiffres latins, position par position (les index restent ceux du texte collé). */
const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/٫/g, ",").replace(/٬/g, " ").replace(/[\u00a0\u202f\u2009]/g, " ").replace(/٪/g, "%");

const NUM = /(?<![\p{L}\d/.,-])[-−+]?\d{1,3}(?:[ .]\d{3})+(?:,\d+)?(?![\d])|(?<![\p{L}\d/])[-−+]?\d+(?:[.,]\d+)?/gu;
const NUM_EN = /(?<![\p{L}\d/.,-])[-−+]?\d{1,3}(?:,\d{3})+(?:\.\d+)?(?![\d])|(?<![\p{L}\d/])[-−+]?\d+(?:[.,]\d+)?/gu;

/** Valeur d'un nombre écrit, et grandeur de son dernier chiffre (« 1,2 » : 0,1). */
export function readNumber(raw: string, en = false): { v: number; step: number } {
  let s = raw.replace(/^[+]/, "").replace(/^[−]/, "-");
  if (en && /^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, "");
  else if (/^-?\d{1,3}([ .]\d{3})+(,\d+)?$/.test(s) && !(/^-?\d{1,3}\.\d{3}$/.test(s) && en)) s = s.replace(/[ .]/g, "").replace(",", ".");
  else s = s.replace(",", ".");
  const dec = s.split(".")[1]?.length ?? 0;
  return { v: Number(s), step: 10 ** -dec };
}

// unité écrite juste après le nombre
const UNITS: [RegExp, Unit, number][] = [
  [/^\s*(%|pour ?cent|percent|per cent|بالمائة|بالمئة|في المائة|في المئة)/i, "%", 1],
  [/^\s*(points?|نقطة|نقاط)(?!\p{L})/iu, "%", 1],
  [/^\s*(milliards?|mrds?|mds?|billions?|bn|مليارات|مليار)(?!\p{L})(\s*(de |d')?(dinars?|dt|tnd|دينار))?/iu, "DT", 1e9],
  [/^\s*(mdt|m\s?dt|mtnd|m\s?tnd|mdinars|millions?|m|م\.?د|مليون|ملايين)(?!\p{L})(\s*(de |d'|of )?(dinars?|dt|tnd|دينار))?/iu, "DT", 1e6],
  [/^\s*(kdt|mille dinars|milliers de dinars|thousand dinars|ألف دينار)(?!\p{L})/iu, "DT", 1e3],
  [/^\s*(dinars?|dt|tnd|دينار|دنانير)(?!\p{L})/iu, "DT", 1],
  [/^\s*(fois|times|x|مرة|مرات)(?!\p{L})/iu, "x", 1],
  [/^\s*(agents?|agences?|agencies|وكيل\p{L}*|وكلاء|وكالة|وكالات)(?!\p{L})/iu, "n", 1],
];
const APPROX = /(environ|pr[eè]s de|quelque|autour de|presque|plus de|plus d'|moins de|d[eé]passe|about|around|nearly|almost|over|more than|less than|some|approximately|حوالي|نحو|قرابة|تقريبا|أكثر من|اكثر من|أقل من|ما يقارب)\s*(les |des |de |d')?$/i;
const UP = /(hausse|augment|progress|croissance|croît|croit|gagn[eé]|bond|grimp|rise|rose|up|increase|grew|growth|gain|ارتفع|ارتفاع|نمو|زياد|تطور|ازداد|صعد)/i;
const DOWN = /(baiss|recul|chut|diminu|repli|perd|fall|fell|drop|declin|down|decrease|انخف|تراجع|هبوط|تقلص)/i;
const LAST_YEAR = /(un an plus t[oô]t|l'ann[eé]e pr[eé]c[eé]dente|l'an dernier|a year earlier|the previous year|the year before|السنة السابقة|السنة الماضية|العام الماضي|سنة من قبل)/i;
const MARKET = /(march[eé]|secteur|assurance tunisienne|assureurs tunisiens|sector|market|industry|القطاع|السوق)/i;
const PENETRATION = /(p[eé]n[eé]tration|penetration|اختراق|% du pib|of gdp|من الناتج)/i;
const DENSITY = /(par habitant|par t[eê]te|per capita|per inhabitant|لكل ساكن|للفرد)/i;
const SHARE_AFTER = /^\s*(%|pour ?cent|percent)\s*(du|de parts? d[eu]|de part|of the|of)\s*(march[eé]|market)|^\s*(%|بالمائة)\s*من السوق/i;
const RANK = /(?:n\s?[°ºo]\s?|numéro |numero |no\. ?|number |#)(\d{1,2}|un|one)(?![\d%])|(?<![\d\p{L}])(\d{1,2})\s?(?:er|ère|ere|e|ème|eme|st|nd|rd|th)(?=\s+(?:rang|place|assureur|compagnie|soci[eé]t[eé]|insurer|position|du march|in the market))|(premier|première|leader|largest insurer|biggest insurer|المرتبة الأولى|الأولى في السوق)/giu;

interface Hit { start: number; end: number; raw: string; v: number; step: number; unit: Unit | null; scale: number; uEnd: number; kind: Claim["kind"]; /** « de … à … » : départ (-1) ou arrivée (1) */ pair?: -1 | 1 }

function numbers(t: string, en: boolean): Hit[] {
  const out: Hit[] = [];
  const ranks: [number, number][] = [];
  for (const m of t.matchAll(RANK)) {
    const w = (m[1] ?? m[2] ?? m[3] ?? "").toLowerCase();
    // « premier » seul (« au premier semestre ») n'est pas un rang
    if (m[3] && !/leader|largest|biggest|الأولى/.test(w) && !/^\s+(assureur|compagnie|rang|place|du march|du secteur)/i.test(t.slice(m.index + m[0].length))) continue;
    const v = /^\d+$/.test(w) ? Number(w) : 1;
    ranks.push([m.index, m.index + m[0].length]);
    out.push({ start: m.index, end: m.index + m[0].length, raw: m[0], v, step: 1, unit: "n", scale: 1, uEnd: m.index + m[0].length, kind: "rank" });
  }
  for (const m of t.matchAll(en ? NUM_EN : NUM)) {
    const start = m.index, end = start + m[0].length;
    if (ranks.some(([a, b]) => start < b && end > a)) continue;
    const rest = t.slice(end);
    const u = UNITS.find(([re]) => re.test(rest));
    const { v, step } = readNumber(m[0], en);
    if (!Number.isFinite(v)) continue;
    if (!u) {
      if (/^(19|20)\d{2}$/.test(m[0])) continue;                                   // une année
      if (/^\s?(er|e|ème|eme|st|nd|rd|th)(?!\p{L})/iu.test(rest)) continue;         // un ordinal
      if (/^\s*(janv|f[eé]v|mars|avr|mai|juin|juil|ao[uû]t|sept|oct|nov|d[eé]c|jan|feb|apr|may|jun|jul|aug|sep|جانفي|فيفري|مارس|أفريل|ماي|جوان|جويلية|أوت|سبتمبر|أكتوبر|نوفمبر|ديسمبر|ans?(?!\p{L})|years?|mois|jours?|days?|سن|أشهر|شهر)/iu.test(rest)) continue; // date ou durée
      if (/(article|art\.|page|p\.|loi|chapitre|section|الفصل|الصفحة|عدد)\s*(n\s?°\s?)?$/i.test(t.slice(Math.max(0, start - 14), start))) continue;
      if (/^[TtQqSs]$/.test(t[start - 1] ?? "")) continue;
    }
    const um = u ? rest.match(u[0])![0].length : 0;
    out.push({ start, end: end + um, raw: t.slice(start, end + um), v, step, unit: u?.[1] ?? null, scale: u?.[2] ?? 1, uEnd: end + um, kind: "value" });
  }
  out.sort((a, b) => a.start - b.start);
  // « de 450 à 483 MDT » : le premier nombre prend l'unité du second
  for (let i = out.length - 2; i >= 0; i--) {
    const a = out[i]!, b = out[i + 1]!;
    if (a.unit === null && b.unit && b.kind === "value" && /^\s*(à|a|et|to|and|إلى|الى|و)\s*$/i.test(t.slice(a.end, b.start))) { a.unit = b.unit; a.scale = b.scale; if (/(?:^|\s)(de|from|من)\s*$/i.test(t.slice(0, a.start))) { a.pair = -1; b.pair = 1; } }
  }
  return out;
}

export const kindOf = (id: string) => METRICS.find((m) => m.id === id)?.kind ?? "sector";

/** Tous les faits connus, regroupés par indicateur. */
export function factIndex(kb: Kb, extra: Extra): Map<string, Fact[]> {
  const out = new Map<string, Fact[]>();
  const add = (f: Fact) => { if (Number.isFinite(f.v)) { const l = out.get(f.m) ?? []; l.push(f); out.set(f.m, l); } };
  for (const f of extra) add(f);
  for (const [cid, ys] of Object.entries(kb.ef)) for (const [y, e] of Object.entries(ys)) {
    for (const [k, v] of Object.entries(e.p)) add({ m: `ef:${k}`, c: Number(cid), y: Number(y), v: Number(v), u: "DT", src: "CMF", url: e.url });
    for (const [k, v] of Object.entries(e.r)) {
      const def = kb.ratios.find((r) => r.code === k);
      if (def) add({ m: `r:${k}`, c: Number(cid), y: Number(y), v: Number(v) * (def.unit === "%" ? 100 : 1), u: def.unit, src: "CMF", url: e.url, calc: true });
    }
  }
  for (const [y, s] of Object.entries(kb.secteur)) for (const [k, v] of Object.entries(s.r)) {
    const def = kb.ratios.find((r) => r.code === k);
    if (def) add({ m: `r:${k}`, c: null, y: Number(y), v: Number(v) * (def.unit === "%" ? 100 : 1), u: def.unit, src: "CMF", url: "", calc: true });
  }
  for (const p of kb.parts) {
    add({ m: "ef:CA", c: null, y: p.annee, v: Number(p.total) * 1e6, u: "DT", src: "CGA", url: p.url });
    add({ m: "hhi", c: null, y: p.annee, v: Number(p.hhi), u: "n", src: "CGA", url: p.url, calc: true });
    add({ m: "count", c: null, y: p.annee, v: p.nb, u: "n", src: "CGA", url: p.url });
    for (const x of p.parts) {
      add({ m: "ef:CA", c: x.id, y: p.annee, v: Number(x.mdt) * 1e6, u: "DT", src: "CGA", url: p.url });
      add({ m: "share", c: x.id, y: p.annee, v: Number(x.pct), u: "%", src: "CGA", url: p.url, calc: true });
    }
  }
  for (const [k, s] of Object.entries(kb.marche)) {
    const [base, br] = k.split(".") as [string, string];
    const m = base === "primes_nettes_marche" ? "ef:CA" : METRICS.find((x) => x.kind === "market" && x.key === base)?.id;
    if (!m) continue;
    for (const [p, v, url] of s.pts) if (/^\d{4}$/.test(p)) add({ m, c: null, ...(br === "total" ? {} : { b: br }), y: Number(p), v: Number(v) * 1e6, u: "DT", src: "CGA", url });
  }
  for (const a of kb.agents) {
    add({ m: "agents", c: null, y: a.annee, v: a.total, u: "n", src: "CGA", url: a.url, page: a.page });
    for (const s of a.societes) if (s.id !== null) add({ m: "agents", c: s.id, y: a.annee, v: s.total, u: "n", src: "CGA", url: a.url, page: a.page });
  }
  for (const r of kb.taux) for (const [d, v] of [...r.serie, [r.date, r.valeur] as const]) add({ m: `rate:${r.code}`, c: null, y: Number(d.slice(0, 4)), v: Number(v), u: r.code.startsWith("FX") ? "DT" : "%", src: r.code.startsWith("IPC") ? "INS" : "BCT", url: r.url });
  return out;
}

const BRANCH_ALIAS: Record<string, string> = { credit: "credit_export" };
const same = (f: Fact, c: number | null, b: string | null) => f.c === c && (BRANCH_ALIAS[f.b ?? ""] ?? f.b ?? null) === (b ? BRANCH_ALIAS[b] ?? b : null);

const CELL = /[^\t|]+/g;
const VALUE = /^[-−+]?[\d  \u202f.,٠-٩٫٬]*[\d٠-٩]\s*(%|٪|mdt|m\s?dt|dt|م\.?د)?$/iu;
const isYear = (s: string) => /^(19|20)\d{2}$/.test(s);
interface Cell { s: string; at: number }
const cellsOf = (line: string, at: number): Cell[] => [...line.matchAll(CELL)].map((m) => ({ s: m[0].trim(), at: at + m.index + m[0].length - m[0].trimStart().length })).filter((c) => c.s);

/** Tableaux (cellules séparées par une tabulation ou « | ») : chaque valeur est relue avec le titre de sa colonne et celui de sa ligne. */
function tables(text: string, one: (phrase: string) => Claim[], hasCompany: (s: string) => boolean): { claims: Claim[]; rest: string } {
  const claims: Claim[] = [], chars = [...Array(text.length)].map((_, i) => text[i]!);
  let head: Cell[] | null = null, title = "", at = 0;
  for (const line of text.split("\n")) {
    const cells = cellsOf(line, at), from = at;
    at += line.length + 1;
    if (cells.length < 2) { head = null; if (line.trim()) title = line.trim(); continue; }
    const values = cells.slice(1).every((c) => VALUE.test(c.s) || /^[-—–/]$|^n\.?[ad]\.?$/i.test(c.s)) && !cells.slice(1).every((c) => isYear(c.s));
    if (!values) { head = cells; }
    // la première case de l'en-tête peut être vide : les colonnes s'alignent alors par la fin
    else if (head && (head.length === cells.length || head.length === cells.length - 1)) {
      const label = cells[0]!.s, shift = head.length - cells.length;
      cells.slice(1).forEach((c, k) => {
        const col = head![k + 1 + shift]!.s, unit = /%|٪/.test(c.s) || /\p{L}/u.test(c.s) ? "" : /(?<!\p{L})(mdt|m\.? ?dt|mtnd|millions?|م\.?د|مليون)(?!\p{L})/iu.test(`${col} ${label} ${title}`) ? " MDT" : /%/.test(col + label) ? " %" : /(?<!\p{L})(dt|dinars?|دينار)(?!\p{L})/iu.test(`${col} ${label} ${title}`) ? " DT" : "";
        const clean = (x: string) => x.replace(/\([^)]*\)/g, " ").replace(/^\s*(parts?|share|الحصة|حصة)\s*(?=\d{4}|$)/i, "part de marché ").trim();
        const known = hasCompany(`${col} ${label}`);
        const rank = /^(rang|rank|الترتيب|المرتبة)/i.test(col);
        const about = `${known ? "" : `${title.replace(/\([^)]*\)|\d+/g, " ")} `}${clean(rank ? col.replace(/^\P{Z}+/u, "") : col)} ${clean(label)}`;
        const got = one(rank ? `${about} est le n° ${c.s}` : `${about} : ${c.s}${unit}`).at(-1);
        if (got) claims.push({ ...got, start: c.at, end: c.at + c.s.length, raw: c.s });
      });
    } else continue;
    for (let i = from; i < from + line.length; i++) chars[i] = " ";
  }
  return { claims, rest: chars.join("") };
}

/** Vérifie chaque nombre d'un texte : d'abord les tableaux, puis les phrases. */
export function checkText(text: string, kb: Kb, index: Map<string, Fact[]>, en = false, now = new Date().getFullYear()): Claim[] {
  if (!/[\t|]/.test(text)) return checkPhrases(text, kb, index, en, now);
  const { claims, rest } = tables(text, (p) => checkPhrases(p, kb, index, en, now), (p) => parse(p, kb, now, en).companies.length > 0);
  return [...claims, ...checkPhrases(rest, kb, index, en, now)].sort((a, b) => a.start - b.start);
}

function checkPhrases(text: string, kb: Kb, index: Map<string, Fact[]>, en: boolean, now: number): Claim[] {
  const t = latin(text), out: Claim[] = [];
  // phrases : point suivi d'un blanc, retour à la ligne, point-virgule (« 1.234 » et « M. » ne coupent pas un nombre)
  const cuts = [0, ...[...t.matchAll(/[!?؟;؛\n]+|\.(?=\s|$)/g)].map((m) => m.index + m[0].length), t.length];
  let company: number | null | undefined, metric: string | null = null, branch: string | null = null, year: number | null = null;
  for (let s = 0; s + 1 < cuts.length; s++) {
    const from = cuts[s]!, phrase = t.slice(from, cuts[s + 1]);
    const hits = DIGIT.test(phrase) || /premier|leader|num[eé]ro|largest|biggest|number|الأولى/i.test(phrase) ? numbers(phrase, en) : [];
    const whole = parse(phrase, kb, now, en);
    if (!hits.length) {
      if (whole.companies.length === 1) { company = whole.companies[0]!.id; metric = null; branch = null; } else if (!whole.companies.length && MARKET.test(phrase)) { company = null; metric = null; branch = null; }
      if (whole.years.length === 1) year = whole.years[0]!;
      continue;
    }
    const only = whole.years.length === 1 ? whole.years[0]! : null;   // une seule année dans la phrase : elle vaut pour tous ses chiffres
    if (only) year = only;
    hits.forEach((h, i) => {
      const before = phrase.slice(i ? hits[i - 1]!.uEnd : 0, h.start), after = phrase.slice(h.uEnd, hits[i + 1]?.start ?? phrase.length);
      const pb = parse(before, kb, now, en), pa = parse(after, kb, now, en);
      // ce qui suit immédiatement (« 483 MDT de primes ») l'emporte sur ce qui précède
      const glued = /^\s*(de|d'|des|du|of|in|من)\s?/i.test(after);
      // entre deux nombres, ce qui suit une virgule ou un « et » appartient au nombre suivant
      const tail = after.split(/,|\set\s|\sand\s|\scontre\s|\sو/)[0]!, pt = tail === after ? pa : parse(tail, kb, now, en);
      const comp = pb.companies.at(-1) ?? (glued || i === hits.length - 1 || !pb.companies.length ? pt.companies[0] : undefined);
      if (comp) { if (comp.id !== company) { metric = null; branch = null; } company = comp.id; }
      else if (MARKET.test(before.replace(/^\s*(du|of the) (march[eé]|market)|parts? (de|du) march[eé]|market share|حصة السوق|حصة من السوق/gi, "")) && !pb.companies.length) { if (company !== null) { metric = null; branch = null; } company = null; }
      else if (company === undefined && whole.companies.length === 1) company = whole.companies[0]!.id;
      const span = whole.years.length === 2 ? [Math.min(...whole.years), Math.max(...whole.years)] : null;
      const useful = (x: typeof pa) => (x.metric && !/list|info|count/.test(x.metric.kind) ? x.metric.id : undefined);
      let m: string | null = (glued ? useful(pt) ?? useful(pb) : useful(pb) ?? useful(pt)) ?? metric;
      const near = `${before} ${tail}`;
      if (PENETRATION.test(near)) m = "penetration";
      else if (DENSITY.test(near)) m = "density";
      else if (h.unit === "%" && SHARE_AFTER.test(phrase.slice(h.end - (h.raw.length - h.raw.search(/[%\p{L}]/u))))) m = "share";
      if (!m && h.unit === "n" && h.kind === "value") m = "agents";
      const b = (glued ? pt.branch ?? pb.branch : pb.branch ?? pt.branch)?.id ?? (useful(pb) || useful(pt) || comp ? null : branch);
      let kind = h.kind;
      if (kind === "rank") m = "share";
      const cue = before.slice(-60) + (/^\s*(de |d'|of )?(hausse|baisse|croissance|recul|plus|moins|growth|increase|decline)/i.test(after) ? after.slice(0, 24) : "");
      const up = UP.test(cue), down = DOWN.test(cue);
      const pctMetric = m !== null && /^(r:|share|penetration|rate:(?!FX))/.test(m);
      if (kind === "value" && h.unit === "%" && (up || down || /^[+−-]/.test(h.raw)) && !(pctMetric && !/^[+−-]/.test(h.raw) && useful(pb))) { kind = "growth"; if (m && /^(share|r:croissance)$/.test(m)) m = "ef:CA"; }
      if (m === "share" && kind === "value" && h.unit === "DT") m = null;   // « n° 2 avec 350 MDT » : un montant n'est pas une part
      const assumed = !m && (h.unit === "DT" ? h.scale >= 1e6 : kind === "growth");
      if (assumed) m = "ef:CA";
      let y = pt.years[0] ?? (pb.years.length ? pb.years.at(-1)! : only ?? year);
      if (LAST_YEAR.test(tail) && y !== null) y -= pt.years.length ? 0 : 1;
      if (pt.years[0] && i === hits.length - 1) year = pt.years[0];
      if (h.pair && span) y = h.pair < 0 ? span[0]! : span[1]!;
      else if (h.pair === -1 && !pt.years.length && y !== null) y -= 1;
      const at = from + h.start;
      const v = Math.abs(h.v) * (kind === "growth" ? (down || /^[−-]/.test(h.raw) ? -1 : 1) : Math.sign(h.v) || 1) * h.scale;
      const c: Claim = { start: at, end: from + h.end, raw: text.slice(at, from + h.end), value: v, unit: h.unit, kind, metric: m, company: company ?? null, branch: b, year: y, approx: APPROX.test(before), verdict: "unknown", ...(assumed ? { assumed } : {}) };
      judge(c, h.step * h.scale, company === undefined, index);
      if (assumed && c.verdict !== "match") { c.verdict = "unknown"; c.why = "metric"; c.metric = null; delete c.fact; delete c.prev; delete c.gap; }
      out.push(c);
      if (c.metric) metric = c.metric;
      branch = b;
    });
  }
  return out;
}

function judge(c: Claim, step: number, noEntity: boolean, index: Map<string, Fact[]>): void {
  const no = (why: Why) => { c.verdict = "unknown"; c.why = why; };
  if (!c.metric) return no("metric");
  if (noEntity && !/^(rate:|hhi|penetration|density|agents|count)/.test(c.metric) && !c.branch) return no("company");
  const all = (index.get(c.metric) ?? []).filter((f) => same(f, /^(rate:|penetration|density|hhi)/.test(c.metric!) ? null : c.company, /^(ef:CA|m:)/.test(c.metric!) ? c.branch : null));
  if (!all.length) return no("none");
  const last = Math.max(...all.map((f) => f.y));
  if (c.kind === "rank") {
    const y = c.year ?? last;
    // classement par les primes, dans le tableau FTUSA de l'année, sinon celui du CGA
    const all = (index.get("ef:CA") ?? []).filter((f) => f.y === y && f.c !== null && !f.b && f.src !== "CMF");
    const table = all.some((f) => f.src === "FTUSA" && f.c === c.company) ? all.filter((f) => f.src === "FTUSA") : all.filter((f) => f.src === "CGA");
    const mine = table.find((f) => f.c === c.company);
    if (!mine) return no("year");
    const rank = 1 + table.filter((f) => f.v > mine.v).length;
    c.fact = { ...mine, m: "rank", v: rank, u: "n" }; c.gap = c.value - rank; c.verdict = rank === c.value ? "match" : "differs";
    return;
  }
  if (c.kind === "growth") {
    const y = c.year ?? last;
    const pairs = all.filter((f) => f.y === y).flatMap((f) => { const p = all.find((q) => q.y === y - 1 && q.src === f.src); return p && p.v > 0 ? [{ f, p, g: f.u === "%" ? f.v - p.v : (f.v / p.v - 1) * 100 }] : []; });
    if (!pairs.length) return no("year");
    const best = pairs.sort((a, b) => Math.abs(a.g - c.value) - Math.abs(b.g - c.value))[0]!;
    c.fact = best.f; c.prev = best.p; c.gap = c.value - best.g;
    c.verdict = Math.abs(c.gap) <= Math.max(step / 2, c.approx ? 1 : 0.1) + 1e-9 ? "match" : "differs";
    return;
  }
  const u = c.unit ?? (all[0]!.u === "n" || all[0]!.u === "x" ? all[0]!.u : null);
  const fits = all.filter((f) => f.u === u || (f.u === "DT_HAB" && u === "DT") || (c.metric!.startsWith("rate:FX") && u === null));
  if (!u && !fits.length) return no("unit");
  if (!fits.length) return no("unit");
  const off = (f: Fact) => Math.abs(f.v - c.value);
  // juste à l'arrondi près (483 pour 482,76), ou simplement tronqué (482)
  const near = (f: Fact) => off(f) <= Math.max(step / 2, Math.abs(f.v) * (c.approx ? 0.05 : 0.001)) * 1.000001 || (f.v >= c.value && f.v - c.value < step);
  const nearest = (l: Fact[]) => [...l].sort((a, b) => off(a) - off(b))[0]!;
  const pick = c.year !== null ? fits.filter((f) => f.y === c.year) : fits.filter((f) => f.y === last);
  if (!pick.length) return no("year");
  // un taux sans date est comparé au dernier publié, jamais à une valeur dépassée
  if (c.year === null && c.metric.startsWith("rate:")) pick.splice(0, pick.length, pick.at(-1)!);
  const paged = pick.filter((x) => x.page && near(x));               // à valeur égale, la source qui donne la page
  let f = nearest(paged.length ? paged : pick);
  // sans année écrite, un chiffre d'un exercice antérieur est confirmé pour cet exercice
  if (c.year === null && !near(f) && !c.metric.startsWith("rate:")) { const o = nearest(fits); if (near(o)) f = o; }
  c.fact = f;
  c.gap = f.u === "%" ? c.value - f.v : f.v ? c.value / f.v - 1 : 0;
  c.verdict = near(f) ? "match" : "differs";
}

/** Faits FTUSA absents de la base de l'assistant (primes exactes, branches par compagnie, pénétration, densité). */
export function sectorFacts(sec: { parts: { annee: number; total_dt: string | null; url: string; page: number | null; societes: { company_id: number | null; primes_dt: string | null; part_pct: string | null }[] }[]; penetration: { annee: number; valeur: string; url: string; page: number | null }[]; primes_par_habitant: { annee: number; valeur: string; url: string; page: number | null }[]; branches?: { annees: { annee: number; url: string; page: number | null; total: Record<string, string | null>; societes: { company_id: number | null; valeurs: Record<string, string | null> }[] }[] } | null } | undefined, since: number): Extra {
  if (!sec) return [];
  const out: Extra = [], n = (v: string | null | undefined) => (v === null || v === undefined || v === "" ? NaN : Number(v));
  const push = (f: Fact) => { if (Number.isFinite(f.v)) out.push(f); };
  for (const y of sec.parts.filter((p) => p.annee >= since)) {
    const at = { y: y.annee, src: "FTUSA", url: y.url, page: y.page };
    push({ m: "ef:CA", c: null, v: n(y.total_dt), u: "DT", ...at });
    for (const s of y.societes) if (s.company_id !== null) { push({ m: "ef:CA", c: s.company_id, v: n(s.primes_dt), u: "DT", ...at }); push({ m: "share", c: s.company_id, v: n(s.part_pct), u: "%", ...at }); }
  }
  for (const p of sec.penetration) push({ m: "penetration", c: null, y: p.annee, v: n(p.valeur), u: "%", src: "FTUSA", url: p.url, page: p.page });
  for (const p of sec.primes_par_habitant) push({ m: "density", c: null, y: p.annee, v: n(p.valeur), u: "DT_HAB", src: "FTUSA", url: p.url, page: p.page });
  for (const y of (sec.branches?.annees ?? []).filter((a) => a.annee >= since)) {
    const at = { y: y.annee, src: "FTUSA", url: y.url, page: y.page };
    for (const [b, v] of Object.entries(y.total)) if (b !== "total_directes") push({ m: "ef:CA", c: null, b, v: n(v), u: "DT", ...at });
    for (const s of y.societes) if (s.company_id !== null) for (const [b, v] of Object.entries(s.valeurs)) if (b !== "total_directes") push({ m: "ef:CA", c: s.company_id, b, v: n(v), u: "DT", ...at });
  }
  return out;
}

export const countVerdicts = (c: Claim[]) => ({ match: c.filter((x) => x.verdict === "match").length, differs: c.filter((x) => x.verdict === "differs").length, unknown: c.filter((x) => x.verdict === "unknown").length });
export { norm };
