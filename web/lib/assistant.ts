// Assistant de questions FR / AR, sans IA ni service payant. La phrase est normalisée puis analysée :
// sociétés, gouvernorat, indicateur, branche, années, trimestre et intention (valeur, classement, comparaison,
// évolution, définition…) sont reconnus avec une tolérance aux fautes de frappe, aux synonymes et aux préfixes
// arabes collés. La réponse est calculée sur les données publiées, toujours avec sa source ; une question
// sans réponse dans les données n'en reçoit jamais d'inventée (elle est renvoyée vers la recherche dans les rapports).
import { BRANCHES, BRANCHES_EN, METRICS, METRICS_EN, STOPWORDS, WORDS, WORDS_EN, type MetricDef } from "./assistant-lexicon";
import type { Kb, KbCompany } from "./assistant-kb";
import { BOURSE_EN, DEFINITION_EN, POSTE_EN, RATIO_EN, TAUX_EN, governorateLabel, trLabel } from "./data-labels";
import { fmtDate, fmtNumber, fmtTarget, type Locale } from "./format";

export type { Kb, KbCompany } from "./assistant-kb";
export interface KbSource { url: string; label: string; page?: number | null }
export interface Ctx { companies: number[]; metric?: string; branch?: string; years: number[]; quarter?: number; gouv?: string; /** question posée, reprise par « et la COMAR ? » */ q?: string }
export interface Answer {
  ok: boolean;
  text: string;
  /** lignes de détail (classement, série) */
  list?: string[];
  table?: { head: string[]; rows: string[][] };
  sources: KbSource[];
  /** page du site où voir le détail (chemin après la langue) */
  page?: string;
  suggestions?: string[];
  /** contexte à repasser à la question suivante (« et en 2023 ? ») */
  ctx?: Ctx;
  /** mots à chercher dans les rapports quand les données ne répondent pas */
  search?: string[];
}

// ————————————————————————————————————————— texte

/** Texte comparable : sans accents ni voyelles arabes, alef / ta marbouta / alif maqsura unifiés, chiffres latins. */
export function norm(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ًͯ-ٰٟ]/g, "")
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ـ/g, "").replace(/œ/g, "oe")
    .toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, " ").trim();
}
const isAr = (t: string) => /[؀-ۿ]/.test(t);
/** Mot arabe sans conjonction ni article ou préposition collés (والأقساط → اقساط, لستار → ستار). */
function arStem(t: string): string {
  if (!isAr(t)) return t;
  let s = t;
  if (/^[وف]/.test(s) && s.length > 4) s = s.slice(1);
  for (const p of ["بال", "لل", "وال", "فال", "كال", "ال", "ل", "ب", "ك"]) {
    if (s.startsWith(p) && s.length - p.length >= 3) { s = s.slice(p.length); break; }
  }
  return s;
}
/** Formes possibles d'un mot arabe tapé : tel quel, sans conjonction, sans préposition ou article collés. */
function arVariants(t: string): string[] {
  if (!isAr(t)) return [t];
  const out = new Set([t, arStem(t)]);
  const base = /^[وف]/.test(t) && t.length > 4 ? [t, t.slice(1)] : [t];
  for (const b of base) {
    out.add(b);
    for (const p of ["بال", "لل", "ال", "ل", "ب", "ك"]) if (b.startsWith(p) && b.length - p.length >= 3) out.add(b.slice(p.length));
  }
  return [...out];
}
const singular = (t: string) => (t.length > 4 ? t.replace(/(s|x)$/, "") : t);

/** Distance d'édition avec transpositions (s'arrête dès que la limite est dépassée). */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, d[i - 2]![j - 2]! + 1);
      d[i]![j] = v;
      rowMin = Math.min(rowMin, v);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length]![b.length]!;
}

/** Mots courants bien écrits : jamais pris pour une faute de frappe (« combien » n'est pas « combiné », « argent » n'est pas « agent »). */
const COMMON = new Set(("combien combine argent agence urgent nouvelles nouvelle premier premiere derniere dernieres prime primes comment compte comptes contre centre entre encore ensemble argents gens gentil parler parle parti partie parties prix pris "
  + "marque marques marcher marchent accord annee annees assuree assures assurees assurer service services produits produit situation question questions raison raisons grande grandes petite petites probleme problemes directeur "
  + "company companies count country common could would should people price prices market matter better between money moment month months").split(" "));

/** Le mot tapé `a` correspond-il au mot du lexique `b` ? 2 = exact, 1 = approché, 0 = non. */
export function wordMatch(a: string, b: string, fuzzy = true): 0 | 1 | 2 {
  if (a === b) return 2;
  if (/\d/.test(a) || /\d/.test(b)) return 0;
  const sa = arStem(a), sb = arStem(b);
  if (sa === sb || singular(sa) === singular(sb)) return 2;
  if (isAr(a) && arVariants(a).some((v) => v === b || v === sb || arVariants(b).includes(v))) return 2;
  if (!fuzzy || sb.length <= 3 || sa.length <= 3 || COMMON.has(a)) return 0;
  if (sa[0] !== sb[0]) return 0;
  // début de mot (« renta » → rentabilité, « primess » → primes)
  if (sa.length >= 5 && sb.length >= 5 && (sb.startsWith(sa) ? sb.length - sa.length <= 6 : sa.startsWith(sb) && sa.length - sb.length <= 3)) return 1;
  if (sb.length === 4) return 0;
  return editDistance(sa, sb, sb.length >= 8 ? 2 : 1) <= (sb.length >= 8 ? 2 : 1) ? 1 : 0;
}

/** Base de l'assistant avec les libellés et définitions en anglais (le champ « fr » porte alors le libellé affiché). */
const kbEn = new WeakMap<Kb, Kb>();
function englishKb(kb: Kb): Kb {
  const known = kbEn.get(kb);
  if (known) return known;
  const map = <T extends { fr: string; ar: string }>(o: Record<string, T>, f: (code: string, x: T) => Partial<T>) =>
    Object.fromEntries(Object.entries(o).map(([k, x]) => [k, { ...x, ...f(k, x) }])) as Record<string, T>;
  const lab = (x: { fr: string; ar: string }) => trLabel(x, "en");
  const def = (code: string, d: string) => DEFINITION_EN[code.split(".")[0]!] ?? d;
  const out: Kb = {
    ...kb,
    postes: map(kb.postes, (k, x) => ({ fr: POSTE_EN[k]?.[0] ?? x.fr, def: POSTE_EN[k]?.[1] ?? x.def })),
    ratios: kb.ratios.map((r) => ({ ...r, fr: RATIO_EN[r.code] ?? r.fr, cible: fmtTarget(r.cible, "en") })),
    cmf: { ...kb.cmf, ind: map(kb.cmf.ind, (k, x) => ({ fr: lab(x).replace(/ – Total$/, ""), def: def(k, x.def) })) },
    marche: map(kb.marche, (k, x) => ({ fr: lab(x).replace(/ – Total$/, ""), def: def(k, x.def) })),
    agents: kb.agents.map((a) => ({ ...a, gouv: a.gouv.map((g) => ({ ...g, fr: governorateLabel({ code: g.code, nom_fr: g.fr, nom_ar: g.ar }, "en") })) })),
    taux: kb.taux.map((t) => ({ ...t, fr: TAUX_EN[t.code] ?? t.fr, def: DEFINITION_EN[t.code] ?? t.def })),
    bourseItems: map(kb.bourseItems, (k, x) => ({ fr: BOURSE_EN[k] ?? x.fr })),
  };
  kbEn.set(kb, out);
  return out;
}
/** Usages anglais : « 12.3% », « Source: », « Q2 2026 ». */
const tidyEnText = (s: string) => s.replace(/(\d{4})-T([1-4])/g, "Q$2 $1").replace(/\bT([1-4]) (\d{4})/g, "Q$1 $2").replace(/[ \u00a0\u202f]+([:;%])/g, "$1");
function tidyEn<T extends Omit<Answer, "ctx">>(a: T): T {
  return { ...a, text: tidyEnText(a.text), list: a.list?.map(tidyEnText),
    table: a.table && { head: a.table.head.map(tidyEnText), rows: a.table.rows.map((r) => r.map(tidyEnText)) },
    sources: a.sources.map((s) => ({ ...s, label: tidyEnText(s.label) })) };
}
/** Minuscule initiale dans une phrase, sauf pour un sigle. */
const lower = (s: string) => (/^[A-Z]{2}/.test(s) ? s : s.charAt(0).toLowerCase() + s.slice(1));

interface Hit { at: number[]; score: number }
const STOP_IN_PHRASE = new Set(["de", "du", "des", "d", "la", "le", "les", "l", "a", "au", "en", "et", "sur", "par", "pour", "of", "the", "for"]);

/** Cherche une expression dans les mots (non consommés), en tolérant un mot intercalé et les mots vides. */
export function findPhrase(tokens: string[], used: boolean[], phrase: string[], fuzzy = true): Hit | null {
  let best: Hit | null = null;
  for (let i = 0; i < tokens.length; i++) {
    if (used[i]) continue;
    const m0 = wordMatch(tokens[i]!, phrase[0]!, fuzzy);
    if (!m0) continue;
    const at = [i];
    let score: number = m0, k = 1, pos = i + 1, gaps = 0;
    while (k < phrase.length) {
      const want = phrase[k]!;
      if (pos < tokens.length && !used[pos]) {
        const m = wordMatch(tokens[pos]!, want, fuzzy);
        if (m) { at.push(pos); score += m; k++; pos++; continue; }
      }
      if (STOP_IN_PHRASE.has(want)) { k++; continue; }
      if (pos < tokens.length && (STOP_IN_PHRASE.has(tokens[pos]!) || STOPWORDS.has(tokens[pos]!)) && !used[pos]) { pos++; continue; }
      if (gaps < 1 && pos < tokens.length) { gaps++; pos++; continue; }
      break;
    }
    if (k < phrase.length) continue;
    if (!best || score > best.score) best = { at, score };
  }
  return best;
}
const split = (s: string) => norm(s).split(" ").filter(Boolean);
const phraseCache = new Map<string, string[]>();
const toks = (p: string) => { let t = phraseCache.get(p); if (!t) { t = split(p); phraseCache.set(p, t); } return t; };
const hasWord = (tokens: string[], used: boolean[], list: string[]) => list.some((p) => findPhrase(tokens, used, toks(p), toks(p).length > 1 || toks(p)[0]!.length > 5));

