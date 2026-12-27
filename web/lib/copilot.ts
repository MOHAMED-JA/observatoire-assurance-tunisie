// Copilote vocal : comprend une phrase (dictée ou tapée) et dit quoi ouvrir. Règles locales, aucun service extérieur.
// Une phrase qui n'est ni un ordre ni une comparaison reste une question : elle va au moteur de l'assistant.
import { findCompanies, findPhrase, norm } from "./assistant";
import type { KbCompany } from "./assistant-kb";
import type { SiteLocale } from "./format";
import { PATHS, localeHref, type NavKey } from "./nav";

export type Command =
  | { kind: "stop" } | { kind: "back" }
  | { kind: "page"; key: NavKey; href: string; company?: number }
  | { kind: "company"; id: number; href: string }
  | { kind: "duel" | "merger"; a: number; b: number; year?: number; href: string }
  | { kind: "why"; subject: string; from?: number; to?: number; href: string }
  | { kind: "ask" };

const w = (s: string) => s.split("|").map((x) => norm(x).split(" "));
const STOP = w("stop|arrete|arreter|silence|tais toi|chut|توقف|اسكت|كفي|قف|quiet|be quiet|shut up");
const BACK = w("retour|reviens|page precedente|precedent|en arriere|ارجع|رجوع|الصفحه السابقه|go back|back|previous page");
const OPEN = w("ouvre|ouvrir|ouvrez|va|aller|allez|vas|affiche|afficher|affichez|montre|montrer|montrez|voir|page|rubrique|افتح|اذهب|اعرض|ارني|صفحه|قسم|open|go|show|display|view");
const COMPARE = w("compare|comparer|comparez|comparaison|duel|face a face|contre|versus|vs|قارن|مقارنه|مواجهه|ضد|against|head to head|comparison");
const MERGE = w("fusion|fusionne|fusionner|fusionnent|fusionnaient|fusionnait|fusionnons|reunir|reunissaient|اندماج|ادمج|دمج|اندمجت|اندمجتا|merge|merged|merger|merging");
const WHY = w("pourquoi|لماذا|علاش|why");
const CHANGE = w("augmente|augmentent|augmentation|baisse|baissent|baisser|progresse|recule|diminue|monte|hausse|change|varie|variation|evolution|evolue|primes|chiffre|ارتفع|ارتفعت|انخفض|انخفضت|تغير|تغيرت|زادت|تراجع|تراجعت|الاقساط|اقساط|rise|risen|rose|fall|fell|fallen|drop|dropped|grow|grown|grew|increase|increased|decrease|decreased|changed|premiums");
/** Mots sans portée : ils n'empêchent pas de reconnaître un ordre. */
const FILLER = new Set(norm("le la les l de du des d un une a au aux en et ou sur pour par avec moi nous me s il te vous plait stp svp merci je veux voudrais peux tu est ce que qu entre dans annee exercice compagnie compagnies societe societes assurance assurances groupe branche secteur marche si on elles ils se deux ont a t elle il ces cette cet ma mon site rubrique page fiche profil "
  + "من في الي على و مع بين سنه عام شركه شركتي شركات فرع بطاقه هل لو من فضلك لي the an of to and with between me please in for i want would like can you company companies insurance year what if were did has have is it does do tab section").split(" "));

