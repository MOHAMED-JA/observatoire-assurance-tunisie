/**
 * Questions en langage courant (français, arabe, darija simple) → requête SQL lisible sur les tables
 * de la console (valeurs, entites, mesures, taux). Traduction à règles, gratuite et entièrement locale :
 * aucun modèle, aucun serveur. Ce qui n'est pas reconnu est dit franchement, rien n'est deviné.
 */
import { findCompanies, findPhrase, norm } from "./assistant";
import type { KbCompany } from "./assistant-kb";
import { BRANCHES, BRANCHES_EN, METRICS, METRICS_EN, WORDS, WORDS_EN } from "./assistant-lexicon";
import { TAUX_EN, measureLabel, unitLabel } from "./data-labels";

export type NlLocale = "fr" | "ar" | "en";

export interface NlMeasure { code: string; fr: string; ar: string; unite: string }
/** Couverture d'une mesure dans les données : entités présentes et exercices. */
export interface NlCoverage { secteur: boolean; marche: boolean; companies: boolean; min: number; max: number; entites: string[] }
export interface NlContext {
  mesures: NlMeasure[];
  coverage: Record<string, NlCoverage>;
  companies: KbCompany[];
  rates: { code: string; fr: string; unite: string }[];
}

export type NlResult =
  | { ok: true; sql: string; explain: string; measure: string }
  | { ok: false; reason: "empty" | "measure" | "unavailable"; explain: string };

/** Couverture de chaque mesure, calculée une fois depuis les lignes du fichier valeurs.json. */
export function coverageOf(lignes: [string, string, number, number | null][]): Record<string, NlCoverage> {
  const out: Record<string, NlCoverage> = {};
  for (const [m, e, y, v] of lignes) {
    if (v === null || v === undefined) continue;
    const c = (out[m] ??= { secteur: false, marche: false, companies: false, min: y, max: y, entites: [] });
    if (!c.entites.includes(e)) c.entites.push(e);
    if (e === "secteur") c.secteur = true;
    else if (e === "marche") c.marche = true;
    else if (/^c\d+$/.test(e)) c.companies = true;
    c.min = Math.min(c.min, y);
    c.max = Math.max(c.max, y);
  }
  return out;
}

// ————————————————————————————————————————— lexique

/** Indicateurs que le lexique de l'assistant ne couvre pas, ou qu'il faut lire autrement ici. */
const EXTRA: { id: string; phrases: string[] }[] = [
  { id: "x:penetration", phrases: ["taux de penetration", "penetration", "primes sur pib", "primes pib", "نسبه الاختراق", "الاختراق"] },
  { id: "x:densite", phrases: ["prime par habitant", "primes par habitant", "densite d assurance", "densite", "القسط لكل ساكن", "لكل ساكن"] },
  { id: "x:primes_nettes", phrases: ["primes nettes", "الاقساط الصافيه"] },
  { id: "x:total_directes", phrases: ["affaires directes", "total affaires directes", "العمليات المباشره"] },
];
const EXTRA_EN: Record<string, string[]> = {
  "x:penetration": ["penetration rate", "premiums to gdp"], "x:densite": ["premium per inhabitant", "premiums per inhabitant", "premium per capita", "insurance density", "density"],
  "x:primes_nettes": ["net premiums"], "x:total_directes": ["direct business", "total direct business"],
};
/** Libellés arabes des séries de taux (le fichier rates.json ne les porte qu'en français). */
const RATE_AR: Record<string, string> = {
  TAUX_DIRECTEUR: "نسبة الفائدة المديرية للبنك المركزي",
  TMM: "المعدل الشهري لنسبة السوق النقدية",
  TM_JOUR: "نسبة السوق النقدية (يومية)",
  FX_EUR: "سعر الصرف بين البنوك أورو/دينار",
  FX_USD: "سعر الصرف بين البنوك دولار/دينار",
  FX_MAD: "سعر الصرف بين البنوك درهم مغربي/دينار",
  FX_DZD: "سعر الصرف بين البنوك دينار جزائري/دينار تونسي",
  IPC_GLISSEMENT: "التضخم (الانزلاق السنوي لمؤشر الأسعار)",
  IPC_MENSUEL: "التضخم الشهري",
};
const SUPPORTED = new Set(["ef", "ratio", "cmf", "market", "share", "rate"]);
/** Mots qui désignent les états financiers CMF plutôt que les chiffres FTUSA. */
const EF_WORDS = ["etats financiers", "bilan", "comptes", "cmf", "acceptees", "القوائم الماليه", "financial statements", "balance sheet"];
const AVG_WORDS = ["moyenne", "moyen", "moyens", "en moyenne", "mediane", "average", "mean", "median", "متوسط", "معدل"];
const SINCE_WORDS = ["depuis", "a partir de", "apres", "since", "after", "from", "منذ", "ابتداء من"];
const UNTIL_WORDS = ["jusqu a", "jusqu en", "avant", "until", "up to", "before", "حتى", "الى غايه"];
const LATEST_WORDS = ["dernier exercice", "derniere annee", "dernieres donnees", "actuel", "actuellement", "aujourd hui", "cette annee", "latest year", "last year", "latest data", "this year", "currently", "اخر سنه", "حاليا"];