// ————————————————————————————————————————— entités

/** Mots courants qui ne doivent pas être pris, par approximation, pour un nom de société. */
const NOT_A_COMPANY = new Set(["takaful", "takafoul", "islamique", "reassurance", "reassureur", "vie", "tunisie", "tunis", "tunisia", "compare", "insurance", "assurance", "assureur", "carte", "تكافل", "التكافل"]);
const GENERIC = new Set(["assurances", "assurance", "assurence", "tunisienne", "tunisien", "societe", "ste", "compagnie", "generale", "insurance", "company", "companies", "the", "sa", "de", "d", "et", "l", "la", "le", "des", "du", "ex", "التامين", "للتامين", "شركه", "التونسيه"]);

/** Sociétés citées, de gauche à droite (la clé la plus longue d'abord : « maghrebia vie » avant « maghrebia »). */
export function findCompanies(tokens: string[], used: boolean[], companies: KbCompany[]): KbCompany[] {
  const cands: { c: KbCompany; at: number[]; len: number }[] = [];
  for (const c of companies) {
    for (const k of c.keys) {
      const kt = split(k).filter((t) => !GENERIC.has(t));
      if (!kt.length || (kt.length === 1 && kt[0]!.length < 2)) continue;
      const hit = findPhrase(tokens, used, kt, kt.every((t) => t.length >= 5));
      if (!hit || hit.at.length !== kt.length) continue;
      if (hit.score < 2 * kt.length && hit.at.some((i) => NOT_A_COMPANY.has(tokens[i]!))) continue;
      // « carte des agents », « la carte » : le mot n'est pas la société CARTE
      if (c.cle === "CARTE" && /^(des|du|de|d|interactive|geographique)$/.test(tokens[hit.at[0]! + 1] ?? "")) continue;
      cands.push({ c, at: hit.at, len: kt.join(" ").length + hit.score });
    }
  }
  cands.sort((a, b) => b.len - a.len);
  const out: { c: KbCompany; pos: number }[] = [];
  for (const x of cands) {
    if (x.at.some((i) => used[i]) || out.some((o) => o.c.id === x.c.id)) continue;
    x.at.forEach((i) => (used[i] = true));
    out.push({ c: x.c, pos: x.at[0]! });
  }
  return out.sort((a, b) => a.pos - b.pos).map((o) => o.c);
}
/** Une seule société dans une question (texte libre). */
export function findCompany(q: string, companies: KbCompany[]): KbCompany | undefined {
  const t = split(q);
  return findCompanies(t, t.map(() => false), companies)[0];
}

const ORD: Record<string, number> = { premier: 1, "1er": 1, "1e": 1, "1ere": 1, deuxieme: 2, second: 2, "2e": 2, "2eme": 2, troisieme: 3, "3e": 3, "3eme": 3, quatrieme: 4, first: 1, "1st": 1, "2nd": 2, third: 3, "3rd": 3, fourth: 4, "4th": 4, last: 4, "4e": 4, "4eme": 4, dernier: 4, الاول: 1, الثاني: 2, الثالث: 3, الرابع: 4, الاخير: 4 };

function findQuarter(tokens: string[], used: boolean[]): number | undefined {
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    const m = /^[tq]([1-4])$/.exec(t);
    if (m) { used[i] = true; return Number(m[1]); }
    if (/^(trimestre|trimestres|trim|trimestriel|trimestriels|quarter|quarters|quarterly|الثلاثي|ثلاثي|الربع)$/.test(t)) {
      used[i] = true;
      const prev = tokens[i - 1], next = tokens[i + 1];
      for (const [wd, j] of [[prev, i - 1], [next, i + 1]] as const) {
        if (!wd) continue;
        const q = ORD[wd] ?? (/^[1-4]$/.test(wd) ? Number(wd) : undefined);
        if (q) { used[j] = true; return q; }
      }
      return 0; // trimestre sans numéro : le dernier publié
    }
  }
  return undefined;
}

function findYears(tokens: string[], used: boolean[], now: number): { years: number[]; from?: number; last?: number } {
  const years: number[] = [];
  tokens.forEach((t, i) => { if (/^(19[89]\d|20\d\d)$/.test(t)) { years.push(Number(t)); used[i] = true; } });
  const q = ` ${tokens.join(" ")} `;
  let from: number | undefined, last: number | undefined;
  if (years.length === 1 && / (depuis|partir|since|from|منذ|من) (19[89]\d|20\d\d) /.test(q)) from = years[0];
  const lastN = / (\d{1,2}|deux|trois|quatre|cinq|six|dix) (dernieres|derniers) (annees|ans|exercices) |(dernieres|derniers) (\d{1,2}) (annees|ans)| اخر (\d{1,2}) (سنوات|سنه|اعوام)/.exec(q);
  if (!lastN) {
    const m = / last (\d{1,2}|two|three|four|five|six|ten) years /.exec(q) ?? / (?:sur|over|على) (\d{1,2}) (?:ans|annees|years|سنوات) /.exec(q);
    if (m) last = ({ two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10 } as Record<string, number>)[m[1]!] ?? Number(m[1]);
  } else {
    const wd = lastN[1] ?? lastN[5] ?? lastN[7] ?? "5";
    last = ({ deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, dix: 10 } as Record<string, number>)[wd] ?? Number(wd);
  }
  if (!years.length && / (l an dernier|l annee derniere|annee derniere|l annee passee|annee passee|l an passe|last year|العام الماضي|السنه الماضيه|العام المنقضي) /.test(q)) years.push(now - 1);
  return { years, from, last };
}

export interface Parsed {
  tokens: string[]; companies: KbCompany[]; gouv?: { code: string; fr: string; ar: string }; metric?: MetricDef; branch?: (typeof BRANCHES)[number];
  years: number[]; from?: number; last?: number; quarter?: number; semester: boolean;
  w: Record<keyof typeof WORDS, boolean>; free: string[];
}

function findMetric(tokens: string[], used: boolean[], en: boolean, named: boolean): MetricDef | undefined {
  let best: { m: MetricDef; hit: Hit; n: number } | undefined;
  for (const m of METRICS) {
    for (const p of en ? [...(METRICS_EN[m.id] ?? []), ...m.phrases] : m.phrases) {
      const pt = toks(p);
      const hit = findPhrase(tokens, used, pt, pt.length > 1 || pt[0]!.length >= 5);
      if (!hit) continue;
      // « les primes de la compagnie STAR » ne demande pas la liste des compagnies : aucun mot utile entre les mots trouvés
      if (/^(list|count)$/.test(m.kind) && (named || tokens.slice(hit.at[0], hit.at.at(-1)).some((t, k) => !hit.at.includes(hit.at[0]! + k) && !STOPWORDS.has(t) && !STOP_IN_PHRASE.has(t)))) continue;
      const n = hit.at.length;
      if (!best || n > best.n || (n === best.n && hit.score > best.hit.score)) best = { m, hit, n };
    }
  }
  if (!best) {
    // « CA de STAR » : chiffre d'affaires, sauf « ça veut dire », « ça marche »…
    const i = tokens.findIndex((t, j) => t === "ca" && !used[j] && !/^(veut|marche|va|fait|change)$/.test(tokens[j + 1] ?? ""));
    if (i >= 0) { used[i] = true; return METRICS.find((m) => m.id === "ef:CA"); }
    return undefined;
  }
  best.hit.at.forEach((i) => (used[i] = true));
  return best.m;
}

export function parse(question: string, kb: Kb, now: number, en = false): Parsed {
  const tokens = split(question);
  const used = tokens.map(() => false);
  const quarter = findQuarter(tokens, used);
  const { years, from, last } = findYears(tokens, used, now);
  const semester = hasWord(tokens, [...used], en ? [...WORDS_EN.semester!, ...WORDS.semester] : WORDS.semester);
  const companies = findCompanies(tokens, used, kb.companies);
  // gouvernorat (noms de la dernière liste des agents) ; « تونس » seul désigne le pays
  let gouv: Parsed["gouv"];
  const gUsed = used.map((u, i) => u || /^(tunisie|tunisien|tunisienne|tunisiens)$/.test(tokens[i]!));
  for (const g of kb.agents[0]?.gouv ?? []) {
    for (const nm of [g.fr, g.ar]) {
      const nt = split(nm).filter((t) => !/^(le|la|el|de)$/.test(t));
      if (!nt.length || (nm === g.ar && g.code === "TN-11" && !/ولايه تونس|تونس العاصمه/.test(tokens.join(" ")))) continue;
      const hit = findPhrase(tokens, gUsed, nt, nt.every((t) => t.length >= 6));
      if (hit && hit.at.length === nt.length) { hit.at.forEach((i) => (used[i] = true)); gouv = { code: g.code, fr: g.fr, ar: g.ar }; break; }
    }
    if (gouv) break;
  }
  const metric = findMetric(tokens, used, en, companies.length > 0);
  let branch: Parsed["branch"];
  for (const b of BRANCHES) {
    const hitP = (en ? [...(BRANCHES_EN[b.id] ?? []), ...b.phrases] : b.phrases).map((p) => findPhrase(tokens, used, toks(p), toks(p).length > 1 || toks(p)[0]!.length >= 6)).find(Boolean);
    if (hitP) { hitP.at.forEach((i) => (used[i] = true)); branch = b; break; }
  }
  const w = Object.fromEntries(Object.entries(WORDS).map(([k, list]) => [k, hasWord(tokens, used, en ? [...(WORDS_EN[k as keyof typeof WORDS] ?? []), ...list] : list)])) as Parsed["w"];
  const free = tokens.filter((t, i) => !used[i] && !STOPWORDS.has(t) && t.length >= 3 && !/^\d+$/.test(t));
  return { tokens, companies, gouv, metric, branch, years, from, last, quarter, semester, w, free };
}

// ————————————————————————————————————————— réponse