/** Autres façons de nommer une rubrique (le nom affiché dans le menu est ajouté par le site). */
const PAGE_WORDS: Partial<Record<NavKey, string>> = {
  home: "accueil|page d accueil|الرئيسيه|الصفحه الرئيسيه|home|home page", market: "marche|parts de marche|السوق|market", companies: "compagnies|liste des compagnies|les societes|الشركات|companies",
  compare: "comparateur|المقارنه|comparison", analysis: "analyse|analyse financiere|etats financiers|التحليل|analysis", benchmark: "benchmark|بنشمارك",
  agents: "agents|carte des agents|courtiers|intermediaires|الوكلاء|السماسره|brokers", regulation: "reglementation|lois|textes|code des assurances|circulaires|التشريع|القوانين|regulation|laws",
  stock: "bourse|البورصه|stock|stock exchange", rates: "taux|taux et macro|inflation|النسب|rates", press: "actualites|actualites du secteur|nouvelles|الاخبار|اخبار القطاع|news|sector news", news: "veille|publications|الرصد|publications watch", calendar: "calendrier|رزنامه|calendar",
  updates: "nouveautes|المستجدات|updates|what s new", dashboards: "tableaux de bord|لوحات القياده|dashboards", pins: "mon tableau de bord|لوحتي|my dashboard", assistant: "assistant|المساعد",
  builder: "graphiques|constructeur|الرسوم|charts", sql: "sql", simulator: "simulateur de scenarios|scenarios|السيناريوهات", fan: "projections|الاسقاطات", report: "rapport mensuel|rapport du mois|التقرير الشهري|monthly report",
  video: "video|video du mois|الفيديو|فيديو", presentation: "presentation|mode presentation|العرض", control: "salle de controle|غرفه المراقبه|control room", story: "recit|secteur en bref|القطاع باختصار|story",
  city: "ville|ville 3d|مدينه|city|3d city", copilot: "copilote|المساعد الصوتي|copilot",
  time: "machine a remonter le temps|الزمن|time machine", graph: "graphe|شبكه المعارف|knowledge graph",
  learn: "apprendre|cours d'assurance|grand livre|glossaire|exercices|تعلم|مسرد|learn|glossary", vintage: "donnees a une date|millesimes", morocco: "maroc|algerie|المغرب|الجزائر|morocco|algeria", motor: "auto|automobile|voiture|السيارات|سيارات|motor|car|cars",
  life: "vie|assurance vie|الحياه|life", health: "sante|maladie|groupe maladie|الصحه|المرض|health", duel: "duel|مواجهه|head to head", stress: "test de resistance|resistance|اختبار الصمود|stress test", goal: "calcul a rebours|a rebours|الحساب العكسي|work backwards", dinar: "voyage d un dinar|رحله دينار|journey of a dinar", detective: "detective|detective du marche|محقق السوق|market detective", factcheck: "detecteur de faux chiffres|verificateur|faux chiffres|كاشف الارقام الخاطئه|figure checker|fact check", myfigures: "mes chiffres|mes chiffres face au marche|ارقامي امام السوق|my figures", manager: "dirigez une compagnie|jeu|jeu de gestion|ادر شركه تامين|لعبه|run a company|game", merger: "fusion|simulateur de fusion|الاندماج|merger", why: "pourquoi ce chiffre a change|variations",
  search: "recherche|البحث|search", api: "donnees ouvertes|api|البيانات المفتوحه|open data", cite: "citer|kit presse|الاستشهاد|cite|press kit", proofs: "preuves|archives|الاثباتات|proofs",
  method: "methodologie|المنهجيه|methodology|method", sources: "sources|المصادر", legal: "mentions legales|البيانات القانونيه|legal notice",
};
const PAGES = (Object.entries(PAGE_WORDS) as [NavKey, string][]).flatMap(([k, s]) => w(s).map((p) => ({ k, p }))).sort((a, b) => b.p.join(" ").length - a.p.join(" ").length);
const BRANCH: [string, string][] = [["auto", "auto|automobile|السيارات|سيارات|motor|car"], ["sante", "sante|maladie|الصحه|المرض|health"], ["vie", "vie|الحياه|life"], ["incendie", "incendie|الحريق|حريق|fire"],
  ["transport", "transport|النقل|نقل|marine"], ["credit", "credit|القرض|الاعتماد"], ["agricole", "agricole|grele|betail|الفلاحي|البرد|hail|livestock"], ["risques_divers", "risques divers|مخاطر مختلفه|miscellaneous"]];
const BRANCH_WORDS = BRANCH.map(([k, s]) => [k, w(s)] as const);
/** Noms que les dictées écrivent souvent autrement. */
const HEARD: Record<string, string> = { gate: "gat", gatte: "gat", gath: "gat", ghat: "gat", stars: "star", starr: "star", biatte: "biat", komar: "comar", astre: "astree", lloyds: "lloyd", loyd: "lloyd", maghreb: "maghrebia" };

const LINK = new Set(["et", "avec", "contre", "versus", "vs", "and", "with", "against", "و", "مع", "ضد"]);

const exact = (tokens: string[], used: boolean[], phrase: string[]) => {
  const h = findPhrase(tokens, used, phrase, false);
  return h && h.at.length === phrase.length && h.at.every((x, i) => i === 0 || x === h.at[i - 1]! + 1) ? h.at : null;
};
/** Consomme toutes les occurrences des expressions de la liste ; vrai si au moins une est présente. */
function take(tokens: string[], used: boolean[], list: string[][]): boolean {
  let hit = false;
  for (const p of list) for (let at = exact(tokens, used, p); at; at = exact(tokens, used, p)) { at.forEach((i) => (used[i] = true)); hit = true; }
  return hit;
}

export interface CopilotScope { companies: KbCompany[]; /** compagnies présentes dans le Benchmark */ bench: number[]; benchYears: number[]; /** compagnies des tableaux par branche */ branchIds: number[] }

