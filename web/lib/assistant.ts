// Assistant de questions FR / AR, sans IA ni service payant. La phrase est normalisée puis analysée :
// sociétés, gouvernorat, indicateur, branche, années, trimestre et intention (valeur, classement, comparaison,
// évolution, définition…) sont reconnus avec une tolérance aux fautes de frappe, aux synonymes et aux préfixes
// arabes collés. La réponse est calculée sur les données publiées, toujours avec sa source ; une question
// sans réponse dans les données n'en reçoit jamais d'inventée (elle est renvoyée vers la recherche dans les rapports).
import { BRANCHES, METRICS, STOPWORDS, WORDS, type MetricDef } from "./assistant-lexicon";
import type { Kb, KbCompany } from "./assistant-kb";
import { fmtNumber, type Locale } from "./format";

export type { Kb, KbCompany } from "./assistant-kb";
export interface KbSource { url: string; label: string; page?: number | null }
export interface Ctx { companies: number[]; metric?: string; branch?: string; years: number[]; quarter?: number; gouv?: string }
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

/** Le mot tapé `a` correspond-il au mot du lexique `b` ? 2 = exact, 1 = approché, 0 = non. */
export function wordMatch(a: string, b: string, fuzzy = true): 0 | 1 | 2 {
  if (a === b) return 2;
  if (/\d/.test(a) || /\d/.test(b)) return 0;
  const sa = arStem(a), sb = arStem(b);
  if (sa === sb || singular(sa) === singular(sb)) return 2;
  if (isAr(a) && arVariants(a).some((v) => v === b || v === sb || arVariants(b).includes(v))) return 2;
  if (!fuzzy || sb.length <= 3 || sa.length <= 3) return 0;
  if (sa[0] !== sb[0]) return 0;
  // début de mot (« renta » → rentabilité, « primess » → primes)
  if (sa.length >= 5 && sb.length >= 5 && (sb.startsWith(sa) ? sb.length - sa.length <= 6 : sa.startsWith(sb) && sa.length - sb.length <= 3)) return 1;
  if (sb.length === 4) return 0;
  return editDistance(sa, sb, sb.length >= 8 ? 2 : 1) <= (sb.length >= 8 ? 2 : 1) ? 1 : 0;
}

interface Hit { at: number[]; score: number }
const STOP_IN_PHRASE = new Set(["de", "du", "des", "d", "la", "le", "les", "l", "a", "au", "en", "et", "sur", "par", "pour"]);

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
const NOT_A_COMPANY = new Set(["takaful", "takafoul", "islamique", "reassurance", "reassureur", "vie", "tunisie", "tunis", "assurance", "assureur", "carte", "تكافل", "التكافل"]);
const GENERIC = new Set(["assurances", "assurance", "assurence", "tunisienne", "tunisien", "societe", "ste", "compagnie", "generale", "sa", "de", "d", "et", "l", "la", "le", "des", "du", "ex", "التامين", "للتامين", "شركه", "التونسيه"]);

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

const ORD: Record<string, number> = { premier: 1, "1er": 1, "1e": 1, "1ere": 1, deuxieme: 2, second: 2, "2e": 2, "2eme": 2, troisieme: 3, "3e": 3, "3eme": 3, quatrieme: 4, "4e": 4, "4eme": 4, dernier: 4, الاول: 1, الثاني: 2, الثالث: 3, الرابع: 4, الاخير: 4 };