const LOWER_BETTER = new Set(["sp", "frais", "combine", "pt_cp", "rotation_cp"]);
const EF_TO_CMF: Record<string, string> = { CA: "primes_emises", CS: "charges_sinistres", PA: "primes_acquises", RPLAC: "produits_placements" };
const EF_TO_SEM: Record<string, string> = { CA: "primes_emises", RN: "resultat_net", RT: "resultat_technique", CP: "fonds_propres", TA: "total_bilan" };
const SEM_LABEL: Record<string, [string, string, string]> = {
  primes_emises: ["Primes émises", "الأقساط الصادرة", "Written premiums"], resultat_net: ["Résultat net", "النتيجة الصافية", "Net result"], resultat_technique: ["Résultat technique", "النتيجة الفنية", "Technical result"],
  fonds_propres: ["Capitaux propres", "الأموال الذاتية", "Equity"], total_bilan: ["Total du bilan", "مجموع الموازنة", "Total assets"],
};

export function answer(question: string, kb0: Kb, locale: Locale, prev?: Ctx, now = new Date().getFullYear()): Answer {
  const kb = locale === "en" ? englishKb(kb0) : kb0;
  const ar = locale === "ar", en = locale === "en";
  const L = (fr: string, a: string, e = fr) => (ar ? a : en ? e : fr);
  const n = (v: number, d = 1) => fmtNumber(v, locale, d) ?? String(v);
  const mdt = L("MDT", "م.د", "m TND");
  const money = (dt: number) => `${n(dt / 1e6, Math.abs(dt) < 1e7 ? 2 : 1)} ${mdt}`;
  const pct = (f: number, d = 1) => `${n(f * 100, d)} %`;
  const signed = (f: number) => `${f >= 0 ? "+" : "−"}${n(Math.abs(f) * 100)} %`;
  const ord = (r: number) => (en ? `${r}${r % 10 === 1 && r !== 11 ? "st" : r % 10 === 2 && r !== 12 ? "nd" : r % 10 === 3 && r !== 13 ? "rd" : "th"}` : r === 1 ? "1er" : `${r}e`);
  const name = (id: number | null | undefined) => kb.companies.find((c) => c.id === id)?.nom ?? String(id);
  const efSrc = (url: string, y: number | string): KbSource => ({ url, label: L(`CMF – états financiers ${y}`, `هيئة السوق المالية – القوائم المالية ${y}`, `CMF: financial statements ${y}`) });

  const p = parse(question, kb, now, en);
  // ——— suivi de conversation : « et en 2023 ? », « et la STAR ? », « et son ROE ? »
  // suite explicite (« et… », « و… ») ou question qui ne précise qu'une année, un trimestre, une branche ou un gouvernorat
  const starter = /^(what|how) about /.test(p.tokens.join(" ")) || /^(et|ou|pour|meme|aussi|و|وفي|ونفس|وماذا|and|w)$/.test(p.tokens[0] ?? "");
  const fresh = p.w.compare || p.w.define || p.w.help || (p.companies.length > 0 && !!p.metric);
  const follow = !!prev && !fresh && (starter || (!p.companies.length && !p.metric && p.free.length <= 2));
  let companies = p.companies;
  let metric = p.metric;
  let years = p.years;
  let branch = p.branch;
  let gouv = p.gouv;
  let quarter = p.quarter;
  const anyNew = !!(p.companies.length || p.metric || p.years.length || p.branch || p.gouv || p.quarter !== undefined);
  if (follow && prev && anyNew) {
    if (!metric && prev.metric && !(gouv && !p.companies.length && prev.metric !== "agents")) metric = METRICS.find((m) => m.id === prev.metric);
    const rankAsk = p.w.rankHigh || p.w.rankLow;
    if (!companies.length && !gouv && !rankAsk && prev.companies.length && !/rate|count|list|hhi/.test(p.metric?.kind ?? "")) {
      companies = prev.companies.map((id) => kb.companies.find((c) => c.id === id)).filter((c): c is KbCompany => !!c);
    }
    if (!years.length && !p.from && !p.last) years = prev.years;
    if (!branch && prev.branch) branch = BRANCHES.find((b) => b.id === prev.branch);
    if (!gouv && prev.gouv && metric?.kind === "agents" && !companies.length) {
      const g = (kb.agents[0]?.gouv ?? []).find((x) => x.code === prev.gouv);
      if (g) gouv = { code: g.code, fr: g.fr, ar: g.ar };
    }
    if (quarter === undefined && prev.quarter !== undefined) quarter = prev.quarter;
  }
  const ctx: Ctx = { companies: companies.map((c) => c.id), metric: metric?.id, branch: branch?.id, years, quarter, gouv: gouv?.code };
  const w = p.w;
  const one = companies[0];
  const rank = w.rankHigh || w.rankLow;
  const evolution = w.evolution || !!p.from || !!p.last || years.length > 1;
  const compare = companies.length >= 2;
  const strongDefine = /definition|definir|formule|calcul|signifie|veut dire|explique|formula|explain|\bmean(s|ing)?\b|تعريف|معني|يحسب|يعني/.test(p.tokens.join(" "))
    || (en && /^what( i)?s |^what are /.test(p.tokens.join(" ")) && !!metric && ["ratio", "hhi"].includes(metric.kind) && !one && !years.length && !p.w.rankHigh && !p.w.rankLow);
  const define = strongDefine || (w.define && !one && !years.length && !rank && !gouv);
  const res = (a: Omit<Answer, "ctx">): Answer => ({ ...(en ? tidyEn(a) : a), ctx });
  const sugg = (cid?: number) => {
    const c = name(cid ?? 5);
    const other = cid === 11 ? "STAR" : "COMAR";
    if (en) return [`Trend of the premiums of ${c}`, `Compare ${c} and ${other}`, "Which company is the most profitable?", "What is the combined ratio?"];
    return ar
      ? [`تطور الأقساط الصادرة لـ${c}`, `مقارنة ${c} و ${other === "STAR" ? "ستار" : "كومار"}`, "ما هي الشركة الأكثر مردودية؟", "ما هي النسبة المجمعة؟"]
      : [`Évolution des primes de ${c}`, `Comparer ${c} et ${other}`, "Quelle compagnie est la plus rentable ?", "C'est quoi le ratio combiné ?"];
  };

  // ——— salutations, remerciements, aide
  if (!p.tokens.length || (!anyNew && (w.help || w.thanks) && p.free.length <= 3)) {
    if (w.thanks) return res({ ok: true, text: L("Avec plaisir ! Posez une autre question quand vous voulez.", "بكل سرور! اطرح سؤالًا آخر متى شئت.", "You are welcome! Ask another question whenever you like."), sources: [] });
    return res({ ok: true, text: L(
      "Bonjour ! Je réponds sur les chiffres du site : primes, résultats, ratios (ROE, sinistralité, ratio combiné, solvabilité…), parts de marché, indicateurs trimestriels, agents par gouvernorat, taux de la BCT et Bourse. Je compare des sociétés, je classe, je montre une évolution et j'explique un indicateur. Écrivez librement, par exemple :",
      "مرحبًا! أجيب عن أرقام الموقع: الأقساط، النتائج، النسب (مردودية الأموال الذاتية، نسبة الحوادث، النسبة المجمعة، الملاءة…)، الحصص في السوق، المؤشرات الثلاثية، الوكلاء حسب الولاية، نسب البنك المركزي والبورصة. أقارن الشركات وأرتبها وأعرض تطورها وأشرح المؤشرات. اكتب بحرية، مثلًا:", "Hello! I answer questions about the figures on this site: premiums, results, ratios (ROE, loss ratio, combined ratio, solvency…), market shares, quarterly indicators, agents by governorate, central bank rates and stock exchange. I compare companies, rank them, show a trend and explain an indicator. Write freely, for example:"),
    sources: [], suggestions: sugg() });
  }

  // ——— taux et macroéconomie (BCT, INS)
  if (metric?.kind === "rate") {
    const t = kb.taux.find((x) => x.code === metric.key);
    if (!t) return res({ ok: false, text: "", sources: [], page: "taux/" });
    const unit = t.unite === "%" ? " %" : ` ${t.unite === "TND" ? L("DT", "د", "TND") : t.unite}`;
    const src = { url: t.url, label: t.url.includes("ins.tn") ? "INS" : "BCT" };
    if (define) return res({ ok: true, text: `${L(t.fr, t.ar)} : ${t.def}`, sources: [src], page: "taux/" });
    const list = evolution ? t.serie.slice(-12).map(([d, v]) => `${d} : ${n(Number(v), 2)}${unit}`) : undefined;
    return res({ ok: true, text: L(`${t.fr} : ${n(Number(t.valeur), 2)}${unit} (dernière valeur publiée, ${t.date}).`, `${t.ar}: ${n(Number(t.valeur), 2)}${unit} (آخر قيمة منشورة، ${t.date}).`, `${t.fr}: ${n(Number(t.valeur), 2)}${unit} (latest published value, ${fmtDate(t.date, locale) ?? t.date}).`), list, sources: [src], page: "taux/" });
  }

  // ——— définitions
  if (define && metric && !one) {
    const d = defineMetric(metric, kb, locale);
    if (d) {
      const { label, ...rest } = d;
      return res({ ...rest, suggestions: en ? [`Ranking of the companies by ${label}`] : ar ? [`ترتيب الشركات حسب ${label}`] : [`Classement des sociétés par ${label}`] });
    }
  }

  // ——— nombre et listes de sociétés
  if (metric?.kind === "count") {
    const last = kb.parts[0];
    return res({ ok: true, text: L(
      `L'observatoire suit ${kb.companies.length} sociétés (assurance directe, vie, takaful et réassurance).${last ? ` Le CGA publie les primes de ${last.nb} sociétés d'assurance directe pour ${last.annee}.` : ""}`,
      `يتابع المرصد ${kb.companies.length} شركة (تأمين مباشر، حياة، تكافل وإعادة تأمين).${last ? ` نشرت الهيئة العامة للتأمين أقساط ${last.nb} شركة تأمين مباشر لسنة ${last.annee}.` : ""}`, `The observatory follows ${kb.companies.length} companies (direct insurance, life, takaful and reinsurance).${last ? ` The CGA publishes the premiums of ${last.nb} direct insurance companies for ${last.annee}.` : ""}`),
      sources: last ? [{ url: last.url, label: `CGA ${last.annee}` }] : [], page: "compagnies/" });
  }
  const wantsList = metric?.kind === "list" || (!one && !define && (metric?.id === "info:cotee" || (!metric && (w.takaful || w.reinsurance || (w.cotee && w.company) || (w.company && branch?.id === "vie")))));
  if (wantsList) {
    let cs = kb.companies;
    let what = L("Sociétés suivies", "الشركات المتابَعة", "Companies followed");
    if (w.cotee || metric?.id === "info:cotee") { cs = cs.filter((c) => c.cotee); what = L("Sociétés cotées à la Bourse de Tunis", "الشركات المدرجة في بورصة تونس", "Companies listed on the Tunis Stock Exchange"); }
    else if (w.takaful) { cs = cs.filter((c) => /takaful|takafulia|baraka/i.test(c.nom + c.keys.join(" "))); what = L("Sociétés takaful", "شركات التكافل", "Takaful companies"); }
    else if (w.reinsurance) { cs = cs.filter((c) => c.type === "reassurance"); what = L("Réassurance", "إعادة التأمين", "Reinsurance"); }
    else if (branch?.id === "vie") { cs = cs.filter((c) => c.type === "vie"); what = L("Sociétés d'assurance vie", "شركات التأمين على الحياة", "Life insurance companies"); }
    return res({ ok: true, text: `${what} (${cs.length}) :`, list: cs.map((c) => c.nom), sources: [], page: "compagnies/" });
  }
  if (metric?.kind === "info" && one) {
    if (metric.key === "site") {
      return one.site
        ? res({ ok: true, text: L(`Site officiel de ${one.nom} : ${one.site}`, `الموقع الرسمي لـ${one.nom}: ${one.site}`, `Official website of ${one.nom}: ${one.site}`), sources: [{ url: one.site, label: one.nom }], page: `compagnies/${one.id}/` })
        : res({ ok: false, text: "", sources: [], page: `compagnies/${one.id}/` });
    }
    const st = one.cotee === true ? L("est cotée à la Bourse de Tunis", "مدرجة في بورصة تونس", "is listed on the Tunis Stock Exchange") : one.cotee === false ? L("n'est pas cotée en Bourse", "غير مدرجة في البورصة", "is not listed on the stock exchange") : L("statut en Bourse non disponible", "الوضع في البورصة غير متوفر", "stock exchange status not available");
    return res({ ok: true, text: `${one.nom} ${st}.`, sources: [], page: `compagnies/${one.id}/` });
  }

  // ——— agents généraux (CGA)
  if (metric?.kind === "agents" || (gouv && !metric)) {
    if (!kb.agents.length) return res({ ok: false, text: "", sources: [], page: "agents/" });
    const ex = kb.agents.find((a) => a.annee === years[0]) ?? (years.length ? undefined : kb.agents[0]);
    if (!ex) return res({ ok: false, text: L(`Pas de données d'agents pour ${years[0]} (exercices disponibles : ${kb.agents.map((a) => a.annee).join(", ")}).`, `لا تتوفر معطيات الوكلاء لسنة ${years[0]} (السنوات المتوفرة: ${kb.agents.map((a) => a.annee).join("، ")}).`, `No data on agents for ${years[0]} (years available: ${kb.agents.map((a) => a.annee).join(", ")}).`), sources: [], page: "agents/" });
    const src = { url: ex.url, label: `CGA ${ex.annee}`, page: ex.page };
    const pop = kb.population?.valeurs;
    const dens = (code: string, total: number) => (pop?.[code] ? (total / pop[code]!) * 100000 : null);
    if (w.density && !gouv && !one) {
      const rows = ex.gouv.map((g) => ({ g, d: dens(g.code, g.total) })).filter((r) => r.d != null).sort((a, b) => (w.rankLow ? a.d! - b.d! : b.d! - a.d!));
      return res({ ok: true, text: L(`Densité d'agents pour 100 000 habitants en ${ex.annee} (population INS 2024) :`, `كثافة الوكلاء لكل 100 ألف ساكن سنة ${ex.annee} (سكان المعهد الوطني للإحصاء 2024):`, `Agents per 100,000 inhabitants in ${ex.annee} (INS population 2024):`),
        list: rows.slice(0, 8).map((r, i) => `${i + 1}. ${L(r.g.fr, r.g.ar)} : ${n(r.d!, 1)}`), sources: [src, ...(kb.population ? [{ url: kb.population.url, label: "INS" }] : [])], page: "agents/" });
    }
    if (gouv) {
      const g = ex.gouv.find((x) => x.code === gouv.code);
      if (!g) return res({ ok: false, text: "", sources: [src], page: "agents/" });
      const d = dens(g.code, g.total);
      const r = [...ex.gouv].sort((a, b) => b.total - a.total).findIndex((x) => x.code === g.code) + 1;
      const hist = evolution ? kb.agents.map((a) => { const x = a.gouv.find((y) => y.code === g.code); return x ? `${a.annee} : ${x.total}` : null; }).filter((x): x is string => !!x).reverse() : undefined;
      return res({ ok: true, text: L(`${g.fr} : ${g.total} agents généraux d'assurance en ${ex.annee} (${ord(r)} gouvernorat sur ${ex.gouv.length}${d != null ? `, ${n(d)} pour 100 000 habitants` : ""}).`,
        `${g.ar}: ${g.total} وكيل تأمين سنة ${ex.annee} (المرتبة ${r} من ${ex.gouv.length} ولاية${d != null ? `، ${n(d)} لكل 100 ألف ساكن` : ""}).`, `${g.fr}: ${g.total} insurance agents in ${ex.annee} (${ord(r)} of ${ex.gouv.length} governorates${d != null ? `, ${n(d)} per 100,000 inhabitants` : ""}).`), list: hist, sources: [src], page: "agents/" });
    }
    if (one) {
      const s = ex.societes.find((x) => x.id === one.id);
      if (!s) return res({ ok: false, text: L(`${one.nom} n'apparaît pas dans le tableau des agents du CGA pour ${ex.annee}.`, `لا تظهر ${one.nom} في جدول الوكلاء للهيئة لسنة ${ex.annee}.`, `${one.nom} does not appear in the CGA table of agents for ${ex.annee}.`), sources: [src], page: "agents/" });
      const r = [...ex.societes].sort((a, b) => b.total - a.total).findIndex((x) => x.id === one.id) + 1;
      return res({ ok: true, text: L(`${one.nom} : ${s.total} agents généraux en ${ex.annee} (${ord(r)} réseau, ${n((s.total / ex.total) * 100)} % des agents).`, `${one.nom}: ${s.total} وكيل تأمين سنة ${ex.annee} (المرتبة ${r}، ${n((s.total / ex.total) * 100)} % من الوكلاء).`, `${one.nom}: ${s.total} insurance agents in ${ex.annee} (${ord(r)} network, ${n((s.total / ex.total) * 100)}% of the agents).`), sources: [src], page: "agents/" });
    }
    if (rank || w.governorate) {
      const byG = w.governorate;
      const rows = byG ? [...ex.gouv].sort((a, b) => (w.rankLow ? a.total - b.total : b.total - a.total)).map((g) => `${L(g.fr, g.ar)} : ${g.total}`)
        : [...ex.societes].sort((a, b) => (w.rankLow ? a.total - b.total : b.total - a.total)).map((s) => `${s.id ? name(s.id) : s.nom} : ${s.total}`);
      return res({ ok: true, text: L(`Agents généraux en ${ex.annee}, par ${byG ? "gouvernorat" : "société"} :`, `الوكلاء سنة ${ex.annee} حسب ${byG ? "الولاية" : "الشركة"}:`, `Insurance agents in ${ex.annee}, by ${byG ? "governorate" : "company"}:`), list: rows.slice(0, 8).map((x, i) => `${i + 1}. ${x}`), sources: [src], page: "agents/" });
    }
    const hist = evolution ? [...kb.agents].reverse().map((a) => `${a.annee} : ${a.total}`) : undefined;
    return res({ ok: true, text: L(`${ex.total} agents généraux d'assurance en Tunisie en ${ex.annee}.`, `${ex.total} وكيل تأمين في تونس سنة ${ex.annee}.`, `${ex.total} insurance agents in Tunisia in ${ex.annee}.`), list: hist, sources: [src], page: "agents/",
      suggestions: en ? ["How many agents in Sfax?", "Density of agents by governorate"] : ar ? ["عدد الوكلاء في صفاقس", "كثافة الوكلاء حسب الولاية"] : ["Combien d'agents à Sfax ?", "Densité d'agents par gouvernorat"] });
  }

  // ——— concentration (HHI)
  if (metric?.kind === "hhi") {
    const y = kb.parts.find((x) => x.annee === years[0]) ?? (years.length ? undefined : kb.parts[0]);
    if (!y) return res({ ok: false, text: L(`Concentration non disponible pour ${years[0] ?? ""} (années : ${kb.parts.map((x) => x.annee).join(", ")}).`, `التركيز غير متوفر لهذه السنة (السنوات: ${kb.parts.map((x) => x.annee).join("، ")}).`, `Concentration not available for ${years[0] ?? ""} (years: ${kb.parts.map((x) => x.annee).join(", ")}).`), sources: [], page: "marche/" });
    const h = Number(y.hhi);
    const lvl = h < 1500 ? L("marché peu concentré", "سوق قليل التركيز", "market with low concentration") : h < 2500 ? L("concentration modérée", "تركيز معتدل", "moderate concentration") : L("marché très concentré", "سوق شديد التركيز", "highly concentrated market");
    return res({ ok: true, text: L(`Indice de concentration (Herfindahl-Hirschman) en ${y.annee} : ${n(h, 0)} — ${lvl} (seuils usuels : 1 500 et 2 500), sur ${y.nb} sociétés d'assurance directe.`,
      `مؤشر التركيز (هرفيندال-هيرشمان) سنة ${y.annee}: ${n(h, 0)} — ${lvl} (العتبتان المعتادتان 1500 و2500)، على ${y.nb} شركة تأمين مباشر.`, `Concentration index (Herfindahl-Hirschman) in ${y.annee}: ${n(h, 0)}, ${lvl} (usual thresholds: 1,500 and 2,500), over ${y.nb} direct insurance companies.`),
    list: evolution ? [...kb.parts].reverse().map((x) => `${x.annee} : ${n(Number(x.hhi), 0)}`) : undefined, sources: [{ url: y.url, label: `CGA ${y.annee}` }], page: "marche/" });
  }

  // ——— parts de marché (CGA, primes nettes)
  const shareRows = (cid: number) => kb.parts.map((y) => ({ y, p: y.parts.find((x) => x.id === cid) })).filter((r) => r.p);
  if (metric?.kind === "share" || (rank && !metric && !gouv)) {
    const y = kb.parts.find((x) => x.annee === years[0]) ?? (years.length ? undefined : kb.parts[0]);
    if (!y) return res({ ok: false, text: L(`Parts de marché non disponibles pour ${years[0]}.`, `الحصص في السوق غير متوفرة لسنة ${years[0]}.`, `Market shares not available for ${years[0]}.`), sources: [], page: "marche/" });
    const src = { url: y.url, label: `CGA ${y.annee}` };
    if (companies.length) {
      const rows = companies.map((c) => ({ c, p: y.parts.find((x) => x.id === c.id), r: y.parts.findIndex((x) => x.id === c.id) + 1 }));
      if (compare) {
        return res({ ok: true, text: L(`Parts de marché en ${y.annee} (primes nettes, CGA) :`, `الحصص في السوق سنة ${y.annee} (الأقساط الصافية):`, `Market shares in ${y.annee} (net premiums, CGA):`),
          table: { head: [L("Société", "الشركة", "Company"), L("Part", "الحصة", "Share"), L("Primes nettes", "الأقساط الصافية", "Net premiums"), L("Rang", "المرتبة", "Rank")],
            rows: rows.map((r) => [r.c.nom, r.p ? `${n(Number(r.p.pct), 2)} %` : "—", r.p ? `${n(Number(r.p.mdt))} ${mdt}` : "—", r.p ? String(r.r) : "—"]) }, sources: [src], page: "marche/" });
      }
      const r = rows[0]!;
      if (!r.p) return res({ ok: false, text: L(`${r.c.nom} ne figure pas dans les primes publiées par le CGA pour ${y.annee}.`, `لا تظهر ${r.c.nom} في الأقساط المنشورة لسنة ${y.annee}.`, `${r.c.nom} is not in the premiums published by the CGA for ${y.annee}.`), sources: [src], page: "marche/" });
      const hist = evolution ? shareRows(r.c.id).reverse().map(({ y: yy, p: pp }) => `${yy.annee} : ${n(Number(pp!.pct), 2)} %`) : undefined;
      return res({ ok: true, text: L(`Part de marché de ${r.c.nom} en ${y.annee} : ${n(Number(r.p.pct), 2)} % (${n(Number(r.p.mdt))} ${mdt} de primes nettes, ${ord(r.r)} rang sur ${y.parts.length}).`,
        `حصة ${r.c.nom} في السوق سنة ${y.annee}: ${n(Number(r.p.pct), 2)} % (${n(Number(r.p.mdt))} ${mdt} أقساط صافية، المرتبة ${r.r} من ${y.parts.length}).`, `Market share of ${r.c.nom} in ${y.annee}: ${n(Number(r.p.pct), 2)}% (${n(Number(r.p.mdt))} ${mdt} of net premiums, ${ord(r.r)} of ${y.parts.length}).`), list: hist, sources: [src], page: "marche/" });
    }
    const sorted = w.rankLow ? [...y.parts].reverse() : y.parts;
    return res({ ok: true, text: L(`${w.rankLow ? "Plus petites" : "Plus grandes"} parts de marché en ${y.annee} (primes nettes, CGA) :`, `${w.rankLow ? "أصغر" : "أكبر"} الحصص في السوق سنة ${y.annee} (الأقساط الصافية):`, `${w.rankLow ? "Smallest" : "Largest"} market shares in ${y.annee} (net premiums, CGA):`),
      list: sorted.slice(0, 5).map((x, i) => `${i + 1}. ${name(x.id)} : ${n(Number(x.pct), 2)} % (${n(Number(x.mdt))} ${mdt})`), sources: [src], page: "marche/" });
  }

  // ——— Bourse de Tunis
  if (metric?.kind === "bourse") {
    const item = kb.bourseItems[metric.key];
    const unitOf = (u: string) => (u === "%" ? " %" : u === "x" ? " x" : ` ${L("DT", "د", "TND")}`);
    if (one) {
      const b = kb.bourse.find((x) => x.cid === one.id);
      if (!b) return res({ ok: false, text: L(`${one.nom} n'est pas cotée : pas de données de Bourse.`, `${one.nom} غير مدرجة: لا معطيات بورصة.`, `${one.nom} is not listed: no stock exchange data.`), sources: [], page: "bourse/" });
      const src = b.url ? [{ url: b.url, label: L("Bourse de Tunis", "بورصة تونس", "Tunis Stock Exchange") }] : [];
      if (metric.key === "isin" || !item) return res({ ok: true, text: L(`${one.nom} : code ISIN ${b.isin ?? "non disponible"}, mnémonique ${b.mnemo ?? "—"}${b.marche ? `, ${b.marche}` : ""}.`, `${one.nom}: رمز ISIN ${b.isin ?? "غير متوفر"}، الرمز ${b.mnemo ?? "—"}${b.marche ? `، ${b.marche}` : ""}.`, `${one.nom}: ISIN code ${b.isin ?? "not available"}, ticker ${b.mnemo ?? "—"}.`), sources: src, page: "bourse/" });
      const s = b.s[metric.key] ?? {};
      const ys = Object.keys(s).sort();
      const y = years[0] && s[String(years[0])] ? String(years[0]) : ys.at(-1);
      if (!y) return res({ ok: false, text: "", sources: src, page: "bourse/" });
      const fmt = (v: string) => `${n(Number(v), item.unite === "x" ? 2 : item.unite === "%" ? 1 : 3)}${unitOf(item.unite)}`;
      return res({ ok: true, text: `${L(item.fr, item.ar)} – ${one.nom} (${y}) : ${fmt(s[y]!)}.`, list: evolution ? ys.map((yy) => `${yy} : ${fmt(s[yy]!)}`) : undefined, sources: src, page: "bourse/" });
    }
    if (item) {
      const y = String(years[0] ?? Math.max(...kb.bourse.flatMap((b) => Object.keys(b.s[metric.key] ?? {}).map(Number))));
      const rows = kb.bourse.map((b) => ({ b, v: b.s[metric.key]?.[y] })).filter((r) => r.v != null).sort((a, b) => (w.rankLow ? Number(a.v) - Number(b.v) : Number(b.v) - Number(a.v)));
      return res({ ok: rows.length > 0, text: L(`${item.fr} des assureurs cotés en ${y} :`, `${item.ar} للشركات المدرجة سنة ${y}:`, `${item.fr} of the listed insurers in ${y}:`), list: rows.map((r, i) => `${i + 1}. ${name(r.b.cid)} : ${n(Number(r.v), 2)}${unitOf(item.unite)}`), sources: [], page: "bourse/" });
    }
    return res({ ok: true, text: L("Assureurs cotés à la Bourse de Tunis :", "شركات التأمين المدرجة في بورصة تونس:", "Insurers listed on the Tunis Stock Exchange:"), list: kb.bourse.map((b) => `${name(b.cid)} (${b.mnemo ?? b.isin ?? "—"})`), sources: [], page: "bourse/" });
  }

  // ——— indicateurs trimestriels (CMF)
  const cmfBase = metric?.kind === "cmf" ? metric.key : metric?.kind === "ef" ? EF_TO_CMF[metric.key] : undefined;
  const cmfCode = cmfBase ? `${cmfBase}.${branch?.cmf ?? "total"}` : undefined;
  const efMissing = !!one && metric?.kind === "ef" && !Object.values(kb.ef[String(one.id)] ?? {}).some((e) => e.p[metric.key] != null);
  if (cmfCode && (metric?.kind === "cmf" || quarter !== undefined || (branch && one) || efMissing) && (one ? kb.cmf.data[String(one.id)]?.[cmfCode] : true)) {
    const lab = kb.cmf.ind[cmfCode] ?? kb.cmf.ind[`${cmfBase}.total`];
    const label = lab ? L(lab.fr, lab.ar) : cmfCode;
    const qSrc = (doc: number, per: string): KbSource => ({ url: kb.cmf.docs[doc] ?? "", label: L(`CMF – indicateurs d'activité ${per}`, `هيئة السوق المالية – مؤشرات النشاط ${per}`, `CMF: activity indicators ${per}`) });
    const pick = (pts: [string, string, number][]) => {
      let c = pts;
      if (years.length) c = c.filter((x) => x[0].startsWith(String(years[0])));
      if (quarter) c = c.filter((x) => x[0].endsWith(`T${quarter}`));
      return c.at(-1);
    };
    const kv = (v: string) => (cmfBase === "nb_sinistres_declares" ? n(Number(v), 0) : `${n(Number(v) / 1000, 1)} ${mdt}`);
    if (one && !compare) {
      const pts = kb.cmf.data[String(one.id)]![cmfCode]!;
      const pt = pick(pts);
      if (!pt) return res({ ok: false, text: L(`${label} de ${one.nom} : pas de valeur pour cette période.`, `${label} لـ${one.nom}: لا قيمة لهذه الفترة.`, `${label} of ${one.nom}: no value for this period.`), sources: [], page: `compagnies/${one.id}/` });
      const [yy, tq] = pt[0].split("-");
      const prevPt = pts.find((x) => x[0] === `${Number(yy) - 1}-${tq}`);
      const g = prevPt && Number(prevPt[1]) ? Number(pt[1]) / Number(prevPt[1]) - 1 : null;
      const list = evolution ? pts.filter((x) => x[0].endsWith(tq!)).slice(-8).map((x) => `${x[0]} : ${kv(x[1])}`) : undefined;
      return res({ ok: true, text: L(`${label} de ${one.nom} au ${tq} ${yy} (cumul depuis janvier) : ${kv(pt[1])}${g != null ? ` (${signed(g)} sur un an)` : ""}.`,
        `${label} لـ${one.nom} في ${tq} ${yy} (تراكمي منذ جانفي): ${kv(pt[1])}${g != null ? ` (${signed(g)} مقارنة بالسنة السابقة)` : ""}.`, `${label} of ${one.nom} at ${tq} ${yy} (cumulative since January): ${kv(pt[1])}${g != null ? ` (${signed(g)} year on year)` : ""}.`),
      list, sources: [qSrc(pt[2], pt[0])], page: `compagnies/${one.id}/` });
    }
    const ids = compare ? companies.map((c) => String(c.id)) : Object.keys(kb.cmf.data);
    const rows = ids.map((id) => ({ id, pt: kb.cmf.data[id]?.[cmfCode] ? pick(kb.cmf.data[id]![cmfCode]!) : undefined })).filter((r) => r.pt);
    if (rows.length) {
      const per = rows.map((r) => r.pt![0]).sort().at(-1)!;
      const same = rows.filter((r) => r.pt![0] === per).sort((a, b) => (w.rankLow ? Number(a.pt![1]) - Number(b.pt![1]) : Number(b.pt![1]) - Number(a.pt![1])));
      return res({ ok: true, text: L(`${label} au ${per.replace("-", " ")} (cumul depuis janvier, sociétés publiant leurs indicateurs au CMF) :`, `${label} في ${per} (تراكمي، الشركات التي تنشر مؤشراتها):`, `${label} at ${per} (cumulative since January, companies that publish their indicators with the CMF):`),
        list: same.map((r, i) => `${i + 1}. ${name(Number(r.id))} : ${kv(r.pt![1])}`), sources: [qSrc(same[0]!.pt![2], per)], page: "tableaux-de-bord/" });
    }
  }

  // ——— états semestriels (CMF, 30 juin)
  if (p.semester && metric?.kind === "ef" && EF_TO_SEM[metric.key]) {
    const key = EF_TO_SEM[metric.key]!;
    const lab = L(SEM_LABEL[key]![0], SEM_LABEL[key]![1], SEM_LABEL[key]![2]);
    const rows = kb.semestres.filter((s) => s.c[key] != null && (!companies.length || companies.some((c) => c.id === s.cid)) && (!years.length || s.annee === years[0]));
    if (rows.length) {
      const yMax = Math.max(...rows.map((r) => r.annee));
      const cur = rows.filter((r) => r.annee === yMax).sort((a, b) => Number(b.c[key]) - Number(a.c[key]));
      if (cur.length === 1) {
        const r = cur[0]!;
        const before = kb.semestres.find((s) => s.cid === r.cid && s.annee === yMax - 1)?.c[key];
        const g = before && Number(before) ? Number(r.c[key]) / Number(before) - 1 : null;
        return res({ ok: true, text: L(`${lab} de ${name(r.cid)} au 30 juin ${yMax} : ${money(Number(r.c[key]))}${g != null ? ` (${signed(g)} sur un an)` : ""}.`, `${lab} لـ${name(r.cid)} في 30 جوان ${yMax}: ${money(Number(r.c[key]))}${g != null ? ` (${signed(g)} مقارنة بالسنة السابقة)` : ""}.`, `${lab} of ${name(r.cid)} at 30 June ${yMax}: ${money(Number(r.c[key]))}${g != null ? ` (${signed(g)} year on year)` : ""}.`),
          sources: [{ url: r.url, label: L(`CMF – états au 30/06/${yMax}`, `هيئة السوق المالية – القوائم في 30/06/${yMax}`, `CMF: statements at 30/06/${yMax}`) }], page: "tableaux-de-bord/" });
      }
      return res({ ok: true, text: L(`${lab} au 30 juin ${yMax} (états semestriels) :`, `${lab} في 30 جوان ${yMax} (القوائم السداسية):`, `${lab} at 30 June ${yMax} (half-year statements):`), list: cur.map((r, i) => `${i + 1}. ${name(r.cid)} : ${money(Number(r.c[key]))}`),
        sources: cur.slice(0, 3).map((r) => ({ url: r.url, label: `CMF – ${name(r.cid)}` })), page: "tableaux-de-bord/" });
    }
  }

  // ——— marché (CGA) : primes nettes, indemnisations, charges techniques, par branche
  const marketPrefix = metric?.kind === "market" ? metric.key : (!one && ((metric?.id === "ef:CA" && !rank && !w.company) || (!metric && branch))) ? "primes_nettes_marche" : undefined;
  if (marketPrefix) {
    const s = kb.marche[`${marketPrefix}.${branch?.market ?? "total"}`];
    if (s?.pts.length) {
      const pts = s.pts;
      const pt = years.length === 1 && !p.from ? pts.find((x) => x[0] === String(years[0])) : years.length > 1 ? pts.find((x) => x[0] === String(Math.max(...years))) ?? pts.at(-1) : pts.at(-1);
      if (!pt) return res({ ok: false, text: L(`${s.fr} : pas de valeur pour ${years[0]} (années ${pts[0]![0]}–${pts.at(-1)![0]}).`, `${s.ar}: لا قيمة لسنة ${years[0]}.`, `${s.fr}: no value for ${years[0]} (years ${pts[0]![0]}–${pts.at(-1)![0]}).`), sources: [], page: "marche/" });
      if (define) return res({ ok: true, text: `${L(s.fr, s.ar)} : ${s.def}`, sources: [{ url: pt[2], label: "CGA" }], page: "marche/" });
      const before = pts.find((x) => x[0] === String(Number(pt[0]) - 1));
      const g = before && Number(before[1]) ? Number(pt[1]) / Number(before[1]) - 1 : null;
      const to = years.length > 1 ? Math.max(...years) : Number(pt[0]);
      const from = p.from ?? (p.last ? to - p.last + 1 : years.length > 1 ? Math.min(...years) : to - 9);
      const list = evolution ? pts.filter((x) => Number(x[0]) >= from && Number(x[0]) <= to).map((x) => `${x[0]} : ${n(Number(x[1]))} ${mdt}`) : undefined;
      return res({ ok: true, text: L(`${s.fr} en ${pt[0]} (ensemble du marché, CGA) : ${n(Number(pt[1]))} ${mdt}${g != null ? ` (${signed(g)} sur un an)` : ""}.`,
        `${s.ar} سنة ${pt[0]} (مجموع السوق): ${n(Number(pt[1]))} ${mdt}${g != null ? ` (${signed(g)} مقارنة بالسنة السابقة)` : ""}.`, `${s.fr} in ${pt[0]} (whole market, CGA): ${n(Number(pt[1]))} ${mdt}${g != null ? ` (${signed(g)} year on year)` : ""}.`), list, sources: [{ url: pt[2], label: `CGA ${pt[0]}` }], page: "marche/" });
    }
  }

  // ——— postes et ratios des états financiers (CMF)
  if (metric && (metric.kind === "ef" || metric.kind === "ratio")) {
    const isRatio = metric.kind === "ratio";
    const meta = isRatio ? kb.ratios.find((r) => r.code === metric.key) : undefined;
    const label = isRatio ? (meta ? L(meta.fr, meta.ar) : metric.key) : L(kb.postes[metric.key]?.fr ?? metric.key, kb.postes[metric.key]?.ar ?? metric.key);
    const get = (cid: number, y: number | string) => { const e = kb.ef[String(cid)]?.[String(y)]; const v = isRatio ? e?.r[metric.key] : e?.p[metric.key]; return v != null && e ? { v: Number(v), url: e.url } : undefined; };
    const fmt = (v: number) => (isRatio ? (meta?.unit === "x" ? `${n(v, 2)} x` : pct(v)) : money(v));
    const yearsOf = (cid: number) => Object.keys(kb.ef[String(cid)] ?? {}).map(Number).filter((y) => get(cid, y)).sort((a, b) => a - b);
    const sector = (y: number) => { const s = kb.secteur[String(y)]; const v = isRatio ? s?.r[metric.key] : s?.p[metric.key]?.v; return v != null ? Number(v) : undefined; };
    const target = meta?.cible ? L(` (repère : ${meta.cible})`, ` (المرجع: ${meta.cible})`, ` (benchmark: ${meta.cible})`) : "";
    const cmpPage = `duel/?societes=${companies.map((c) => c.id).join(",")}`;

    if (compare) {
      const common = companies.map((c) => new Set(yearsOf(c.id))).reduce((a, b) => new Set([...a].filter((y) => b.has(y))));
      const y = years[0] ?? (common.size ? Math.max(...common) : Math.max(...companies.flatMap((c) => yearsOf(c.id)), 0));
      if (evolution) {
        const ys = [...new Set(companies.flatMap((c) => yearsOf(c.id)))].sort().slice(-6);
        return res({ ok: true, text: L(`${label} : évolution comparée${target}`, `${label}: مقارنة التطور${target}`, `${label}: trends compared${target}`),
          table: { head: [L("Exercice", "السنة", "Year"), ...companies.map((c) => c.nom)], rows: ys.map((yy) => [String(yy), ...companies.map((c) => { const g = get(c.id, yy); return g ? fmt(g.v) : "—"; })]) },
          sources: companies.map((c) => { const yy = yearsOf(c.id).at(-1); return yy ? efSrc(get(c.id, yy)!.url, `${c.nom} ${yy}`) : null; }).filter((x): x is KbSource => !!x), page: cmpPage });
      }
      const sec = sector(y);
      return res({ ok: true, text: L(`${label} en ${y}${target} :`, `${label} سنة ${y}${target}:`, `${label} in ${y}${target}:`),
        table: { head: [L("Société", "الشركة", "Company"), label], rows: [...companies.map((c) => { const g = get(c.id, y); return [c.nom, g ? fmt(g.v) : L("non disponible", "غير متوفر", "not available")]; }), ...(sec != null ? [[L("Secteur", "القطاع", "Sector"), fmt(sec)]] : [])] },
        sources: companies.map((c) => { const g = get(c.id, y); return g ? efSrc(g.url, `${c.nom} ${y}`) : null; }).filter((x): x is KbSource => !!x), page: cmpPage });
    }

    if (one) {
      const ys = yearsOf(one.id);
      if (!ys.length) {
        // pas d'états financiers lus : primes publiées par le CGA si c'est le chiffre d'affaires
        const sr = shareRows(one.id);
        if (metric.key === "CA" && sr.length) {
          const row = sr.find((r) => r.y.annee === years[0]) ?? sr[0]!;
          return res({ ok: true, text: L(`Les états financiers de ${one.nom} ne sont pas lus par l'observatoire. Primes nettes publiées par le CGA en ${row.y.annee} : ${n(Number(row.p!.mdt))} ${mdt} (${n(Number(row.p!.pct), 2)} % du marché).`,
            `القوائم المالية لـ${one.nom} غير مقروءة. الأقساط الصافية المنشورة من الهيئة سنة ${row.y.annee}: ${n(Number(row.p!.mdt))} ${mdt} (${n(Number(row.p!.pct), 2)} % من السوق).`, `The financial statements of ${one.nom} have not been read by the observatory. Net premiums published by the CGA in ${row.y.annee}: ${n(Number(row.p!.mdt))} ${mdt} (${n(Number(row.p!.pct), 2)}% of the market).`),
          list: evolution ? [...sr].reverse().map((r) => `${r.y.annee} : ${n(Number(r.p!.mdt))} ${mdt}`) : undefined, sources: [{ url: row.y.url, label: `CGA ${row.y.annee}` }], page: `compagnies/${one.id}/` });
        }
        return res({ ok: false, text: L(`${label} de ${one.nom} : non disponible (états financiers non publiés au CMF ou non lus).`, `${label} لـ${one.nom}: غير متوفر (القوائم المالية غير منشورة أو غير مقروءة).`, `${label} of ${one.nom}: not available (financial statements not published by the CMF or not read).`), sources: [], page: `compagnies/${one.id}/`, suggestions: sugg(5) });
      }
      const y = years.length === 1 && !p.from ? years[0]! : ys.at(-1)!;
      const g = get(one.id, y);
      const bItem = !isRatio ? ({ CA: "primes_emises", RN: "resultat_net", RT: "resultat_technique", CP: "capitaux_propres" } as Record<string, string>)[metric.key] : undefined;
      const bv = bItem ? kb.bourse.find((b) => b.cid === one.id) : undefined;
      if (!g && bItem && bv?.s[bItem]?.[String(y)] != null) {
        const it = kb.bourseItems[bItem]!;
        return res({ ok: true, text: L(`${it.fr.replace(/ \(Bourse de Tunis\)/, "")} de ${one.nom} en ${y} : ${money(Number(bv.s[bItem]![String(y)]))} (fiche de la Bourse de Tunis ; les états financiers ${y} ne sont pas lus par l'observatoire).`,
          `${it.ar} لـ${one.nom} سنة ${y}: ${money(Number(bv.s[bItem]![String(y)]))} (بطاقة بورصة تونس).`, `${it.fr.replace(/ \(Tunis Stock Exchange\)/, "")} of ${one.nom} in ${y}: ${money(Number(bv.s[bItem]![String(y)]))} (Tunis Stock Exchange page; the ${y} financial statements have not been read by the observatory).`), sources: bv.url ? [{ url: bv.url, label: L("Bourse de Tunis", "بورصة تونس", "Tunis Stock Exchange") }] : [], page: "bourse/" });
      }
      if (!g) return res({ ok: false, text: L(`${label} de ${one.nom} en ${y} : non disponible. Exercices disponibles : ${ys.slice(-6).join(", ")}.`, `${label} لـ${one.nom} سنة ${y}: غير متوفر. السنوات المتوفرة: ${ys.slice(-6).join("، ")}.`, `${label} of ${one.nom} in ${y}: not available. Years available: ${ys.slice(-6).join(", ")}.`), sources: [], page: `analyse/?societe=${one.id}` });
      const before = get(one.id, y - 1);
      const sameSign = before && before.v !== 0 && Math.sign(before.v) === Math.sign(g.v);
      const sec = sector(y);
      const extra = isRatio
        ? `${before ? L(`, contre ${fmt(before.v)} en ${y - 1}`, `، مقابل ${fmt(before.v)} سنة ${y - 1}`, `, against ${fmt(before.v)} in ${y - 1}`) : ""}${sec != null ? L(` ; secteur : ${fmt(sec)}`, `؛ القطاع: ${fmt(sec)}`, `; sector: ${fmt(sec)}`) : ""}${target}`
        : sameSign ? L(` (${signed(g.v / before!.v - 1)} sur un an)`, ` (${signed(g.v / before!.v - 1)} مقارنة بالسنة السابقة)`, ` (${signed(g.v / before!.v - 1)} year on year)`) : before ? L(` (${fmt(before.v)} en ${y - 1})`, ` (${fmt(before.v)} سنة ${y - 1})`, ` (${fmt(before.v)} in ${y - 1})`) : "";
      const to = years.length > 1 ? Math.max(...years) : y;
      const from = p.from ?? (p.last ? to - p.last + 1 : years.length > 1 ? Math.min(...years) : to - 7);
      const list = evolution ? ys.filter((yy) => yy >= from && yy <= to).map((yy) => `${yy} : ${fmt(get(one.id, yy)!.v)}`) : undefined;
      const loss = metric.key === "RN" && g.v < 0 ? L(" (perte)", " (خسارة)", " (loss)") : "";
      return res({ ok: true, text: L(`${label} de ${one.nom} en ${y} : ${fmt(g.v)}${loss}${extra}.`, `${label} لـ${one.nom} سنة ${y}: ${fmt(g.v)}${loss}${extra}.`, `${label} of ${one.nom} in ${y}: ${fmt(g.v)}${loss}${extra}.`), list,
        sources: [efSrc(g.url, y)], page: `analyse/?societe=${one.id}&exercice=${y}`,
        suggestions: en ? [`Trend: ${lower(label)} of ${one.nom}`, `Ranking by ${lower(label)}`, `Compare ${one.nom} and ${one.id === 11 ? "STAR" : "COMAR"}`] : ar ? [`تطور ${label} لـ${one.nom}`, `ترتيب الشركات حسب ${label}`, `مقارنة ${one.nom} و ${one.id === 11 ? "STAR" : "COMAR"}`] : [`Évolution : ${label.toLowerCase()} de ${one.nom}`, `Classement par ${label.toLowerCase()}`, `Comparer ${one.nom} et ${one.id === 11 ? "STAR" : "COMAR"}`] });
    }

    // sans société : classement (par défaut) ou valeur du secteur
    const allYears = [...new Set(Object.values(kb.ef).flatMap((ys) => Object.keys(ys).map(Number)))].sort((a, b) => b - a);
    const y = years[0] ?? allYears.find((yy) => kb.companies.filter((c) => get(c.id, yy)).length >= 5) ?? allYears[0]!;
    const qs = p.tokens.join(" ");
    const asc = w.rankLow ? !(LOWER_BETTER.has(metric.key) && /pire|اسوا|worst/.test(qs)) : LOWER_BETTER.has(metric.key) && (/meilleur|افضل|best/.test(qs) || !/plus (eleve|haut|grand|fort|mauvais)|pire|highest|worst|largest|اعلي|اكبر|اسوا/.test(qs));
    const rows = kb.companies.map((c) => ({ c, g: get(c.id, y) })).filter((r) => r.g).sort((a, b) => (asc ? a.g!.v - b.g!.v : b.g!.v - a.g!.v));
    const sec = sector(y);
    if (evolution && !rank && Object.keys(kb.secteur).length) {
      const ys = Object.keys(kb.secteur).map(Number).sort().slice(-10);
      return res({ ok: true, text: L(`${label} du secteur (sociétés dont les états financiers sont lus) :`, `${label} للقطاع (الشركات المقروءة قوائمها):`, `${label} of the sector (companies whose financial statements have been read):`), list: ys.map((yy) => (sector(yy) != null ? `${yy} : ${fmt(sector(yy)!)}` : null)).filter((x): x is string => !!x), sources: [], page: "analyse/" });
    }
    if (!rows.length) return res({ ok: false, text: "", sources: [], page: "analyse/" });
    const head = rank || w.company
      ? L(`${asc ? "Classement (du plus bas au plus haut)" : "Classement"} par ${label.toLowerCase()} en ${y}${target} :`, `ترتيب الشركات حسب ${label} سنة ${y}${target}:`, `${asc ? "Ranking (lowest to highest)" : "Ranking"} by ${lower(label)} in ${y}${target}:`)
      : L(`${label} en ${y}${sec != null ? ` — ensemble du secteur : ${fmt(sec)}` : ""}${target}. Valeurs les plus élevées :`, `${label} سنة ${y}${sec != null ? ` — مجموع القطاع: ${fmt(sec)}` : ""}${target}. أعلى القيم:`, `${label} in ${y}${sec != null ? `, whole sector: ${fmt(sec)}` : ""}${target}. Highest values:`);
    return res({ ok: true, text: head, list: rows.slice(0, 5).map((r, i) => `${i + 1}. ${r.c.nom} : ${fmt(r.g!.v)}`),
      sources: rows.slice(0, 3).map((r) => efSrc(r.g!.url, `${r.c.nom} ${y}`)), page: `analyse/?exercice=${y}` });
  }

  // ——— comparaison ou fiche de société sans indicateur
  if (one) {
    const profile = (c: KbCompany) => {
      const ys = Object.keys(kb.ef[String(c.id)] ?? {}).map(Number).sort();
      const y = years[0] && kb.ef[String(c.id)]?.[String(years[0])] ? years[0] : ys.at(-1);
      const e = y ? kb.ef[String(c.id)]![String(y)]! : undefined;
      const sh = kb.parts[0]?.parts.find((x) => x.id === c.id);
      const ag = kb.agents[0]?.societes.find((x) => x.id === c.id);
      return { c, y, e, sh, ag };
    };
    if (compare) {
      const ps = companies.map(profile);
      const v = (x: string | undefined, f: (k: number) => string) => (x != null ? f(Number(x)) : "—");
      return res({ ok: true, text: L("Comparaison (dernier exercice lu de chaque société) :", "مقارنة (آخر سنة مقروءة لكل شركة):", "Comparison (latest year read for each company):"),
        table: { head: ["", ...ps.map((x) => x.c.nom)], rows: [
          [L("Exercice", "السنة", "Year"), ...ps.map((x) => String(x.y ?? "—"))],
          [L("Primes émises", "الأقساط الصادرة", "Written premiums"), ...ps.map((x) => v(x.e?.p.CA, money))],
          [L("Résultat net", "النتيجة الصافية", "Net result"), ...ps.map((x) => v(x.e?.p.RN, money))],
          [L("Capitaux propres", "الأموال الذاتية", "Equity"), ...ps.map((x) => v(x.e?.p.CP, money))],
          ["ROE", ...ps.map((x) => v(x.e?.r.roe, (f) => pct(f)))],
          [L("Ratio combiné", "النسبة المجمعة", "Combined ratio"), ...ps.map((x) => v(x.e?.r.combine, (f) => pct(f)))],
          [L("Sinistralité", "نسبة الحوادث", "Loss ratio"), ...ps.map((x) => v(x.e?.r.sp, (f) => pct(f)))],
          [L(`Part de marché ${kb.parts[0]?.annee ?? ""}`, `الحصة في السوق ${kb.parts[0]?.annee ?? ""}`, `Market share ${kb.parts[0]?.annee ?? ""}`), ...ps.map((x) => (x.sh ? `${n(Number(x.sh.pct), 2)} %` : "—"))],
        ] },
        sources: ps.filter((x) => x.e).map((x) => efSrc(x.e!.url, `${x.c.nom} ${x.y}`)), page: `duel/?societes=${companies.map((c) => c.id).join(",")}` });
    }
    const pr = profile(one);
    const lines: string[] = [];
    const typ: Record<string, [string, string, string]> = { vie: ["assurance vie", "تأمين على الحياة", "life insurance"], non_vie: ["assurance non vie", "تأمين على غير الحياة", "non-life insurance"], mixte: ["assurance vie et non vie", "تأمين على الحياة وغير الحياة", "life and non-life insurance"], reassurance: ["réassurance", "إعادة التأمين", "reinsurance"] };
    if (pr.e) {
      const e = pr.e;
      if (e.p.CA) lines.push(L(`Primes émises ${pr.y} : ${money(Number(e.p.CA))}`, `الأقساط الصادرة ${pr.y}: ${money(Number(e.p.CA))}`, `Written premiums ${pr.y}: ${money(Number(e.p.CA))}`));
      if (e.p.RN) lines.push(L(`Résultat net ${pr.y} : ${money(Number(e.p.RN))}`, `النتيجة الصافية ${pr.y}: ${money(Number(e.p.RN))}`, `Net result ${pr.y}: ${money(Number(e.p.RN))}`));
      if (e.p.CP) lines.push(L(`Capitaux propres : ${money(Number(e.p.CP))}`, `الأموال الذاتية: ${money(Number(e.p.CP))}`, `Equity: ${money(Number(e.p.CP))}`));
      if (e.r.roe) lines.push(L(`ROE : ${pct(Number(e.r.roe))}`, `مردودية الأموال الذاتية: ${pct(Number(e.r.roe))}`, `ROE: ${pct(Number(e.r.roe))}`));
      if (e.r.combine) lines.push(L(`Ratio combiné : ${pct(Number(e.r.combine))}`, `النسبة المجمعة: ${pct(Number(e.r.combine))}`, `Combined ratio: ${pct(Number(e.r.combine))}`));
    }
    if (pr.sh) lines.push(L(`Part de marché ${kb.parts[0]!.annee} : ${n(Number(pr.sh.pct), 2)} % (CGA)`, `الحصة في السوق ${kb.parts[0]!.annee}: ${n(Number(pr.sh.pct), 2)} %`, `Market share ${kb.parts[0]!.annee}: ${n(Number(pr.sh.pct), 2)}% (CGA)`));
    if (pr.ag) lines.push(L(`Agents généraux ${kb.agents[0]!.annee} : ${pr.ag.total}`, `الوكلاء ${kb.agents[0]!.annee}: ${pr.ag.total}`, `Insurance agents ${kb.agents[0]!.annee}: ${pr.ag.total}`));
    if (one.cotee != null) lines.push(one.cotee ? L("Cotée à la Bourse de Tunis", "مدرجة في بورصة تونس", "Listed on the Tunis Stock Exchange") : L("Non cotée", "غير مدرجة", "Not listed"));
    if (one.site) lines.push(L(`Site : ${one.site}`, `الموقع: ${one.site}`, `Website: ${one.site}`));
    const t = one.type ? typ[one.type] : undefined;
    return res({ ok: true, text: L(`${one.nom}${t ? ` (${t[0]})` : ""} — l'essentiel :`, `${one.nom}${t ? ` (${t[1]})` : ""} — أهم الأرقام:`, `${one.nom}${t ? ` (${t[2]})` : ""}, key facts:`), list: lines,
      sources: [...(pr.e ? [efSrc(pr.e.url, pr.y!)] : []), ...(pr.sh ? [{ url: kb.parts[0]!.url, label: `CGA ${kb.parts[0]!.annee}` }] : [])], page: `compagnies/${one.id}/`, suggestions: sugg(one.id) });
  }

  // ——— rien de reconnu dans les données : recherche dans les rapports
  return res({ ok: false, text: "", sources: [], search: p.free.length ? p.free : undefined, suggestions: sugg() });
}

