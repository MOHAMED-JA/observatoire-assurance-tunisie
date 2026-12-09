// Assistant de questions FR / AR, à règles (sans IA ni service payant) : la question est découpée en
// mots-clés (indicateur, société, année, gouvernorat) et la réponse est lue dans les données publiées,
// toujours avec sa source. Une question non reconnue reçoit « non compris », jamais une réponse inventée.
import { fmtNumber, type Locale } from "./format";

export interface KbCompany { id: number; nom: string; keys: string[] }
export interface KbSource { url: string; label: string; page?: number | null }
export interface Kb {
  companies: KbCompany[];
  /** postes des états financiers, en dinars : CA, RN, RT, CP, TA */
  ef: Record<string, Record<string, { postes: Record<string, string>; url: string }>>;
  parts: { annee: number; url: string; nb: number; parts: { id: number; mdt: string; pct: string }[] }[];
  marche: { annee: string; valeur: string; url: string }[];
  agents: { annee: number; url: string; page: number; total: number; gouv: { code: string; fr: string; ar: string; total: number }[]; societes: { id: number | null; nom: string; total: number }[] } | null;
  taux: { code: string; fr: string; ar: string; unite: string; date: string; valeur: string; url: string }[];
}
export interface Answer {
  ok: boolean;
  text: string;
  list?: string[];
  source?: KbSource;
  /** page du site où voir le détail (chemin après la langue) */
  page?: string;
}

/** Texte comparable : sans accents, sans voyelles arabes, alef / ta marbouta / alif maqsura unifiés. */
export function norm(s: string): string {
  return s.normalize("NFKD").replace(/[̀-ًͯ-ٰٟٕٔ]/g, "")
    .replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ـ/g, "")
    .toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, " ").trim();
}
const has = (q: string, words: string[]) => words.some((w) => q.includes(norm(w)));

// noms arabes usuels des sociétés (translittérations courantes)
export const AR_ALIASES: Record<string, string[]> = {
  STAR: ["ستار"], COMAR: ["كومار"], ASTREE: ["استري", "أستري"], GAT: ["جات", "قات"], "GAT VIE": ["جات للحياه", "جات حياه"],
  CARTE: ["كارت"], "CARTE VIE": ["كارت للحياه", "كارت حياه"], MAGHREBIA: ["المغاربيه", "مغاربيه"],
  "MAGHREBIA VIE": ["المغاربيه للحياه", "مغاربيه حياه"], BH: ["بي اتش", "بنك الاسكان"], BNA: ["بي ان ا", "البنك الوطني الفلاحي"],
  "LLOYD TUNISIEN": ["لويد التونسي", "لويد"], "LLOYD VIE": ["لويد للحياه", "لويد حياه"], "AL BARAKA": ["البركه"],
  "AT TAKAFULIA": ["التكافليه"], "ZITOUNA TAKAFUL": ["الزيتونه تكافل", "الزيتونه"], HAYETT: ["حياه"], COTUNACE: ["كوتوناس"],
  CTAMA: ["الصندوق التونسي للتامين التعاوني الفلاحي"], MAE: ["التعاونيه للتامين للتعليم"], "TUNIS RE": ["تونس لاعاده التامين", "تونس ري"],
  BIAT: ["بيات"], UIB: ["يو اي بي"], ATTIJARI: ["التجاري"],
};

/** Société citée : la clé la plus longue qui apparaît comme mot entier (« maghrebia vie » avant « maghrebia »). */
export function findCompany(q: string, companies: KbCompany[]): KbCompany | undefined {
  const padded = ` ${q} `;
  let best: { c: KbCompany; len: number } | undefined;
  for (const c of companies) {
    for (const k of c.keys) {
      const key = norm(k);
      if (key.length < 2) continue;
      // en arabe, la préposition collée (لستار، بكومار) est admise
      const hit = padded.includes(` ${key} `) || new RegExp(`\\s[لبو]${key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s`).test(padded);
      if (hit && (!best || key.length > best.len)) best = { c, len: key.length };
    }
  }
  return best?.c;
}

export function findYear(q: string): number | undefined {
  const m = q.match(/\b(19[89]\d|20\d\d)\b/);
  return m ? Number(m[1]) : undefined;
}