export function parseCommand(text: string, scope: CopilotScope, locale: SiteLocale): Command {
  const tokens = norm(text).split(" ").filter(Boolean).map((t) => HEARD[t] ?? t);
  if (!tokens.length) return { kind: "ask" };
  const none = () => tokens.map(() => false);
  const rest = (u: boolean[]) => tokens.filter((t, i) => !u[i] && !FILLER.has(t));
  const href = (k: NavKey, q?: Record<string, string | number | undefined>) => {
    const base = localeHref(locale, PATHS[k]);
    const s = new URLSearchParams(Object.entries(q ?? {}).filter((e): e is [string, string | number] => e[1] !== undefined).map(([a, b]) => [a, String(b)])).toString();
    return s ? `${base}${base.includes("?") ? "&" : "?"}${s}` : base;
  };

  let u = none();
  if (take(tokens, u, STOP) && !rest(u).length) return { kind: "stop" };
  u = none();
  if (take(tokens, u, BACK) && !rest(u).length) return { kind: "back" };

  u = none();
  const years = tokens.flatMap((t, i) => (/^(19|20)\d\d$/.test(t) ? ((u[i] = true), [Number(t)]) : [])).sort((x, y) => x - y);
  let cs = findCompanies(tokens, u, scope.companies);
  // « GAT et GAT VIE » : chaque nom est cherché de son côté du mot de liaison
  if (cs.length < 2) for (const [i, x] of tokens.entries()) {
    if (!LINK.has(x) || !i || i === tokens.length - 1) continue;
    const ul = u.map((_, j) => j >= i || /^(19|20)\d\d$/.test(tokens[j]!)), ur = u.map((_, j) => j <= i || /^(19|20)\d\d$/.test(tokens[j]!));
    const l = findCompanies(tokens, ul, scope.companies), r = findCompanies(tokens, ur, scope.companies);
    if (l.length === 1 && r.length === 1 && l[0]!.id !== r[0]!.id) { cs = [l[0]!, r[0]!]; u = u.map((_, j) => (j < i ? ul[j]! : j === i || ur[j]!)); break; }
  }
  const base = [...u];

  if (cs.length === 2 && cs.every((c) => scope.bench.includes(c.id))) {
    const [a, b] = [cs[0]!.id, cs[1]!.id];
    const year = years.length === 1 && scope.benchYears.includes(years[0]!) ? years[0] : undefined;
    const merge = take(tokens, u, MERGE);
    take(tokens, u, COMPARE); take(tokens, u, OPEN);
    // un mot restant (« le ROE de… ») précise la question : l'assistant y répond mieux. Une année sans comptes aussi.
    if (!rest(u).length && (years.length === 0 || year !== undefined)) {
      const kind = merge ? "merger" as const : "duel" as const;
      return { kind, a, b, year, href: href(kind, { a: `c${a}`, b: `c${b}`, y: year }) };
    }
  }

  u = [...base];
  if (take(tokens, u, WHY) && take(tokens, u, CHANGE) && years.length <= 2 && cs.length <= 1 && (!cs[0] || scope.branchIds.includes(cs[0].id))) {
    const br = BRANCH_WORDS.find(([, l]) => take(tokens, u, l))?.[0];
    const subject = cs[0] ? `c${cs[0].id}` : br ? `b:${br}` : "s";
    const to = years.at(-1), from = years.length === 2 ? years[0] : undefined;
    if (!(cs[0] && br) && !rest(u).length) return { kind: "why", subject, from, to, href: href("why", { s: subject === "s" ? undefined : subject, de: from, a: to }) };
  }

  u = [...base];
  const open = take(tokens, u, OPEN);
  const page = PAGES.find(({ p }) => { const at = exact(tokens, u, p); if (!at) return false; at.forEach((i) => (u[i] = true)); return true; });
  if (!rest(u).length && !years.length) {
    if (cs.length === 1 && page?.k === "benchmark" && scope.bench.includes(cs[0]!.id)) return { kind: "page", key: "benchmark", company: cs[0]!.id, href: href("benchmark", { e: `c${cs[0]!.id}` }) };
    if (cs.length === 1 && (!page || ["companies", "analysis"].includes(page.k))) return { kind: "company", id: cs[0]!.id, href: `/${locale}/compagnies/${cs[0]!.id}/` };
    if (!cs.length && page && (open || tokens.length <= 5)) return { kind: "page", key: page.k, href: href(page.k) };
  }
  return { kind: "ask" };
}