function findQuarter(tokens: string[], used: boolean[]): number | undefined {
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!;
    const m = /^[tq]([1-4])$/.exec(t);
    if (m) { used[i] = true; return Number(m[1]); }
    if (/^(trimestre|trimestres|trim|trimestriel|trimestriels|الثلاثي|ثلاثي|الربع)$/.test(t)) {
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
  if (years.length === 1 && / (depuis|partir|منذ|من) (19[89]\d|20\d\d) /.test(q)) from = years[0];
  const lastN = / (\d{1,2}|deux|trois|quatre|cinq|six|dix) (dernieres|derniers) (annees|ans|exercices) |(dernieres|derniers) (\d{1,2}) (annees|ans)| اخر (\d{1,2}) (سنوات|سنه|اعوام)/.exec(q);
  if (lastN) {
    const wd = lastN[1] ?? lastN[5] ?? lastN[7] ?? "5";
    last = ({ deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, dix: 10 } as Record<string, number>)[wd] ?? Number(wd);
  }
  if (!years.length && / (l an dernier|l annee derniere|annee derniere|l annee passee|annee passee|l an passe|العام الماضي|السنه الماضيه|العام المنقضي) /.test(q)) years.push(now - 1);
  return { years, from, last };
}

interface Parsed {
  tokens: string[]; companies: KbCompany[]; gouv?: { code: string; fr: string; ar: string }; metric?: MetricDef; branch?: (typeof BRANCHES)[number];
  years: number[]; from?: number; last?: number; quarter?: number; semester: boolean;
  w: Record<keyof typeof WORDS, boolean>; free: string[];
}

function findMetric(tokens: string[], used: boolean[]): MetricDef | undefined {
  let best: { m: MetricDef; hit: Hit; n: number } | undefined;
  for (const m of METRICS) {
    for (const p of m.phrases) {
      const pt = toks(p);
      const hit = findPhrase(tokens, used, pt, pt.length > 1 || pt[0]!.length >= 5);
      if (!hit) continue;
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

function parse(question: string, kb: Kb, now: number): Parsed {
  const tokens = split(question);
  const used = tokens.map(() => false);
  const quarter = findQuarter(tokens, used);
  const { years, from, last } = findYears(tokens, used, now);
  const semester = hasWord(tokens, [...used], WORDS.semester);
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
  const metric = findMetric(tokens, used);
  let branch: Parsed["branch"];
  for (const b of BRANCHES) {
    const hitP = b.phrases.map((p) => findPhrase(tokens, used, toks(p), toks(p).length > 1 || toks(p)[0]!.length >= 6)).find(Boolean);
    if (hitP) { hitP.at.forEach((i) => (used[i] = true)); branch = b; break; }
  }
  const w = Object.fromEntries(Object.entries(WORDS).map(([k, list]) => [k, hasWord(tokens, used, list)])) as Parsed["w"];
  const free = tokens.filter((t, i) => !used[i] && !STOPWORDS.has(t) && t.length >= 3 && !/^\d+$/.test(t));
  return { tokens, companies, gouv, metric, branch, years, from, last, quarter, semester, w, free };
}

// ————————————————————————————————————————— réponse

const LOWER_BETTER = new Set(["sp", "frais", "combine", "pt_cp", "rotation_cp"]);
const EF_TO_CMF: Record<string, string> = { CA: "primes_emises", CS: "charges_sinistres", PA: "primes_acquises", RPLAC: "produits_placements" };
const EF_TO_SEM: Record<string, string> = { CA: "primes_emises", RN: "resultat_net", RT: "resultat_technique", CP: "fonds_propres", TA: "total_bilan" };
const SEM_LABEL: Record<string, [string, string]> = {
  primes_emises: ["Primes émises", "الأقساط الصادرة"], resultat_net: ["Résultat net", "النتيجة الصافية"], resultat_technique: ["Résultat technique", "النتيجة الفنية"],
  fonds_propres: ["Capitaux propres", "الأموال الذاتية"], total_bilan: ["Total du bilan", "مجموع الموازنة"],
};

export function answer(question: string, kb: Kb, locale: Locale, prev?: Ctx, now = new Date().getFullYear()): Answer {
  const ar = locale === "ar";
  const L = (fr: string, a: string) => (ar ? a : fr);
  const n = (v: number, d = 1) => fmtNumber(v, locale, d) ?? String(v);
  const mdt = L("MDT", "م.د");
  const money = (dt: number) => `${n(dt / 1e6, Math.abs(dt) < 1e7 ? 2 : 1)} ${mdt}`;
  const pct = (f: number, d = 1) => `${n(f * 100, d)} %`;
  const signed = (f: number) => `${f >= 0 ? "+" : "−"}${n(Math.abs(f) * 100)} %`;
  const ord = (r: number) => (r === 1 ? "1er" : `${r}e`);
  const name = (id: number | null | undefined) => kb.companies.find((c) => c.id === id)?.nom ?? String(id);
  const efSrc = (url: string, y: number | string): KbSource => ({ url, label: L(`CMF – états financiers ${y}`, `هيئة السوق المالية – القوائم المالية ${y}`) });

  const p = parse(question, kb, now);
  // ——— suivi de conversation : « et en 2023 ? », « et la STAR ? », « et son ROE ? »
  // suite explicite (« et… », « و… ») ou question qui ne précise qu'une année, un trimestre, une branche ou un gouvernorat
  const starter = /^(et|ou|pour|meme|aussi|و|وفي|ونفس|وماذا|and|w)$/.test(p.tokens[0] ?? "");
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
  const strongDefine = /definition|definir|formule|calcul|signifie|veut dire|explique|تعريف|معني|يحسب|يعني/.test(p.tokens.join(" "));
  const define = strongDefine || (w.define && !one && !years.length && !rank && !gouv);
  const res = (a: Omit<Answer, "ctx">): Answer => ({ ...a, ctx });
  const sugg = (cid?: number) => {
    const c = name(cid ?? 5);
    const other = cid === 11 ? "STAR" : "COMAR";
    return ar
      ? [`تطور الأقساط الصادرة لـ${c}`, `مقارنة ${c} و ${other === "STAR" ? "ستار" : "كومار"}`, "ما هي الشركة الأكثر مردودية؟", "ما هي النسبة المجمعة؟"]
      : [`Évolution des primes de ${c}`, `Comparer ${c} et ${other}`, "Quelle compagnie est la plus rentable ?", "C'est quoi le ratio combiné ?"];
  };

  // ——— salutations, remerciements, aide
  if (!p.tokens.length || (!anyNew && (w.help || w.thanks) && p.free.length <= 3)) {
    if (w.thanks) return res({ ok: true, text: L("Avec plaisir ! Posez une autre question quand vous voulez.", "بكل سرور! اطرح سؤالًا آخر متى شئت."), sources: [] });
    return res({ ok: true, text: L(
      "Bonjour ! Je réponds sur les chiffres du site : primes, résultats, ratios (ROE, sinistralité, ratio combiné, solvabilité…), parts de marché, indicateurs trimestriels, agents par gouvernorat, taux de la BCT et Bourse. Je compare des sociétés, je classe, je montre une évolution et j'explique un indicateur. Écrivez librement, par exemple :",
      "مرحبًا! أجيب عن أرقام الموقع: الأقساط، النتائج، النسب (مردودية الأموال الذاتية، نسبة الحوادث، النسبة المجمعة، الملاءة…)، الحصص في السوق، المؤشرات الثلاثية، الوكلاء حسب الولاية، نسب البنك المركزي والبورصة. أقارن الشركات وأرتبها وأعرض تطورها وأشرح المؤشرات. اكتب بحرية، مثلًا:"),
    sources: [], suggestions: sugg() });
  }

  // ——— taux et macroéconomie (BCT, INS)
  if (metric?.kind === "rate") {
    const t = kb.taux.find((x) => x.code === metric.key);
    if (!t) return res({ ok: false, text: "", sources: [], page: "taux/" });
    const unit = t.unite === "%" ? " %" : ` ${t.unite === "TND" ? L("DT", "د") : t.unite}`;
    const src = { url: t.url, label: t.url.includes("ins.tn") ? "INS" : "BCT" };
    if (define) return res({ ok: true, text: `${L(t.fr, t.ar)} : ${t.def}`, sources: [src], page: "taux/" });
    const list = evolution ? t.serie.slice(-12).map(([d, v]) => `${d} : ${n(Number(v), 2)}${unit}`) : undefined;
    return res({ ok: true, text: L(`${t.fr} : ${n(Number(t.valeur), 2)}${unit} (dernière valeur publiée, ${t.date}).`, `${t.ar}: ${n(Number(t.valeur), 2)}${unit} (آخر قيمة منشورة، ${t.date}).`), list, sources: [src], page: "taux/" });
  }

  // ——— définitions
  if (define && metric && !one) {
    const d = defineMetric(metric, kb, locale);
    if (d) {
      const { label, ...rest } = d;
      return res({ ...rest, suggestions: ar ? [`ترتيب الشركات حسب ${label}`] : [`Classement des sociétés par ${label}`] });
    }
  }

  // ——— nombre et listes de sociétés
  if (metric?.kind === "count") {
    const last = kb.parts[0];
    return res({ ok: true, text: L(
      `L'observatoire suit ${kb.companies.length} sociétés (assurance directe, vie, takaful et réassurance).${last ? ` Le CGA publie les primes de ${last.nb} sociétés d'assurance directe pour ${last.annee}.` : ""}`,
      `يتابع المرصد ${kb.companies.length} شركة (تأمين مباشر، حياة، تكافل وإعادة تأمين).${last ? ` نشرت الهيئة العامة للتأمين أقساط ${last.nb} شركة تأمين مباشر لسنة ${last.annee}.` : ""}`),
      sources: last ? [{ url: last.url, label: `CGA ${last.annee}` }] : [], page: "compagnies/" });
  }
  const wantsList = metric?.kind === "list" || (!one && !define && (metric?.id === "info:cotee" || (!metric && (w.takaful || w.reinsurance || (w.cotee && w.company) || (w.company && branch?.id === "vie")))));
  if (wantsList) {
    let cs = kb.companies;
    let what = L("Sociétés suivies", "الشركات المتابَعة");
    if (w.cotee || metric?.id === "info:cotee") { cs = cs.filter((c) => c.cotee); what = L("Sociétés cotées à la Bourse de Tunis", "الشركات المدرجة في بورصة تونس"); }
    else if (w.takaful) { cs = cs.filter((c) => /takaful|takafulia|baraka/i.test(c.nom + c.keys.join(" "))); what = L("Sociétés takaful", "شركات التكافل"); }
    else if (w.reinsurance) { cs = cs.filter((c) => c.type === "reassurance"); what = L("Réassurance", "إعادة التأمين"); }
    else if (branch?.id === "vie") { cs = cs.filter((c) => c.type === "vie"); what = L("Sociétés d'assurance vie", "شركات التأمين على الحياة"); }
    return res({ ok: true, text: `${what} (${cs.length}) :`, list: cs.map((c) => c.nom), sources: [], page: "compagnies/" });
  }
  if (metric?.kind === "info" && one) {
    if (metric.key === "site") {
      return one.site
        ? res({ ok: true, text: L(`Site officiel de ${one.nom} : ${one.site}`, `الموقع الرسمي لـ${one.nom}: ${one.site}`), sources: [{ url: one.site, label: one.nom }], page: `compagnies/${one.id}/` })
        : res({ ok: false, text: "", sources: [], page: `compagnies/${one.id}/` });
    }
    const st = one.cotee === true ? L("est cotée à la Bourse de Tunis", "مدرجة في بورصة تونس") : one.cotee === false ? L("n'est pas cotée en Bourse", "غير مدرجة في البورصة") : L("statut en Bourse non disponible", "الوضع في البورصة غير متوفر");
    return res({ ok: true, text: `${one.nom} ${st}.`, sources: [], page: `compagnies/${one.id}/` });
  }

  // ——— agents généraux (CGA)
  if (metric?.kind === "agents" || (gouv && !metric)) {
    if (!kb.agents.length) return res({ ok: false, text: "", sources: [], page: "agents/" });
    const ex = kb.agents.find((a) => a.annee === years[0]) ?? (years.length ? undefined : kb.agents[0]);
    if (!ex) return res({ ok: false, text: L(`Pas de données d'agents pour ${years[0]} (exercices disponibles : ${kb.agents.map((a) => a.annee).join(", ")}).`, `لا تتوفر معطيات الوكلاء لسنة ${years[0]} (السنوات المتوفرة: ${kb.agents.map((a) => a.annee).join("، ")}).`), sources: [], page: "agents/" });
    const src = { url: ex.url, label: `CGA ${ex.annee}`, page: ex.page };
    const pop = kb.population?.valeurs;
    const dens = (code: string, total: number) => (pop?.[code] ? (total / pop[code]!) * 100000 : null);
    if (w.density && !gouv && !one) {
      const rows = ex.gouv.map((g) => ({ g, d: dens(g.code, g.total) })).filter((r) => r.d != null).sort((a, b) => (w.rankLow ? a.d! - b.d! : b.d! - a.d!));
      return res({ ok: true, text: L(`Densité d'agents pour 100 000 habitants en ${ex.annee} (population INS 2024) :`, `كثافة الوكلاء لكل 100 ألف ساكن سنة ${ex.annee} (سكان المعهد الوطني للإحصاء 2024):`),
        list: rows.slice(0, 8).map((r, i) => `${i + 1}. ${L(r.g.fr, r.g.ar)} : ${n(r.d!, 1)}`), sources: [src, ...(kb.population ? [{ url: kb.population.url, label: "INS" }] : [])], page: "agents/" });
    }
    if (gouv) {
      const g = ex.gouv.find((x) => x.code === gouv.code);
      if (!g) return res({ ok: false, text: "", sources: [src], page: "agents/" });
      const d = dens(g.code, g.total);
      const r = [...ex.gouv].sort((a, b) => b.total - a.total).findIndex((x) => x.code === g.code) + 1;
      const hist = evolution ? kb.agents.map((a) => { const x = a.gouv.find((y) => y.code === g.code); return x ? `${a.annee} : ${x.total}` : null; }).filter((x): x is string => !!x).reverse() : undefined;
      return res({ ok: true, text: L(`${g.fr} : ${g.total} agents généraux d'assurance en ${ex.annee} (${ord(r)} gouvernorat sur ${ex.gouv.length}${d != null ? `, ${n(d)} pour 100 000 habitants` : ""}).`,
        `${g.ar}: ${g.total} وكيل تأمين سنة ${ex.annee} (المرتبة ${r} من ${ex.gouv.length} ولاية${d != null ? `، ${n(d)} لكل 100 ألف ساكن` : ""}).`), list: hist, sources: [src], page: "agents/" });
    }
    if (one) {
      const s = ex.societes.find((x) => x.id === one.id);
      if (!s) return res({ ok: false, text: L(`${one.nom} n'apparaît pas dans le tableau des agents du CGA pour ${ex.annee}.`, `لا تظهر ${one.nom} في جدول الوكلاء للهيئة لسنة ${ex.annee}.`), sources: [src], page: "agents/" });
      const r = [...ex.societes].sort((a, b) => b.total - a.total).findIndex((x) => x.id === one.id) + 1;
      return res({ ok: true, text: L(`${one.nom} : ${s.total} agents généraux en ${ex.annee} (${ord(r)} réseau, ${n((s.total / ex.total) * 100)} % des agents).`, `${one.nom}: ${s.total} وكيل تأمين سنة ${ex.annee} (المرتبة ${r}، ${n((s.total / ex.total) * 100)} % من الوكلاء).`), sources: [src], page: "agents/" });
    }
    if (rank || w.governorate) {
      const byG = w.governorate;
      const rows = byG ? [...ex.gouv].sort((a, b) => (w.rankLow ? a.total - b.total : b.total - a.total)).map((g) => `${L(g.fr, g.ar)} : ${g.total}`)
        : [...ex.societes].sort((a, b) => (w.rankLow ? a.total - b.total : b.total - a.total)).map((s) => `${s.id ? name(s.id) : s.nom} : ${s.total}`);
      return res({ ok: true, text: L(`Agents généraux en ${ex.annee}, par ${byG ? "gouvernorat" : "société"} :`, `الوكلاء سنة ${ex.annee} حسب ${byG ? "الولاية" : "الشركة"}:`), list: rows.slice(0, 8).map((x, i) => `${i + 1}. ${x}`), sources: [src], page: "agents/" });
    }
    const hist = evolution ? [...kb.agents].reverse().map((a) => `${a.annee} : ${a.total}`) : undefined;
    return res({ ok: true, text: L(`${ex.total} agents généraux d'assurance en Tunisie en ${ex.annee}.`, `${ex.total} وكيل تأمين في تونس سنة ${ex.annee}.`), list: hist, sources: [src], page: "agents/",
      suggestions: ar ? ["عدد الوكلاء في صفاقس", "كثافة الوكلاء حسب الولاية"] : ["Combien d'agents à Sfax ?", "Densité d'agents par gouvernorat"] });
  }

  // ——— concentration (HHI)
  if (metric?.kind === "hhi") {
    const y = kb.parts.find((x) => x.annee === years[0]) ?? (years.length ? undefined : kb.parts[0]);
    if (!y) return res({ ok: false, text: L(`Concentration non disponible pour ${years[0] ?? ""} (années : ${kb.parts.map((x) => x.annee).join(", ")}).`, `التركيز غير متوفر لهذه السنة (السنوات: ${kb.parts.map((x) => x.annee).join("، ")}).`), sources: [], page: "marche/" });
    const h = Number(y.hhi);
    const lvl = h < 1500 ? L("marché peu concentré", "سوق قليل التركيز") : h < 2500 ? L("concentration modérée", "تركيز معتدل") : L("marché très concentré", "سوق شديد التركيز");
    return res({ ok: true, text: L(`Indice de concentration (Herfindahl-Hirschman) en ${y.annee} : ${n(h, 0)} — ${lvl} (seuils usuels : 1 500 et 2 500), sur ${y.nb} sociétés d'assurance directe.`,
      `مؤشر التركيز (هرفيندال-هيرشمان) سنة ${y.annee}: ${n(h, 0)} — ${lvl} (العتبتان المعتادتان 1500 و2500)، على ${y.nb} شركة تأمين مباشر.`),
    list: evolution ? [...kb.parts].reverse().map((x) => `${x.annee} : ${n(Number(x.hhi), 0)}`) : undefined, sources: [{ url: y.url, label: `CGA ${y.annee}` }], page: "marche/" });
  }

  // ——— parts de marché (CGA, primes nettes)
  const shareRows = (cid: number) => kb.parts.map((y) => ({ y, p: y.parts.find((x) => x.id === cid) })).filter((r) => r.p);
  if (metric?.kind === "share" || (rank && !metric && !gouv)) {
    const y = kb.parts.find((x) => x.annee === years[0]) ?? (years.length ? undefined : kb.parts[0]);
    if (!y) return res({ ok: false, text: L(`Parts de marché non disponibles pour ${years[0]}.`, `الحصص في السوق غير متوفرة لسنة ${years[0]}.`), sources: [], page: "marche/" });
    const src = { url: y.url, label: `CGA ${y.annee}` };
    if (companies.length) {
      const rows = companies.map((c) => ({ c, p: y.parts.find((x) => x.id === c.id), r: y.parts.findIndex((x) => x.id === c.id) + 1 }));
      if (compare) {
        return res({ ok: true, text: L(`Parts de marché en ${y.annee} (primes nettes, CGA) :`, `الحصص في السوق سنة ${y.annee} (الأقساط الصافية):`),
          table: { head: [L("Société", "الشركة"), L("Part", "الحصة"), L("Primes nettes", "الأقساط الصافية"), L("Rang", "المرتبة")],
            rows: rows.map((r) => [r.c.nom, r.p ? `${n(Number(r.p.pct), 2)} %` : "—", r.p ? `${n(Number(r.p.mdt))} ${mdt}` : "—", r.p ? String(r.r) : "—"]) }, sources: [src], page: "marche/" });
      }
      const r = rows[0]!;
      if (!r.p) return res({ ok: false, text: L(`${r.c.nom} ne figure pas dans les primes publiées par le CGA pour ${y.annee}.`, `لا تظهر ${r.c.nom} في الأقساط المنشورة لسنة ${y.annee}.`), sources: [src], page: "marche/" });
      const hist = evolution ? shareRows(r.c.id).reverse().map(({ y: yy, p: pp }) => `${yy.annee} : ${n(Number(pp!.pct), 2)} %`) : undefined;
      return res({ ok: true, text: L(`Part de marché de ${r.c.nom} en ${y.annee} : ${n(Number(r.p.pct), 2)} % (${n(Number(r.p.mdt))} ${mdt} de primes nettes, ${ord(r.r)} rang sur ${y.parts.length}).`,
        `حصة ${r.c.nom} في السوق سنة ${y.annee}: ${n(Number(r.p.pct), 2)} % (${n(Number(r.p.mdt))} ${mdt} أقساط صافية، المرتبة ${r.r} من ${y.parts.length}).`), list: hist, sources: [src], page: "marche/" });
    }
    const sorted = w.rankLow ? [...y.parts].reverse() : y.parts;
    return res({ ok: true, text: L(`${w.rankLow ? "Plus petites" : "Plus grandes"} parts de marché en ${y.annee} (primes nettes, CGA) :`, `${w.rankLow ? "أصغر" : "أكبر"} الحصص في السوق سنة ${y.annee} (الأقساط الصافية):`),
      list: sorted.slice(0, 5).map((x, i) => `${i + 1}. ${name(x.id)} : ${n(Number(x.pct), 2)} % (${n(Number(x.mdt))} ${mdt})`), sources: [src], page: "marche/" });
  }

  // ——— Bourse de Tunis
  if (metric?.kind === "bourse") {
    const item = kb.bourseItems[metric.key];
    const unitOf = (u: string) => (u === "%" ? " %" : u === "x" ? " x" : ` ${L("DT", "د")}`);
    if (one) {
      const b = kb.bourse.find((x) => x.cid === one.id);
      if (!b) return res({ ok: false, text: L(`${one.nom} n'est pas cotée : pas de données de Bourse.`, `${one.nom} غير مدرجة: لا معطيات بورصة.`), sources: [], page: "bourse/" });
      const src = b.url ? [{ url: b.url, label: L("Bourse de Tunis", "بورصة تونس") }] : [];
      if (metric.key === "isin" || !item) return res({ ok: true, text: L(`${one.nom} : code ISIN ${b.isin ?? "non disponible"}, mnémonique ${b.mnemo ?? "—"}${b.marche ? `, ${b.marche}` : ""}.`, `${one.nom}: رمز ISIN ${b.isin ?? "غير متوفر"}، الرمز ${b.mnemo ?? "—"}${b.marche ? `، ${b.marche}` : ""}.`), sources: src, page: "bourse/" });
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
      return res({ ok: rows.length > 0, text: L(`${item.fr} des assureurs cotés en ${y} :`, `${item.ar} للشركات المدرجة سنة ${y}:`), list: rows.map((r, i) => `${i + 1}. ${name(r.b.cid)} : ${n(Number(r.v), 2)}${unitOf(item.unite)}`), sources: [], page: "bourse/" });
    }
    return res({ ok: true, text: L("Assureurs cotés à la Bourse de Tunis :", "شركات التأمين المدرجة في بورصة تونس:"), list: kb.bourse.map((b) => `${name(b.cid)} (${b.mnemo ?? b.isin ?? "—"})`), sources: [], page: "bourse/" });
  }

  // ——— indicateurs trimestriels (CMF)
  const cmfBase = metric?.kind === "cmf" ? metric.key : metric?.kind === "ef" ? EF_TO_CMF[metric.key] : undefined;
  const cmfCode = cmfBase ? `${cmfBase}.${branch?.cmf ?? "total"}` : undefined;
  const efMissing = !!one && metric?.kind === "ef" && !Object.values(kb.ef[String(one.id)] ?? {}).some((e) => e.p[metric.key] != null);
  if (cmfCode && (metric?.kind === "cmf" || quarter !== undefined || (branch && one) || efMissing) && (one ? kb.cmf.data[String(one.id)]?.[cmfCode] : true)) {
    const lab = kb.cmf.ind[cmfCode] ?? kb.cmf.ind[`${cmfBase}.total`];
    const label = lab ? L(lab.fr, lab.ar) : cmfCode;
    const qSrc = (doc: number, per: string): KbSource => ({ url: kb.cmf.docs[doc] ?? "", label: L(`CMF – indicateurs d'activité ${per}`, `هيئة السوق المالية – مؤشرات النشاط ${per}`) });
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
      if (!pt) return res({ ok: false, text: L(`${label} de ${one.nom} : pas de valeur pour cette période.`, `${label} لـ${one.nom}: لا قيمة لهذه الفترة.`), sources: [], page: `compagnies/${one.id}/` });
      const [yy, tq] = pt[0].split("-");
      const prevPt = pts.find((x) => x[0] === `${Number(yy) - 1}-${tq}`);
      const g = prevPt && Number(prevPt[1]) ? Number(pt[1]) / Number(prevPt[1]) - 1 : null;
      const list = evolution ? pts.filter((x) => x[0].endsWith(tq!)).slice(-8).map((x) => `${x[0]} : ${kv(x[1])}`) : undefined;
      return res({ ok: true, text: L(`${label} de ${one.nom} au ${tq} ${yy} (cumul depuis janvier) : ${kv(pt[1])}${g != null ? ` (${signed(g)} sur un an)` : ""}.`,
        `${label} لـ${one.nom} في ${tq} ${yy} (تراكمي منذ جانفي): ${kv(pt[1])}${g != null ? ` (${signed(g)} مقارنة بالسنة السابقة)` : ""}.`),
      list, sources: [qSrc(pt[2], pt[0])], page: `compagnies/${one.id}/` });
    }
    const ids = compare ? companies.map((c) => String(c.id)) : Object.keys(kb.cmf.data);
    const rows = ids.map((id) => ({ id, pt: kb.cmf.data[id]?.[cmfCode] ? pick(kb.cmf.data[id]![cmfCode]!) : undefined })).filter((r) => r.pt);
    if (rows.length) {
      const per = rows.map((r) => r.pt![0]).sort().at(-1)!;
      const same = rows.filter((r) => r.pt![0] === per).sort((a, b) => (w.rankLow ? Number(a.pt![1]) - Number(b.pt![1]) : Number(b.pt![1]) - Number(a.pt![1])));
      return res({ ok: true, text: L(`${label} au ${per.replace("-", " ")} (cumul depuis janvier, sociétés publiant leurs indicateurs au CMF) :`, `${label} في ${per} (تراكمي، الشركات التي تنشر مؤشراتها):`),
        list: same.map((r, i) => `${i + 1}. ${name(Number(r.id))} : ${kv(r.pt![1])}`), sources: [qSrc(same[0]!.pt![2], per)], page: "tableaux-de-bord/" });
    }
  }

  // ——— états semestriels (CMF, 30 juin)
  if (p.semester && metric?.kind === "ef" && EF_TO_SEM[metric.key]) {
    const key = EF_TO_SEM[metric.key]!;
    const lab = L(SEM_LABEL[key]![0], SEM_LABEL[key]![1]);
    const rows = kb.semestres.filter((s) => s.c[key] != null && (!companies.length || companies.some((c) => c.id === s.cid)) && (!years.length || s.annee === years[0]));
    if (rows.length) {
      const yMax = Math.max(...rows.map((r) => r.annee));
      const cur = rows.filter((r) => r.annee === yMax).sort((a, b) => Number(b.c[key]) - Number(a.c[key]));
      if (cur.length === 1) {
        const r = cur[0]!;
        const before = kb.semestres.find((s) => s.cid === r.cid && s.annee === yMax - 1)?.c[key];
        const g = before && Number(before) ? Number(r.c[key]) / Number(before) - 1 : null;
        return res({ ok: true, text: L(`${lab} de ${name(r.cid)} au 30 juin ${yMax} : ${money(Number(r.c[key]))}${g != null ? ` (${signed(g)} sur un an)` : ""}.`, `${lab} لـ${name(r.cid)} في 30 جوان ${yMax}: ${money(Number(r.c[key]))}${g != null ? ` (${signed(g)} مقارنة بالسنة السابقة)` : ""}.`),
          sources: [{ url: r.url, label: L(`CMF – états au 30/06/${yMax}`, `هيئة السوق المالية – القوائم في 30/06/${yMax}`) }], page: "tableaux-de-bord/" });
      }
      return res({ ok: true, text: L(`${lab} au 30 juin ${yMax} (états semestriels) :`, `${lab} في 30 جوان ${yMax} (القوائم السداسية):`), list: cur.map((r, i) => `${i + 1}. ${name(r.cid)} : ${money(Number(r.c[key]))}`),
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
      if (!pt) return res({ ok: false, text: L(`${s.fr} : pas de valeur pour ${years[0]} (années ${pts[0]![0]}–${pts.at(-1)![0]}).`, `${s.ar}: لا قيمة لسنة ${years[0]}.`), sources: [], page: "marche/" });
      if (define) return res({ ok: true, text: `${L(s.fr, s.ar)} : ${s.def}`, sources: [{ url: pt[2], label: "CGA" }], page: "marche/" });
      const before = pts.find((x) => x[0] === String(Number(pt[0]) - 1));
      const g = before && Number(before[1]) ? Number(pt[1]) / Number(before[1]) - 1 : null;
      const to = years.length > 1 ? Math.max(...years) : Number(pt[0]);
      const from = p.from ?? (p.last ? to - p.last + 1 : years.length > 1 ? Math.min(...years) : to - 9);
      const list = evolution ? pts.filter((x) => Number(x[0]) >= from && Number(x[0]) <= to).map((x) => `${x[0]} : ${n(Number(x[1]))} ${mdt}`) : undefined;
      return res({ ok: true, text: L(`${s.fr} en ${pt[0]} (ensemble du marché, CGA) : ${n(Number(pt[1]))} ${mdt}${g != null ? ` (${signed(g)} sur un an)` : ""}.`,
        `${s.ar} سنة ${pt[0]} (مجموع السوق): ${n(Number(pt[1]))} ${mdt}${g != null ? ` (${signed(g)} مقارنة بالسنة السابقة)` : ""}.`), list, sources: [{ url: pt[2], label: `CGA ${pt[0]}` }], page: "marche/" });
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
    const target = meta?.cible ? L(` (repère : ${meta.cible})`, ` (المرجع: ${meta.cible})`) : "";
    const cmpPage = `comparateur/?societes=${companies.map((c) => c.id).join(",")}`;

    if (compare) {
      const common = companies.map((c) => new Set(yearsOf(c.id))).reduce((a, b) => new Set([...a].filter((y) => b.has(y))));
      const y = years[0] ?? (common.size ? Math.max(...common) : Math.max(...companies.flatMap((c) => yearsOf(c.id)), 0));
      if (evolution) {
        const ys = [...new Set(companies.flatMap((c) => yearsOf(c.id)))].sort().slice(-6);
        return res({ ok: true, text: L(`${label} : évolution comparée${target}`, `${label}: مقارنة التطور${target}`),
          table: { head: [L("Exercice", "السنة"), ...companies.map((c) => c.nom)], rows: ys.map((yy) => [String(yy), ...companies.map((c) => { const g = get(c.id, yy); return g ? fmt(g.v) : "—"; })]) },
          sources: companies.map((c) => { const yy = yearsOf(c.id).at(-1); return yy ? efSrc(get(c.id, yy)!.url, `${c.nom} ${yy}`) : null; }).filter((x): x is KbSource => !!x), page: cmpPage });
      }
      const sec = sector(y);
      return res({ ok: true, text: L(`${label} en ${y}${target} :`, `${label} سنة ${y}${target}:`),
        table: { head: [L("Société", "الشركة"), label], rows: [...companies.map((c) => { const g = get(c.id, y); return [c.nom, g ? fmt(g.v) : L("non disponible", "غير متوفر")]; }), ...(sec != null ? [[L("Secteur", "القطاع"), fmt(sec)]] : [])] },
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
            `القوائم المالية لـ${one.nom} غير مقروءة. الأقساط الصافية المنشورة من الهيئة سنة ${row.y.annee}: ${n(Number(row.p!.mdt))} ${mdt} (${n(Number(row.p!.pct), 2)} % من السوق).`),
          list: evolution ? [...sr].reverse().map((r) => `${r.y.annee} : ${n(Number(r.p!.mdt))} ${mdt}`) : undefined, sources: [{ url: row.y.url, label: `CGA ${row.y.annee}` }], page: `compagnies/${one.id}/` });
        }
        return res({ ok: false, text: L(`${label} de ${one.nom} : non disponible (états financiers non publiés au CMF ou non lus).`, `${label} لـ${one.nom}: غير متوفر (القوائم المالية غير منشورة أو غير مقروءة).`), sources: [], page: `compagnies/${one.id}/`, suggestions: sugg(5) });
      }
      const y = years.length === 1 && !p.from ? years[0]! : ys.at(-1)!;
      const g = get(one.id, y);
      const bItem = !isRatio ? ({ CA: "primes_emises", RN: "resultat_net", RT: "resultat_technique", CP: "capitaux_propres" } as Record<string, string>)[metric.key] : undefined;
      const bv = bItem ? kb.bourse.find((b) => b.cid === one.id) : undefined;
      if (!g && bItem && bv?.s[bItem]?.[String(y)] != null) {
        const it = kb.bourseItems[bItem]!;
        return res({ ok: true, text: L(`${it.fr.replace(/ \(Bourse de Tunis\)/, "")} de ${one.nom} en ${y} : ${money(Number(bv.s[bItem]![String(y)]))} (fiche de la Bourse de Tunis ; les états financiers ${y} ne sont pas lus par l'observatoire).`,
          `${it.ar} لـ${one.nom} سنة ${y}: ${money(Number(bv.s[bItem]![String(y)]))} (بطاقة بورصة تونس).`), sources: bv.url ? [{ url: bv.url, label: L("Bourse de Tunis", "بورصة تونس") }] : [], page: "bourse/" });
      }
      if (!g) return res({ ok: false, text: L(`${label} de ${one.nom} en ${y} : non disponible. Exercices disponibles : ${ys.slice(-6).join(", ")}.`, `${label} لـ${one.nom} سنة ${y}: غير متوفر. السنوات المتوفرة: ${ys.slice(-6).join("، ")}.`), sources: [], page: `analyse/?societe=${one.id}` });
      const before = get(one.id, y - 1);
      const sameSign = before && before.v !== 0 && Math.sign(before.v) === Math.sign(g.v);
      const sec = sector(y);
      const extra = isRatio
        ? `${before ? L(`, contre ${fmt(before.v)} en ${y - 1}`, `، مقابل ${fmt(before.v)} سنة ${y - 1}`) : ""}${sec != null ? L(` ; secteur : ${fmt(sec)}`, `؛ القطاع: ${fmt(sec)}`) : ""}${target}`
        : sameSign ? L(` (${signed(g.v / before!.v - 1)} sur un an)`, ` (${signed(g.v / before!.v - 1)} مقارنة بالسنة السابقة)`) : before ? L(` (${fmt(before.v)} en ${y - 1})`, ` (${fmt(before.v)} سنة ${y - 1})`) : "";
      const to = years.length > 1 ? Math.max(...years) : y;
      const from = p.from ?? (p.last ? to - p.last + 1 : years.length > 1 ? Math.min(...years) : to - 7);
      const list = evolution ? ys.filter((yy) => yy >= from && yy <= to).map((yy) => `${yy} : ${fmt(get(one.id, yy)!.v)}`) : undefined;
      const loss = metric.key === "RN" && g.v < 0 ? L(" (perte)", " (خسارة)") : "";
      return res({ ok: true, text: L(`${label} de ${one.nom} en ${y} : ${fmt(g.v)}${loss}${extra}.`, `${label} لـ${one.nom} سنة ${y}: ${fmt(g.v)}${loss}${extra}.`), list,
        sources: [efSrc(g.url, y)], page: `analyse/?societe=${one.id}&exercice=${y}`,
        suggestions: ar ? [`تطور ${label} لـ${one.nom}`, `ترتيب الشركات حسب ${label}`, `مقارنة ${one.nom} و ${one.id === 11 ? "STAR" : "COMAR"}`] : [`Évolution : ${label.toLowerCase()} de ${one.nom}`, `Classement par ${label.toLowerCase()}`, `Comparer ${one.nom} et ${one.id === 11 ? "STAR" : "COMAR"}`] });
    }

    // sans société : classement (par défaut) ou valeur du secteur
    const allYears = [...new Set(Object.values(kb.ef).flatMap((ys) => Object.keys(ys).map(Number)))].sort((a, b) => b - a);
    const y = years[0] ?? allYears.find((yy) => kb.companies.filter((c) => get(c.id, yy)).length >= 5) ?? allYears[0]!;
    const qs = p.tokens.join(" ");
    const asc = w.rankLow ? !(LOWER_BETTER.has(metric.key) && /pire|اسوا/.test(qs)) : LOWER_BETTER.has(metric.key) && /meilleur|افضل|best/.test(qs);
    const rows = kb.companies.map((c) => ({ c, g: get(c.id, y) })).filter((r) => r.g).sort((a, b) => (asc ? a.g!.v - b.g!.v : b.g!.v - a.g!.v));
    const sec = sector(y);
    if (evolution && !rank && Object.keys(kb.secteur).length) {
      const ys = Object.keys(kb.secteur).map(Number).sort().slice(-10);
      return res({ ok: true, text: L(`${label} du secteur (sociétés dont les états financiers sont lus) :`, `${label} للقطاع (الشركات المقروءة قوائمها):`), list: ys.map((yy) => (sector(yy) != null ? `${yy} : ${fmt(sector(yy)!)}` : null)).filter((x): x is string => !!x), sources: [], page: "analyse/" });
    }
    if (!rows.length) return res({ ok: false, text: "", sources: [], page: "analyse/" });
    const head = rank || w.company
      ? L(`${asc ? "Classement (du plus bas au plus haut)" : "Classement"} par ${label.toLowerCase()} en ${y}${target} :`, `ترتيب الشركات حسب ${label} سنة ${y}${target}:`)
      : L(`${label} en ${y}${sec != null ? ` — ensemble du secteur : ${fmt(sec)}` : ""}${target}. Valeurs les plus élevées :`, `${label} سنة ${y}${sec != null ? ` — مجموع القطاع: ${fmt(sec)}` : ""}${target}. أعلى القيم:`);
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
      return res({ ok: true, text: L("Comparaison (dernier exercice lu de chaque société) :", "مقارنة (آخر سنة مقروءة لكل شركة):"),
        table: { head: ["", ...ps.map((x) => x.c.nom)], rows: [
          [L("Exercice", "السنة"), ...ps.map((x) => String(x.y ?? "—"))],
          [L("Primes émises", "الأقساط الصادرة"), ...ps.map((x) => v(x.e?.p.CA, money))],
          [L("Résultat net", "النتيجة الصافية"), ...ps.map((x) => v(x.e?.p.RN, money))],
          [L("Capitaux propres", "الأموال الذاتية"), ...ps.map((x) => v(x.e?.p.CP, money))],
          ["ROE", ...ps.map((x) => v(x.e?.r.roe, (f) => pct(f)))],
          [L("Ratio combiné", "النسبة المجمعة"), ...ps.map((x) => v(x.e?.r.combine, (f) => pct(f)))],
          [L("Sinistralité", "نسبة الحوادث"), ...ps.map((x) => v(x.e?.r.sp, (f) => pct(f)))],
          [L(`Part de marché ${kb.parts[0]?.annee ?? ""}`, `الحصة في السوق ${kb.parts[0]?.annee ?? ""}`), ...ps.map((x) => (x.sh ? `${n(Number(x.sh.pct), 2)} %` : "—"))],
        ] },
        sources: ps.filter((x) => x.e).map((x) => efSrc(x.e!.url, `${x.c.nom} ${x.y}`)), page: `comparateur/?societes=${companies.map((c) => c.id).join(",")}` });
    }
    const pr = profile(one);
    const lines: string[] = [];
    const typ: Record<string, [string, string]> = { vie: ["assurance vie", "تأمين على الحياة"], non_vie: ["assurance non vie", "تأمين على غير الحياة"], mixte: ["assurance vie et non vie", "تأمين على الحياة وغير الحياة"], reassurance: ["réassurance", "إعادة التأمين"] };
    if (pr.e) {
      const e = pr.e;
      if (e.p.CA) lines.push(L(`Primes émises ${pr.y} : ${money(Number(e.p.CA))}`, `الأقساط الصادرة ${pr.y}: ${money(Number(e.p.CA))}`));
      if (e.p.RN) lines.push(L(`Résultat net ${pr.y} : ${money(Number(e.p.RN))}`, `النتيجة الصافية ${pr.y}: ${money(Number(e.p.RN))}`));
      if (e.p.CP) lines.push(L(`Capitaux propres : ${money(Number(e.p.CP))}`, `الأموال الذاتية: ${money(Number(e.p.CP))}`));
      if (e.r.roe) lines.push(L(`ROE : ${pct(Number(e.r.roe))}`, `مردودية الأموال الذاتية: ${pct(Number(e.r.roe))}`));
      if (e.r.combine) lines.push(L(`Ratio combiné : ${pct(Number(e.r.combine))}`, `النسبة المجمعة: ${pct(Number(e.r.combine))}`));
    }
    if (pr.sh) lines.push(L(`Part de marché ${kb.parts[0]!.annee} : ${n(Number(pr.sh.pct), 2)} % (CGA)`, `الحصة في السوق ${kb.parts[0]!.annee}: ${n(Number(pr.sh.pct), 2)} %`));
    if (pr.ag) lines.push(L(`Agents généraux ${kb.agents[0]!.annee} : ${pr.ag.total}`, `الوكلاء ${kb.agents[0]!.annee}: ${pr.ag.total}`));
    if (one.cotee != null) lines.push(one.cotee ? L("Cotée à la Bourse de Tunis", "مدرجة في بورصة تونس") : L("Non cotée", "غير مدرجة"));
    if (one.site) lines.push(L(`Site : ${one.site}`, `الموقع: ${one.site}`));
    const t = one.type ? typ[one.type] : undefined;
    return res({ ok: true, text: L(`${one.nom}${t ? ` (${t[0]})` : ""} — l'essentiel :`, `${one.nom}${t ? ` (${t[1]})` : ""} — أهم الأرقام:`), list: lines,
      sources: [...(pr.e ? [efSrc(pr.e.url, pr.y!)] : []), ...(pr.sh ? [{ url: kb.parts[0]!.url, label: `CGA ${kb.parts[0]!.annee}` }] : [])], page: `compagnies/${one.id}/`, suggestions: sugg(one.id) });
  }

  // ——— rien de reconnu dans les données : recherche dans les rapports
  return res({ ok: false, text: "", sources: [], search: p.free.length ? p.free : undefined, suggestions: sugg() });
}

function defineMetric(m: MetricDef, kb: Kb, locale: Locale): (Omit<Answer, "ctx"> & { label: string }) | null {
  const ar = locale === "ar";
  const L = (fr: string, a: string) => (ar ? a : fr);
  const pn = (codes: string[]) => codes.map((c) => L(kb.postes[c]?.fr ?? c, kb.postes[c]?.ar ?? c)).join(" + ");
  if (m.kind === "ratio") {
    const r = kb.ratios.find((x) => x.code === m.key);
    if (!r) return null;
    const num = pn(r.num) + (r.moins.length ? ` − ${pn(r.moins)}` : "");
    const formula = `${L(r.fr, r.ar)} = (${num}) / (${pn(r.den)})${r.coef && r.coef !== "1" ? ` × ${r.coef}` : ""}`;
    const y = Object.keys(kb.secteur).sort().at(-1);
    const sec = y ? kb.secteur[y]?.r[r.code] : undefined;
    const sv = sec != null ? (r.unit === "x" ? `${fmtNumber(Number(sec), locale, 2)} x` : `${fmtNumber(Number(sec) * 100, locale, 1)} %`) : null;
    const secTxt = sv ? L(`Valeur du secteur en ${y} : ${sv}.`, `قيمة القطاع سنة ${y}: ${sv}.`) : "";
    const extra: Record<string, [string, string]> = {
      combine: ["Sinistralité + taux de frais : sous 100 %, l'activité d'assurance est bénéficiaire avant les produits financiers.", "نسبة الحوادث + نسبة المصاريف: أقل من 100 % يعني أن نشاط التأمين رابح قبل المداخيل المالية."],
      sp: ["Part des primes acquises consommée par les sinistres.", "حصة الأقساط المكتسبة التي تستهلكها الحوادث."],
      roe: ["Rentabilité pour l'actionnaire : résultat net rapporté aux capitaux propres.", "مردودية المساهم: النتيجة الصافية مقسومة على الأموال الذاتية."],
      tms: ["Solidité financière : marge de solvabilité disponible rapportée au minimum réglementaire.", "الصلابة المالية: هامش الملاءة المتوفر مقارنة بالحد الأدنى القانوني."],
    };
    const ex = extra[r.code];
    return { ok: true, label: L(r.fr, r.ar).toLowerCase(), text: `${ex ? `${L(ex[0], ex[1])} ` : ""}${L("Formule", "الصيغة")} : ${formula}.${r.cible ? L(` Repère : ${r.cible}.`, ` المرجع: ${r.cible}.`) : ""} ${secTxt}`.trim(),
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
  const fixed: Record<string, [string, string, string, string]> = {
    share: ["part de marché", "Part de marché : primes nettes d'une société divisées par le total des primes des sociétés d'assurance directe publié par le CGA.", "الحصة في السوق", "الحصة في السوق: الأقساط الصافية للشركة مقسومة على مجموع أقساط شركات التأمين المباشر المنشور من الهيئة العامة للتأمين."],
    hhi: ["concentration", "Indice de Herfindahl-Hirschman : somme des carrés des parts de marché (en %). Sous 1 500 le marché est peu concentré, au-dessus de 2 500 il est très concentré.", "التركيز", "مؤشر هرفيندال-هيرشمان: مجموع مربعات الحصص في السوق (%). أقل من 1500 سوق قليل التركيز، وأكثر من 2500 شديد التركيز."],
    agents: ["agents", "Agent général d'assurance : intermédiaire agréé qui vend les contrats d'une société d'assurance. Le CGA publie chaque année leur nombre par gouvernorat et par société.", "الوكلاء", "وكيل التأمين: وسيط معتمد يبيع عقود شركة تأمين. تنشر الهيئة العامة للتأمين عددهم سنويًا حسب الولاية والشركة."],
  };
  const f = fixed[m.kind];
  if (f) return { ok: true, label: L(f[0], f[2]), text: L(f[1], f[3]), sources: [], page: "methodologie/" };
  const mk = kb.marche[`${m.key}.total`];
  if (m.kind === "market" && mk) return { ok: true, label: L(mk.fr, mk.ar).toLowerCase(), text: `${L(mk.fr, mk.ar)} : ${mk.def}`, sources: [], page: "marche/" };
  return null;
}