const METRICS: { code: string; fr: string; ar: string; words: string[] }[] = [
  { code: "RN", fr: "Résultat net", ar: "النتيجة الصافية", words: ["resultat net", "benefice", "perte", "النتيجه الصافيه", "الربح", "الارباح"] },
  { code: "RT", fr: "Résultat technique", ar: "النتيجة الفنية", words: ["resultat technique", "النتيجه الفنيه"] },
  { code: "CP", fr: "Capitaux propres", ar: "الأموال الذاتية", words: ["capitaux propres", "fonds propres", "الاموال الذاتيه"] },
  { code: "TA", fr: "Total du bilan", ar: "مجموع الموازنة", words: ["total bilan", "total du bilan", "bilan", "مجموع الموازنه", "الموازنه"] },
  { code: "CA", fr: "Primes émises", ar: "الأقساط الصادرة", words: ["primes emises", "primes", "chiffre d affaires", "الاقساط", "رقم المعاملات"] },
];

const SHARE = ["part de marche", "parts de marche", "leader", "حصه", "الحصه", "حصص"];
const AGENTS = ["agent", "agents", "وكيل", "وكلاء", "الوكلاء"];
const COUNT = ["combien de societes", "nombre de societes", "combien de compagnies", "nombre de compagnies", "عدد الشركات", "كم شركه", "كم عدد الشركات"];
const MARKET = ["marche", "secteur", "السوق", "القطاع"];
const SUPER = ["plus grand", "plus grande", "premier", "premiere", "leader", "classement", "top", "اكبر", "الاولي", "الاول", "ترتيب"];
const RATES: { code: string; words: string[] }[] = [
  { code: "TAUX_DIRECTEUR", words: ["taux directeur", "المديريه", "الفائده المديريه"] },
  { code: "TMM", words: ["tmm", "taux moyen du marche monetaire", "السوق النقديه"] },
  { code: "IPC_GLISSEMENT", words: ["inflation", "التضخم"] },
  { code: "FX_EUR", words: ["euro", "الاورو", "اليورو"] },
  { code: "FX_USD", words: ["dollar", "الدولار"] },
];