const tok = (p: string) => norm(p).split(" ").filter(Boolean);
function hit(tokens: string[], used: boolean[], phrases: string[]): { score: number; len: number; at: number[] } | null {
  let best: { score: number; len: number; at: number[] } | null = null;
  for (const p of phrases) {
    const pt = tok(p);
    if (!pt.length) continue;
    const h = findPhrase(tokens, used, pt, pt.length > 1 || pt[0]!.length > 5);
    if (!h || h.at.length < pt.filter((t) => t.length > 2).length) continue;
    const len = pt.join(" ").length;
    if (!best || h.score > best.score || (h.score === best.score && len > best.len)) best = { score: h.score, len, at: h.at };
  }
  return best;
}
const has = (tokens: string[], phrases: string[]) => hit(tokens, tokens.map(() => false), phrases) !== null;

// ————————————————————————————————————————— traduction

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;
const alias = (unit: string) => {
  const u = norm(unit);
  return u === "mdt" ? "valeur_mdt" : u === "%" ? "valeur_pct" : u === "dt" ? "valeur_dt" : u === "tnd" ? "valeur_tnd" : "valeur";
};
const T = {
  fr: {
    empty: "Écrivez une question, par exemple « primes de STAR depuis 2018 ».",
    measure: "Je n'ai pas reconnu d'indicateur dans la question. Nommez-en un : primes, part de marché, ROE, sinistralité, ratio combiné, résultat net, placements, taux directeur…",
    unavailable: "L'indicateur « {m} » existe mais n'a pas de valeur pour ce choix ({w}).",
    measureIs: "Indicateur : {m} ({u})",
    sector: "le secteur (total publié)",
    market: "le marché (comptes agrégés CGA)",
    allCo: "toutes les sociétés",
    years: "exercices {a} à {b}",
    since: "exercices depuis {a}",
    until: "exercices jusqu'à {b}",
    year: "exercice {a}",
    latest: "dernier exercice disponible",
    allYears: "tous les exercices",
    rankHigh: "classement décroissant, les {n} plus fortes valeurs",
    rankLow: "classement croissant, les {n} plus faibles valeurs",
    avg: "moyenne des sociétés par exercice",
    sum: "somme des sociétés par exercice",
    rate: "série mensuelle publiée par la BCT ou l'INS",
    branch: "branche {b}",
    note: "Traduction automatique à règles : relisez la requête, modifiable avant de l'exécuter.",
    seen: "J'ai reconnu {c}.",
    noData: "aucune valeur publiée pour {c} sur cet indicateur",
    sectorShort: "le secteur",
    descAll: "toutes les sociétés, de la plus haute valeur à la plus basse",
    ascAll: "toutes les sociétés, de la plus basse valeur à la plus haute",
    dYears: "de {a} à {b}",
    dSince: "depuis {a}",
    dUntil: "jusqu'à {b}",
    dYear: "année {a}",
    dAll: "toute la série",
  },
  ar: {
    empty: "اكتب سؤالًا، مثلًا « أقساط ستار منذ 2018 ».",
    measure: "لم أتعرّف على مؤشر في السؤال. اذكر واحدًا: الأقساط، الحصة في السوق، مردودية الأموال الذاتية، نسبة الحوادث، النسبة المجمعة، النتيجة الصافية، التوظيفات، نسبة الفائدة المديرية…",
    unavailable: "المؤشر « {m} » موجود لكن لا قيمة له لهذا الاختيار ({w}).",
    measureIs: "المؤشر: {m} ({u})",
    sector: "القطاع (المجموع المنشور)",
    market: "السوق (الحسابات المجمّعة للهيئة العامة للتأمين)",
    allCo: "كل الشركات",
    years: "السنوات المالية من {a} إلى {b}",
    since: "السنوات المالية منذ {a}",
    until: "السنوات المالية حتى {b}",
    year: "السنة المالية {a}",
    latest: "آخر سنة مالية متاحة",
    allYears: "كل السنوات المالية",
    rankHigh: "ترتيب تنازلي، أعلى {n} قيم",
    rankLow: "ترتيب تصاعدي، أدنى {n} قيم",
    avg: "متوسط الشركات حسب السنة المالية",
    sum: "مجموع الشركات حسب السنة المالية",
    rate: "سلسلة شهرية ينشرها البنك المركزي أو المعهد الوطني للإحصاء",
    branch: "فرع {b}",
    note: "ترجمة آلية بالقواعد: راجع الاستعلام، يمكن تعديله قبل تنفيذه.",
    seen: "تعرّفت على {c}.",
    noData: "لا قيمة منشورة لـ {c} في هذا المؤشر",
    sectorShort: "القطاع",
    descAll: "كل الشركات، من أعلى قيمة إلى أدناها",
    ascAll: "كل الشركات، من أدنى قيمة إلى أعلاها",
    dYears: "من {a} إلى {b}",
    dSince: "منذ {a}",
    dUntil: "حتى {b}",
    dYear: "سنة {a}",
    dAll: "كامل السلسلة",
  },
  en: {
    empty: "Type a question, for example “premiums of STAR since 2018”.",
    measure: "I did not recognise an indicator in the question. Name one: premiums, market share, ROE, loss ratio, combined ratio, net result, investments, key interest rate…",
    unavailable: "The indicator “{m}” exists but has no value for this choice ({w}).",
    measureIs: "Indicator: {m} ({u})",
    sector: "the sector (published total)",
    market: "the market (aggregate CGA accounts)",
    allCo: "all the companies",
    years: "years {a} to {b}",
    since: "years since {a}",
    until: "years up to {b}",
    year: "year {a}",
    latest: "latest year available",
    allYears: "all the years",
    rankHigh: "descending order, the {n} highest values",
    rankLow: "ascending order, the {n} lowest values",
    avg: "average of the companies by year",
    sum: "sum of the companies by year",
    rate: "monthly series published by the BCT or the INS",
    branch: "line of business {b}",
    note: "Automatic rule-based translation: read the query again, you can change it before running it.",
    seen: "I recognised {c}.",
    noData: "no published value for {c} on this indicator",
    sectorShort: "the sector",
    descAll: "all the companies, from the highest value to the lowest",
    ascAll: "all the companies, from the lowest value to the highest",
    dYears: "from {a} to {b}",
    dSince: "since {a}",
    dUntil: "up to {b}",
    dYear: "year {a}",
    dAll: "the whole series",
  },
};
const fillT = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ""));
const iso = (s: string, ar: boolean) => (ar ? `⁦${s}⁩` : s);