function defineMetric(m: MetricDef, kb: Kb, locale: Locale): (Omit<Answer, "ctx"> & { label: string }) | null {
  const ar = locale === "ar", en = locale === "en";
  const L = (fr: string, a: string, e = fr) => (ar ? a : en ? e : fr);
  const pn = (codes: string[]) => codes.map((c) => L(kb.postes[c]?.fr ?? c, kb.postes[c]?.ar ?? c)).join(" + ");
  if (m.kind === "ratio") {
    const r = kb.ratios.find((x) => x.code === m.key);
    if (!r) return null;
    const num = pn(r.num) + (r.moins.length ? ` − ${pn(r.moins)}` : "");
    const formula = `${L(r.fr, r.ar)} = (${num}) / (${pn(r.den)})${r.coef && r.coef !== "1" ? ` × ${r.coef}` : ""}`;
    const y = Object.keys(kb.secteur).sort().at(-1);
    const sec = y ? kb.secteur[y]?.r[r.code] : undefined;
    const sv = sec != null ? (r.unit === "x" ? `${fmtNumber(Number(sec), locale, 2)} x` : `${fmtNumber(Number(sec) * 100, locale, 1)} %`) : null;
    const secTxt = sv ? L(`Valeur du secteur en ${y} : ${sv}.`, `قيمة القطاع سنة ${y}: ${sv}.`, `Sector value in ${y}: ${sv}.`) : "";
    const extra: Record<string, [string, string, string]> = {
      combine: ["Sinistralité + taux de frais : sous 100 %, l'activité d'assurance est bénéficiaire avant les produits financiers.", "نسبة الحوادث + نسبة المصاريف: أقل من 100 % يعني أن نشاط التأمين رابح قبل المداخيل المالية.", "Loss ratio + expense ratio: below 100%, the insurance business is profitable before investment income."],
      sp: ["Part des primes acquises consommée par les sinistres.", "حصة الأقساط المكتسبة التي تستهلكها الحوادث.", "Share of earned premiums used up by claims."],
      roe: ["Rentabilité pour l'actionnaire : résultat net rapporté aux capitaux propres.", "مردودية المساهم: النتيجة الصافية مقسومة على الأموال الذاتية.", "Return for the shareholder: net result divided by equity."],
      tms: ["Solidité financière : marge de solvabilité disponible rapportée au minimum réglementaire.", "الصلابة المالية: هامش الملاءة المتوفر مقارنة بالحد الأدنى القانوني.", "Financial strength: available solvency margin divided by the regulatory minimum."],
    };
    const ex = extra[r.code];
    return { ok: true, label: L(r.fr, r.ar).toLowerCase(), text: `${ex ? `${L(ex[0], ex[1], ex[2])} ` : ""}${L("Formule", "الصيغة", "Formula")} : ${formula}.${r.cible ? L(` Repère : ${r.cible}.`, ` المرجع: ${r.cible}.`, ` Benchmark: ${r.cible}.`) : ""} ${secTxt}`.trim(),
      sources: [], page: "methodologie/" };
  }
  if (m.kind === "ef") {
    const p = kb.postes[m.key];
    if (!p) return null;
    return { ok: true, label: L(p.fr, p.ar).toLowerCase(), text: `${L(p.fr, p.ar)} : ${p.def}`, sources: [], page: "methodologie/" };
  }
  if (m.kind === "cmf") {
    const i = kb.cmf.ind[`${m.key}.total`];
    if (!i) return null;
    return { ok: true, label: L(i.fr, i.ar).toLowerCase(), text: `${L(i.fr, i.ar)} : ${i.def}`, sources: [], page: "methodologie/" };
  }
  const fixed: Record<string, [string, string, string, string, string, string]> = {
    share: ["part de marché", "Part de marché : primes nettes d'une société divisées par le total des primes des sociétés d'assurance directe publié par le CGA.", "الحصة في السوق", "الحصة في السوق: الأقساط الصافية للشركة مقسومة على مجموع أقساط شركات التأمين المباشر المنشور من الهيئة العامة للتأمين.", "market share", "Market share: net premiums of a company divided by the total premiums of the direct insurance companies published by the CGA."],
    hhi: ["concentration", "Indice de Herfindahl-Hirschman : somme des carrés des parts de marché (en %). Sous 1 500 le marché est peu concentré, au-dessus de 2 500 il est très concentré.", "التركيز", "مؤشر هرفيندال-هيرشمان: مجموع مربعات الحصص في السوق (%). أقل من 1500 سوق قليل التركيز، وأكثر من 2500 شديد التركيز.", "concentration", "Herfindahl-Hirschman index: sum of the squared market shares (in %). Below 1,500 the market has low concentration, above 2,500 it is highly concentrated."],
    agents: ["agents", "Agent général d'assurance : intermédiaire agréé qui vend les contrats d'une société d'assurance. Le CGA publie chaque année leur nombre par gouvernorat et par société.", "الوكلاء", "وكيل التأمين: وسيط معتمد يبيع عقود شركة تأمين. تنشر الهيئة العامة للتأمين عددهم سنويًا حسب الولاية والشركة.", "agents", "Insurance agent: licensed intermediary who sells the contracts of one insurance company. The CGA publishes their number each year by governorate and by company."],
  };
  const f = fixed[m.kind];
  if (f) return { ok: true, label: L(f[0], f[2], f[4]), text: L(f[1], f[3], f[5]), sources: [], page: "methodologie/" };
  const mk = kb.marche[`${m.key}.total`];
  if (m.kind === "market" && mk) return { ok: true, label: L(mk.fr, mk.ar).toLowerCase(), text: `${L(mk.fr, mk.ar)} : ${mk.def}`, sources: [], page: "marche/" };
  return null;
}