export function answer(question: string, kb: Kb, locale: Locale): Answer {
  const q = ` ${norm(question)} `;
  const ar = locale === "ar";
  const n = (v: number, d = 1) => fmtNumber(v, locale, d) ?? String(v);
  const mdt = ar ? "م.د" : "MDT";
  const notFound: Answer = { ok: false, text: "" };
  const company = findCompany(q, kb.companies);
  const year = findYear(q);

  // taux et macroéconomie (BCT, INS)
  for (const r of RATES) {
    if (!has(q, r.words)) continue;
    const t = kb.taux.find((x) => x.code === r.code);
    if (!t) return notFound;
    const unit = t.unite === "%" ? " %" : ` ${t.unite}`;
    return { ok: true, text: `${ar ? t.ar : t.fr} : ${n(Number(t.valeur), 2)}${unit} (${t.date})`, source: { url: t.url, label: t.url.includes("ins.tn") ? "INS" : "BCT" }, page: "taux/" };
  }

  // nombre de sociétés
  if (has(q, COUNT)) {
    const last = kb.parts[0];
    const text = ar
      ? `يتابع المرصد ${kb.companies.length} شركة.${last ? ` نشرت الهيئة العامة للتأمين أقساط ${last.nb} شركة تأمين مباشر لسنة ${last.annee}.` : ""}`
      : `L'observatoire suit ${kb.companies.length} sociétés.${last ? ` Le CGA publie les primes de ${last.nb} sociétés d'assurance directe pour ${last.annee}.` : ""}`;
    return { ok: true, text, source: last ? { url: last.url, label: "CGA" } : undefined, page: "compagnies/" };
  }

  // agents généraux (rapport annuel du CGA)
  if (has(q, AGENTS)) {
    const a = kb.agents;
    if (!a) return notFound;
    const src = { url: a.url, label: `CGA ${a.annee}`, page: a.page };
    const g = a.gouv.find((x) => q.includes(` ${norm(x.fr)} `) || q.includes(norm(x.ar)));
    if (g) {
      return { ok: true, text: ar ? `${g.ar}: ${g.total} وكيل تأمين سنة ${a.annee}.` : `${g.fr} : ${g.total} agents généraux d'assurance en ${a.annee}.`, source: src, page: "agents/" };
    }
    if (company) {
      const s = a.societes.find((x) => x.id === company.id);
      if (!s) return { ok: false, text: "", source: src };
      return { ok: true, text: ar ? `${company.nom}: ${s.total} وكيل تأمين سنة ${a.annee}.` : `${company.nom} : ${s.total} agents généraux en ${a.annee}.`, source: src, page: "agents/" };
    }
    return { ok: true, text: ar ? `${a.total} وكيل تأمين في تونس سنة ${a.annee}.` : `${a.total} agents généraux d'assurance en Tunisie en ${a.annee}.`, source: src, page: "agents/" };
  }

  // part de marché (CGA, primes nettes des sociétés d'assurance directe)
  if (has(q, SHARE) || (has(q, SUPER) && !METRICS.some((m) => has(q, m.words)))) {
    const y = kb.parts.find((p) => p.annee === year) ?? (year ? undefined : kb.parts[0]);
    if (!y) return notFound;
    const src = { url: y.url, label: `CGA ${y.annee}` };
    const name = (id: number) => kb.companies.find((c) => c.id === id)?.nom ?? String(id);
    if (company) {
      const p = y.parts.find((x) => x.id === company.id);
      if (!p) return { ok: false, text: "", source: src };
      const rank = y.parts.findIndex((x) => x.id === company.id) + 1;
      return { ok: true, text: ar
        ? `حصة ${company.nom} في السوق سنة ${y.annee}: ${n(Number(p.pct), 2)} % (${n(Number(p.mdt))} ${mdt}، المرتبة ${rank}).`
        : `Part de marché de ${company.nom} en ${y.annee} : ${n(Number(p.pct), 2)} % (${n(Number(p.mdt))} ${mdt} de primes nettes, ${rank}e rang).`, source: src, page: "marche/" };
    }
    const top = y.parts.slice(0, 5);
    return { ok: true, text: ar
      ? `أكبر حصة في السوق سنة ${y.annee}: ${name(top[0]!.id)} (${n(Number(top[0]!.pct), 2)} %).`
      : `Plus grande part de marché en ${y.annee} : ${name(top[0]!.id)} (${n(Number(top[0]!.pct), 2)} % des primes nettes).`,
    list: top.map((p, i) => `${i + 1}. ${name(p.id)} : ${n(Number(p.pct), 2)} %`), source: src, page: "marche/" };
  }

  // primes du marché (CGA)
  if (!company && has(q, MARKET) && has(q, ["prime", "primes", "chiffre d affaires", "الاقساط", "رقم المعاملات"])) {
    const s = kb.marche.find((x) => x.annee === String(year)) ?? (year ? undefined : kb.marche.at(-1));
    if (!s) return notFound;
    return { ok: true, text: ar ? `الأقساط الصافية للسوق سنة ${s.annee}: ${n(Number(s.valeur))} ${mdt}.` : `Primes nettes du marché en ${s.annee} : ${n(Number(s.valeur))} ${mdt}.`, source: { url: s.url, label: "CGA" }, page: "marche/" };
  }

  // postes des états financiers (CMF)
  const metric = METRICS.find((m) => has(q, m.words));
  if (metric && company) {
    const years = kb.ef[String(company.id)] ?? {};
    const y = year ?? Math.max(...Object.keys(years).filter((k) => years[k]!.postes[metric.code]).map(Number));
    const ex = years[String(y)];
    const v = ex?.postes[metric.code];
    if (!ex || v === undefined) return { ok: false, text: "", page: `analyse/?societe=${company.id}` };
    const val = Number(v) / 1e6;
    return { ok: true, text: ar
      ? `${metric.ar} لـ${company.nom} سنة ${y}: ${n(val)} ${mdt} (القوائم المالية).`
      : `${metric.fr} de ${company.nom} en ${y} : ${n(val)} ${mdt} (états financiers).`,
    source: { url: ex.url, label: `CMF ${y}` }, page: `analyse/?societe=${company.id}&exercice=${y}` };
  }
  if (metric && has(q, SUPER)) {
    const y = year ?? Math.max(...Object.values(kb.ef).flatMap((ys) => Object.keys(ys).filter((k) => ys[k]!.postes[metric.code]).map(Number)));
    const rows = kb.companies.map((c) => ({ c, v: kb.ef[String(c.id)]?.[String(y)]?.postes[metric.code] }))
      .filter((r): r is { c: KbCompany; v: string } => r.v !== undefined).sort((a, b) => Number(b.v) - Number(a.v)).slice(0, 5);
    if (!rows.length) return notFound;
    return { ok: true, text: ar ? `${metric.ar} سنة ${y} (الشركات المودعة لقوائمها المالية):` : `${metric.fr} en ${y} (sociétés ayant déposé leurs états financiers) :`,
      list: rows.map((r, i) => `${i + 1}. ${r.c.nom} : ${n(Number(r.v) / 1e6)} ${mdt}`), source: { url: kb.ef[String(rows[0]!.c.id)]![String(y)]!.url, label: `CMF ${y}` }, page: "analyse/" };
  }
  if (company) return { ok: true, text: ar ? `${company.nom}: انظر صفحة الشركة.` : `${company.nom} : voir la fiche de la société.`, page: `compagnies/${company.id}/` };
  return notFound;
}