/** Traduit une question en SQL ; l'explication dit comment la question a été comprise. */
export function questionToSql(question: string, ctx: NlContext, locale: NlLocale = "fr"): NlResult {
  const t = T[locale];
  const ar = locale === "ar", en = locale === "en";
  const words = (k: keyof typeof WORDS) => (en ? [...(WORDS_EN[k] ?? []), ...WORDS[k]] : WORDS[k]);
  const tokens = norm(question).split(" ").filter(Boolean);
  if (!tokens.length) return { ok: false, reason: "empty", explain: t.empty };
  const used = tokens.map(() => false);
  const sep = ar ? "؛ " : en ? "; " : " ; ";

  // années (avant tout : « 2018 » ne doit pas être pris pour un nombre de sociétés)
  const years = tokens.map((w, i) => (/^(19|20)\d{2}$/.test(w) ? { y: Number(w), i } : null)).filter((x): x is { y: number; i: number } => !!x);
  years.forEach(({ i }) => (used[i] = true));
  const companies = findCompanies(tokens, used, ctx.companies);

  // indicateur
  let best: { id: string; score: number; len: number; at: number[] } | null = null;
  for (const m of [...EXTRA.map((e) => ({ ...e, kind: "x" })), ...METRICS.filter((m) => SUPPORTED.has(m.kind))]) {
    const h = hit(tokens, used, en ? [...(METRICS_EN[m.id] ?? EXTRA_EN[m.id] ?? []), ...m.phrases] : m.phrases);
    if (h && (!best || h.score > best.score || (h.score === best.score && h.len > best.len))) best = { id: m.id, ...h };
  }
  const branchHit = BRANCHES.map((b) => ({ b, h: hit(tokens, used, en ? [...(BRANCHES_EN[b.id] ?? []), ...b.phrases] : b.phrases) })).filter((x) => x.h).sort((a, b) => b.h!.len - a.h!.len)[0];
  // une branche seule (« automobile en 2024 ») veut dire le chiffre d'affaires de la branche
  if (!best && branchHit) best = { id: "ef:CA", score: 0, len: 0, at: [] };
  if (!best) return { ok: false, reason: "measure", explain: (companies.length ? fillT(t.seen, { c: companies.map((c) => iso(c.cle, ar)).join(ar ? "، " : ", ") }) + " " : "") + t.measure };
  const branch = branchHit?.b ?? null;

  const efWanted = has(tokens, EF_WORDS);
  const marketWord = has(tokens, words("market"));
  // « le plus faible » : l'expression la plus longue l'emporte sur « le plus »
  const free = tokens.map(() => false);
  const hi = hit(tokens, free, [...words("rankHigh"), "top", "premieres", "premiers", "classement", "اكبر", "اول"]);
  const lo = hit(tokens, free, [...words("rankLow"), "plus faible", "plus bas", "plus basse", "moins eleve", "moins elevee"]);
  const rankLow = !!lo && (!hi || lo.len >= hi.len);
  const rankHigh = !!hi && !rankLow;
  const avg = has(tokens, AVG_WORDS);
  const latest = has(tokens, LATEST_WORDS);

  // —— taux et change (table taux)
  if (best.id.startsWith("rate:")) {
    const code = best.id.slice(5);
    const r = ctx.rates.find((x) => x.code === code) ?? (code === "IPC_GLISSEMENT" ? ctx.rates.find((x) => x.code.startsWith("IPC")) : undefined);
    if (!r) return { ok: false, reason: "unavailable", explain: fillT(t.unavailable, { m: code, w: t.rate }) };
    const { where, label } = yearFilter("year(date)", years, tokens, t, ar, true);
    const sql = `SELECT date, valeur AS ${alias(r.unite)}\nFROM taux\nWHERE code = ${q(r.code)}${where}\nORDER BY date;`;
    return { ok: true, sql, measure: r.code, explain: [fillT(t.measureIs, { m: ar ? (RATE_AR[r.code] ?? r.fr) : en ? (TAUX_EN[r.code] ?? r.fr) : r.fr, u: r.unite }), t.rate, label].join(sep) };
  }

  // —— code de la mesure
  let code: string;
  const id = best.id;
  if (id === "x:penetration") code = "ftusa.penetration";
  else if (id === "x:densite") code = "ftusa.densite";
  else if (id === "x:total_directes") code = "branche.total_directes";
  else if (id === "x:primes_nettes") code = `cga.primes_nettes_marche.${branch?.market ?? "total"}`;
  else if (id === "share") code = "ftusa.part";
  else if (id.startsWith("ratio:") || id.startsWith("r:")) code = `ratio.${id.split(":")[1]}`;
  else if (id.startsWith("m:")) code = `cga.${METRICS.find((m) => m.id === id)!.key}.${branch?.market ?? "total"}`;
  else if (id.startsWith("cmf:")) code = `activite.${id.slice(4)}.${branch?.cmf ?? "total"}`;
  else if (id === "ef:CA") {
    // primes : par branche → CA de la branche ; « états financiers » → poste CMF ; sinon chiffres FTUSA
    if (branch) code = branch.id === "non_vie" ? "cga.primes_nettes_marche.non_vie" : `branche.${branch.id === "credit_export" ? "credit" : branch.id}`;
    else code = efWanted ? "poste.CA" : "ftusa.primes";
  } else code = `poste.${id.slice(3)}`;

  const m = ctx.mesures.find((x) => x.code === code);
  const cov = ctx.coverage[code];
  const label = m ? measureLabel(m, locale) : code;
  if (!m || !cov) return { ok: false, reason: "unavailable", explain: fillT(t.unavailable, { m: label, w: code }) };
  const col = alias(m.unite);
  const head = fillT(t.measureIs, { m: label, u: en ? unitLabel(m.unite, locale) : m.unite });
  const mesure = `v.mesure = ${q(code)}`;
  const { where: yWhere, label: yLabel, single } = yearFilter("v.annee", years, tokens, t, ar);

  // —— sociétés citées : série par société
  if (companies.length) {
    if (!cov.companies) return { ok: false, reason: "unavailable", explain: fillT(t.unavailable, { m: label, w: companies.map((c) => c.cle).join(ar ? "، " : ", ") }) };
    const withSector = marketWord && cov.secteur;
    const ids = [...companies.map((c) => q(`c${c.id}`)), ...(withSector ? [q("secteur")] : [])].join(", ");
    const lastY = latest && !years.length ? `\n  AND v.annee = (SELECT max(annee) FROM valeurs WHERE mesure = ${q(code)} AND entite IN (${ids}))` : "";
    const sql = `SELECT e.nom AS societe, v.annee, v.valeur AS ${col}\nFROM valeurs v JOIN entites e ON e.id = v.entite\nWHERE ${mesure} AND v.entite IN (${ids})${yWhere}${lastY}\nORDER BY v.annee, e.nom;`;
    const missing = companies.filter((c) => !cov.entites.includes(`c${c.id}`)).map((c) => iso(c.cle, ar));
    const who = [...companies.map((c) => iso(c.cle, ar)), ...(withSector ? [t.sectorShort] : [])].join(ar ? "، " : ", ");
    const parts = [head, who, lastY ? t.latest : yLabel];
    if (missing.length) parts.push(fillT(t.noData, { c: missing.join(ar ? "، " : ", ") }));
    return { ok: true, sql, measure: code, explain: parts.join(sep) };
  }

  // —— classement des sociétés
  const wantsRank = rankHigh || rankLow || (single && !marketWord && !avg) || (!cov.secteur && !cov.marche && !avg && years.length < 2);
  if (wantsRank && cov.companies) {
    const nTok = tokens.find((w, i) => !used[i] && /^\d{1,2}$/.test(w) && Number(w) >= 1 && Number(w) <= 50);
    const explicit = rankHigh || rankLow || !!nTok;
    const n = nTok ? Number(nTok) : explicit ? 10 : 50;
    const yearSql = single ? "" : `\n  AND v.annee = (SELECT max(annee) FROM valeurs WHERE mesure = ${q(code)} AND entite LIKE 'c%')`;
    const sql = `SELECT e.nom AS societe, v.annee, v.valeur AS ${col}\nFROM valeurs v JOIN entites e ON e.id = v.entite\nWHERE ${mesure} AND v.entite LIKE 'c%' AND v.valeur IS NOT NULL${single ? yWhere : yearSql}\nORDER BY v.valeur ${rankLow ? "ASC" : "DESC"}\nLIMIT ${n};`;
    const order = !explicit ? (rankLow ? t.ascAll : t.descAll) : fillT(rankLow ? t.rankLow : t.rankHigh, { n: iso(String(n), ar) });
    return { ok: true, sql, measure: code, explain: [head, ...(explicit ? [t.allCo] : []), single ? yLabel : t.latest, order].join(sep) };
  }

  // —— secteur ou marché publié
  if ((cov.secteur || cov.marche) && !avg) {
    const ent = cov.secteur ? "secteur" : "marche";
    const sql = `SELECT v.annee, v.valeur AS ${col}\nFROM valeurs v\nWHERE ${mesure} AND v.entite = ${q(ent)}${yWhere}\nORDER BY v.annee;`;
    return { ok: true, sql, measure: code, explain: [head, ent === "secteur" ? t.sector : t.market, yLabel].join(sep) };
  }

  // —— moyenne (ou somme pour les montants) des sociétés par exercice
  if (cov.companies) {
    const sum = !avg && norm(m.unite) === "mdt";
    const fn = sum ? `round(sum(v.valeur), 1) AS total_${col.replace("valeur_", "")}` : `round(avg(v.valeur), 2) AS moyenne_${col.replace("valeur_", "") || "valeur"}`;
    const sql = `SELECT v.annee, ${fn}, count(*) AS societes\nFROM valeurs v\nWHERE ${mesure} AND v.entite LIKE 'c%' AND v.valeur IS NOT NULL${yWhere}\nGROUP BY v.annee\nORDER BY v.annee;`;
    return { ok: true, sql, measure: code, explain: [head, sum ? t.sum : t.avg, yLabel].join(sep) };
  }
  return { ok: false, reason: "unavailable", explain: fillT(t.unavailable, { m: label, w: code }) };
}

function yearFilter(col: string, years: { y: number }[], tokens: string[], t0: (typeof T)["fr"], ar: boolean, dates = false) {
  const t = dates ? { years: t0.dYears, since: t0.dSince, until: t0.dUntil, year: t0.dYear, allYears: t0.dAll } : t0;
  const ys = [...new Set(years.map((x) => x.y))].sort((a, b) => a - b);
  const n = (y: number) => iso(String(y), ar);
  if (ys.length >= 2) return { where: `\n  AND ${col} BETWEEN ${ys[0]} AND ${ys[ys.length - 1]}`, label: fillT(t.years, { a: n(ys[0]!), b: n(ys[ys.length - 1]!) }), single: false };
  if (ys.length === 1) {
    if (has(tokens, SINCE_WORDS)) return { where: `\n  AND ${col} >= ${ys[0]}`, label: fillT(t.since, { a: n(ys[0]!) }), single: false };
    if (has(tokens, UNTIL_WORDS)) return { where: `\n  AND ${col} <= ${ys[0]}`, label: fillT(t.until, { b: n(ys[0]!) }), single: false };
    return { where: `\n  AND ${col} = ${ys[0]}`, label: fillT(t.year, { a: n(ys[0]!) }), single: true };
  }
  return { where: "", label: t.allYears, single: false };
}

export const NL_NOTE = { fr: T.fr.note, ar: T.ar.note, en: T.en.note };
