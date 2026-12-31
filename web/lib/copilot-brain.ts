// Raisonnement du copilote et de l'assistant : questions que le moteur de recherche de valeurs (assistant.ts) ne sait pas
// traiter seul. Avis sur une compagnie, meilleure compagnie selon plusieurs critères, seuils, pertes, progressions, sommes,
// écarts, moyennes, poids d'une branche, état du marché, pays voisins, code des assurances, glossaire, actualités.
// Tout est calculé sur les données publiées, avec la source. Sans donnée, la réponse le dit et propose des questions proches.
import { METRICS, STOPWORDS, type MetricDef } from "./assistant-lexicon";
import { answer, norm, parse, type Answer, type Ctx, type Kb, type KbCompany, type KbSource } from "./assistant";
import { GLOSSAIRE } from "./apprendre";
import { byRecency } from "./news";
import { PROVISIONS } from "./code-provisions";
import { PROVISIONS_EN } from "./code-provisions-en";
import { RATIO_EN } from "./data-labels";
import { fmtNumber, pctSign, toNumber, unitM, type SiteLocale } from "./format";
import { compareAlgerie, compareMaroc, type Maroc } from "./maroc";
import { eventDay, eventTitle } from "./changes";
import { PATHS } from "./nav";
import type { ChangeEvent, Market, NewsItem } from "./types";

export interface Thought extends Omit<Answer, "ctx"> { ctx?: Ctx; /** phrases à dire, si différentes du texte */ say?: string[] }
export interface BrainOptions { kb: Kb; locale: SiteLocale; prev?: Ctx; load: (name: string) => Promise<unknown>; now?: Date }

// ————————————————————————————————————————— langue et dialecte

/** Tunisien (arabe ou lettres latines) → mots du lexique. */
const DIALECT: Record<string, string> = {
  تعويضات: "الحوادث", معيد: "اعاده", insurer: "company", insurers: "companies", leads: "leader", celui: "", celle: "", رابحه: "ربح", مردودها: "المردوديه", وكيلا: "وكيل", عامل: "موظف", خدام: "موظف", خدامه: "موظف",
  شنوه: "ما هي", شنيه: "ما هي", شنوا: "ما هي", شنيا: "ما هي", شكون: "من", قداش: "كم", قداه: "كم", كيفاش: "كيف", علاش: "لماذا", وقتاش: "متي", احسن: "افضل", خير: "افضل", باهيه: "جيده", فلوس: "اموال",
  كرهبه: "سياره", كراهب: "سيارات", الكراهب: "السيارات", الكرهبه: "السياره", برشا: "كثيرا", توا: "الان", نحب: "اريد", خسرت: "خساره", ربحت: "ربح",
  chkoun: "qui", chkon: "qui", "9adech": "combien", "9addech": "combien", "9adeh": "combien", kadech: "combien", gadech: "combien", kifech: "comment", kifesh: "comment", kifach: "comment", "3lech": "pourquoi", alech: "pourquoi",
  chnowa: "c est quoi", chnoua: "c est quoi", chnia: "c est quoi", chneya: "c est quoi", ahsen: "meilleure", a7sen: "meilleure", akber: "plus grande", akbar: "plus grande", flous: "argent", karhba: "voiture", chariket: "compagnie", charika: "compagnie", charket: "compagnie", rib7: "benefice", khsara: "perte",
};
export const plain = (s: string) => norm(s).split(" ").map((t) => DIALECT[t] ?? t).join(" ").replace(/ {2,}/g, " ").trim().replace(/اكثر شركه (ربح|خساره)/, (_, w: string) => (w === "ربح" ? "الشركه الاكبر ربح" : "شركات خساره")).replace(/\b(le|la|les) (moins|plus) (solides?|solvables?)\b/, "plus $2 marge de solvabilite").replace("plus moins marge", "plus faible marge").replace("plus plus marge", "plus forte marge").replace(/\b(most|least) (solid|solvent)\b/, (_, a: string) => `${a === "most" ? "highest" : "lowest"} solvency margin`).replace(/\bnumero (un|1)\b/, "plus grande compagnie").replace(/\bnumber (one|1)\b/, "largest company")
  .replace(/\b(fais |faites |donne |donnez )?(moi )?(un |le )?(topo|portrait) (sur|de|du|d)\b/, (m, ...g) => (/\b(marche|secteur)\b/.test(g.at(-1) as string) ? "resume du" : "que penses tu de"))
  .replace(/\bdans quel(le)?s? (domaine|activite|metier|specialite)s?\b/, "quelles branches");

const EN_WORDS = new Set("what which who whose how is are was were the of does do did has have many much company companies insurer insurers market premiums tell about me your you can show give between largest biggest best worst why where when should".split(" "));
const FR_WORDS = new Set("le la les des du est sont quel quelle quels quelles qui que quoi combien comment pourquoi une un en et au aux dans sur pour avec je tu il elle on nous vous ce cette".split(" "));
/** Langue de la question : on répond dans la langue de celui qui parle, pas seulement dans celle de la page. */
export function questionLang(text: string, page: SiteLocale): SiteLocale {
  if ((text.match(/[؀-ۿ]/g) ?? []).length >= 3) return "ar";
  const t = norm(text).split(" ");
  const en = t.filter((x) => EN_WORDS.has(x)).length, fr = t.filter((x) => FR_WORDS.has(x)).length;
  if (en >= 2 && en > fr) return "en";
  if (fr >= 1 && fr > en) return "fr";
  return page;
}

// ————————————————————————————————————————— recherche dans les textes du site

const stem = (t: string) => (/[؀-ۿ]/.test(t) ? t.replace(/^(وال|بال|لل|ال|و|ب|ل)(?=.{3})/, "").replace(/(ات|ين|ون|ه|ها|ي)$/, "").slice(0, 5) : t.replace(/(ements?|ations?|ations|tion|ment|er|ez|es|e|s|ing|ed)$/, "").slice(0, 6));
const NOISE = new Set("voiture voitures car cars assurance assurances assureur contrat contrats insurance contract policy تامين التامين عقد العقد faire fait dois doit puis avoir etre cas chose savoir veux loi dit article code quand combien temps jours delai delais law say when must اريد القانون".split(" "));
const words = (s: string) => plain(s).split(" ").filter((t) => t.length >= 3 && !STOPWORDS.has(t) && !NOISE.has(t) && !/^\d+$/.test(t)).map(stem).filter((t) => t.length >= 3);

/** Mots courants → mots du texte officiel. */
const LAW_SYNONYMS: [RegExp, string][] = [
  [/\b(annul|quitter|arreter|rompre|resili|cancel|terminat)/, "resilier resiliation chaque annee cancel cancelling terminate every year annual"], [/(فسخ|نفسخ|الغاء|انهاء)/, "فسخ كل سنه"],
  [/\b(declar|vole|vol|prevenir|report|stolen|accident)/, "declarer sinistre temps report claim"], [/(تصريح|نصرح|اعلام)/, "التصريح الاجال حادث"],
  [/\b(pas paye|paie pas|paye pas|payer pas|impaye|do not pay|don t pay|retard de paiement|unpaid|not paid)/, "prime impayee suspension unpaid"], [/(لم ادفع|غير مدفوع)/, "قسط غير مدفوع"],
  [/\b(sans assurance|uninsured|without insurance)/, "rouler delit driving offence"], [/\b(obligatoire|mandatory|compulsory)/, "auto est obligatoire motor compulsory"], [/اجباري/, "تامين السيارات اجباري"], [/(دون تامين|بدون تامين)/, "جنحه السياقه"],
  [/\b(vend|vente|vendu|sold|sell)/, "vente voiture sale"], [/(بيع|بعت)/, "بيع السياره"],
  [/\b(tribunal|proces|justice|court|sue)/, "tribunal saisir agir court"], [/(محكمه|قضيه)/, "محكمه مختصه"],
  [/\b(refus)/, "refus assurer bureau central tarification"], [/\b(bless|corporel|injur)/, "corporel transaction amiable indemnise"], [/\b(menti|mensonge|fausse|lied|lying)/, "mentir risque annuler lying"],
];
const index = (title: string, body: string) => ({ t: new Set(plain(title).split(" ").map(stem)), b: new Set(plain(body).split(" ").map(stem)) });
export function findProvisions(q: string, locale: SiteLocale) {
  const p = plain(q);
  const extra = LAW_SYNONYMS.filter(([re]) => re.test(p)).map(([, w]) => w).join(" ");
  const want = [...new Set([...words(q), ...extra.split(" ").filter(Boolean).map(stem)])];
  const delay = /\b(delai|delais|combien de temps|combien de jours|time limit|deadline|how long|jours)\b|(اجل|الاجل|كم يوم|المده)/.test(p);
  const num = /\b(?:article|art|الفصل|فصل)\s+(\d+)/.exec(p)?.[1];
  // « l'assureur peut-il résilier ? » : prime impayée (11) et risque aggravé (9), pas le droit de l'assuré (5)
  const byInsurer = /\b(assureur|assurance|compagnie) (peut|a t il le droit|a t elle le droit|a le droit)\b.*\b(resili|virer|annul|rompre)|\b(can|may) (my |the )?insurer (cancel|drop|terminate)|(للمومن|للشركه|التامين) ان (يفسخ|تفسخ|يلغي|تلغي)/.test(p) ? ["11", "9"] : [];
  const docs = PROVISIONS.map((x) => {
    const en = PROVISIONS_EN[x.num];
    const ti = locale === "en" && en ? en.titre : x.titre[locale === "ar" ? "ar" : "fr"];
    const te = locale === "en" && en ? en.texte : x.texte[locale === "ar" ? "ar" : "fr"];
    const de = (x.delais ?? []).map((d, i) => (locale === "en" && en?.delais?.[i] ? en.delais[i]!.join(" : ") : `${d.quoi[locale === "ar" ? "ar" : "fr"]} : ${d.delai[locale === "ar" ? "ar" : "fr"]}`));
    return { x, titre: ti, texte: te, delais: de, ...index(locale === "ar" ? `${ti} ${x.titre.fr}` : ti, `${te} ${de.join(" ")}${locale === "ar" ? ` ${x.texte.fr}` : ""}`) };
  });
  const idf = new Map(want.map((w) => [w, Math.log(1 + docs.length / (1 + docs.filter((d) => d.t.has(w) || d.b.has(w)).length))]));
  return docs.map((d) => ({ ...d, score: num ? (d.x.num === num ? 99 : 0) : byInsurer.length ? (byInsurer.includes(d.x.num) && d.x.theme === "payer" ? 99 - byInsurer.indexOf(d.x.num) : 0) : want.reduce((s, w) => s + (d.t.has(w) ? 2.2 : d.b.has(w) ? 1 : 0) * idf.get(w)!, 0) + (delay && d.delais.length ? 0.6 : 0) }))
    .filter((d) => d.score > 0).sort((a, b) => b.score - a.score);
}

/** Terme du glossaire désigné par la question (« c'est quoi une prime », « hhi »). */
const TERM_ALIASES: Record<string, string> = {
  "prime-emise": "prime|primes|prime d assurance|premium|premiums|القسط|قسط|الاقساط", sinistre: "sinistre|sinistres|claim|claims|حادث|الحوادث", sp: "sinistralite|s p|taux de sinistralite|loss ratio", "ratio-combine": "ratio combine|combined ratio",
  "marge-solvabilite": "solvabilite|marge de solvabilite|solvency|الملاءه", hhi: "hhi|herfindahl|concentration", takaful: "takaful|تكافل|التكافل", reassurance: "reassurance|reinsurance|اعاده التامين", cga: "cga|controle|surveille|regule|regulates|supervises|من يراقب|comite general des assurances|الهيئه العامه للتامين", ftusa: "ftusa|الجامعه التونسيه لشركات التامين", cmf: "cmf|conseil du marche financier",
  roe: "roe|rentabilite des capitaux propres|return on equity", penetration: "penetration|taux de penetration", intermediaire: "courtier|agent general|intermediaire|broker|سمسار", "fonds-propres": "fonds propres|capitaux propres|equity", "provisions-techniques": "provisions techniques|reserves techniques|technical provisions",
};
export function findTerm(q: string, locale: SiteLocale) {
  const p = ` ${plain(q)} `;
  let best: { t: (typeof GLOSSAIRE)[number]; n: number } | undefined;
  for (const t of GLOSSAIRE) {
    const names = [t.terme[locale], t.terme.fr, ...(t.sigle ? [t.sigle] : []), ...(TERM_ALIASES[t.id]?.split("|") ?? [])].map((x) => plain(x));
    for (const n of names) if (n.length >= 2 && p.includes(` ${n} `) && (!best || n.length > best.n)) best = { t, n: n.length };
  }
  return best?.t;
}

/** Mots du contrat absents du glossaire (qui porte sur les chiffres du secteur) : définitions générales, sans aucun chiffre. */
const GENERAL: { re: RegExp; d: [string, string, string] }[] = [
  { re: /\bfranchises?\b|\bdeductible\b|\bexcess\b|(الخصم|خلوص)/, d: ["Franchise : la part du dommage qui reste à la charge de l'assuré. L'assureur ne paie que ce qui la dépasse.", "الخصم (الإعفاء): جزء الضرر الذي يبقى على عاتق المؤمَّن له، ولا يدفع المؤمِّن إلا ما زاد عليه.", "Deductible: the part of the loss the insured keeps. The insurer pays only what exceeds it."] },
  { re: /\bavenants?\b|\bendorsement\b|(ملحق)/, d: ["Avenant : document signé par l'assureur et l'assuré pour modifier un contrat en cours.", "الملحق: وثيقة يمضيها المؤمِّن والمؤمَّن له لتغيير عقد جارٍ.", "Endorsement: a document signed by the insurer and the insured to change a contract in force."] },
  { re: /\bpolices?\b|\bpolicy\b|(وثيقه التامين|بوليصه)/, d: ["Police d'assurance : le contrat écrit entre l'assureur et l'assuré, avec les garanties, les exclusions et la prime.", "وثيقة التأمين: العقد المكتوب بين المؤمِّن والمؤمَّن له، ويتضمن الضمانات والاستثناءات والقسط.", "Insurance policy: the written contract between insurer and insured, with the cover, the exclusions and the premium."] },
  { re: /\bresponsabilite civile\b|\bau tiers\b|\brc auto\b|\bthird party\b|\bliability\b|(المسووليه المدنيه)/, d: ["Responsabilité civile (« au tiers ») : garantie qui paie les dommages causés aux autres, pas ceux de l'assuré.", "المسؤولية المدنية: ضمان يغطي الأضرار التي تلحق بالغير، لا أضرار المؤمَّن له.", "Third-party liability: cover that pays for damage caused to others, not the insured's own damage."] },
  { re: /\btous risques\b|\bcomprehensive\b|(جميع المخاطر|كل المخاطر)/, d: ["Tous risques : formule auto qui couvre aussi les dommages de votre propre véhicule, avec des exclusions écrites au contrat.", "جميع المخاطر: صيغة تأمين تغطي أيضًا أضرار سيارتك، مع استثناءات مذكورة في العقد.", "Comprehensive cover: motor cover that also pays for damage to your own vehicle, with exclusions written in the contract."] },
  { re: /\bcoassurance\b|\bcoinsurance\b|(التامين المشترك)/, d: ["Coassurance : plusieurs assureurs se partagent un même risque, chacun pour sa part.", "التأمين المشترك: يتقاسم عدة مؤمِّنين نفس الخطر، كل بحسب حصته.", "Co-insurance: several insurers share the same risk, each for its own part."] },
  { re: /\bconstat\b|\baccident report\b|(معاينه وديه|المعاينه)/, d: ["Constat amiable : document rempli et signé par les deux conducteurs après un accident, qui décrit les faits pour les assureurs.", "المعاينة الودية: وثيقة يملؤها ويمضيها السائقان بعد حادث لوصف الوقائع للمؤمِّنين.", "Joint accident report: a form both drivers fill in and sign after an accident, describing the facts for the insurers."] },
  { re: /\bbonus malus\b|\bbonus\b|\bmalus\b|\bno claims\b/, d: ["Bonus-malus : la prime auto baisse quand le conducteur n'a pas d'accident responsable, et monte quand il en a.", "نظام المكافأة والعقوبة: ينخفض قسط السيارة دون حوادث ويرتفع عند وقوعها.", "No-claims system: the motor premium falls when the driver has no at-fault accident, and rises when they do."] },
  { re: /\bindemnite\b|\bindemnisation\b|\bcompensation\b|(التعويض|تعويض)/, d: ["Indemnité : somme versée par l'assureur pour réparer le dommage, dans la limite du contrat.", "التعويض: المبلغ الذي يدفعه المؤمِّن لجبر الضرر في حدود العقد.", "Compensation: the sum the insurer pays to make good the loss, within the limits of the contract."] },
];
export const findGeneral = (q: string) => GENERAL.find((g) => g.re.test(plain(q)));

// ————————————————————————————————————————— outils de calcul

type Series = Map<number, number>;
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

function tools(kb: Kb, locale: SiteLocale) {
  const ar = locale === "ar", en = locale === "en";
  const L = (fr: string, a: string, e: string) => (ar ? a : en ? e : fr);
  const n = (v: number, d = 1) => fmtNumber(v, locale, d) ?? String(v);
  const pc = (v: number, d = 1) => `${n(v, d)}${pctSign(locale)}`;
  const signed = (v: number, d = 1) => `${v >= 0 ? "+" : "−"}${pc(Math.abs(v), d)}`;
  const mdt = ar ? "م.د" : unitM(locale);
  const m = (v: number) => `${n(v, Math.abs(v) < 10 ? 2 : 1)} ${mdt}`;
  const name = (id: number) => kb.companies.find((c) => c.id === id)?.nom ?? String(id);
  const org = (url: string) => (/ftusa/.test(url) ? "FTUSA" : /cmf\.tn/.test(url) ? "CMF" : /acaps/.test(url) ? "ACAPS" : /cga/.test(url) ? "CGA" : L("Document", "وثيقة", "Document"));
  const src = (url: string, y?: number | string, who?: string): KbSource => ({ url, label: [org(url), who, y].filter((x) => x !== undefined).join(" ") });
  const uniq = (s: KbSource[]) => s.filter((x, i) => s.findIndex((y) => y.url === x.url && y.label === x.label) === i);
  /** Valeur d'une compagnie : en MDT pour un montant, en % (ou multiple) pour un ratio ou une part. */
  const read = (id: number, metric: MetricDef, y: number): { v: number; url: string } | undefined => {
    if (metric.kind === "share") { const p = kb.parts.find((x) => x.annee === y); const r = p?.parts.find((x) => x.id === id); return r ? { v: Number(r.pct), url: p!.url } : undefined; }
    const e = kb.ef[String(id)]?.[String(y)];
    if (metric.id === "ef:CA") { const p = kb.parts.find((x) => x.annee === y); const r = p?.parts.find((x) => x.id === id); if (r) return { v: Number(r.mdt), url: p!.url }; }
    const v = metric.kind === "ratio" ? e?.r[metric.key] : metric.kind === "ef" ? e?.p[metric.key] : undefined;
    if (v == null || !e) return undefined;
    const x = kb.ratios.find((r) => r.code === metric.key)?.unit === "x" ? 1 : 100;
    return { v: metric.kind === "ratio" ? Number(v) * x : Number(v) / 1e6, url: e.url };
  };
  const isX = (metric: MetricDef) => metric.kind === "ratio" && kb.ratios.find((r) => r.code === metric.key)?.unit === "x";
  const show = (metric: MetricDef, v: number) => (metric.kind === "ratio" ? (isX(metric) ? `${n(v, 2)} x` : pc(v)) : metric.kind === "share" ? pc(v, 2) : m(v));
  const label = (metric: MetricDef) => {
    if (metric.kind === "share") return L("part de marché", "الحصة في السوق", "market share");
    if (metric.id === "ef:CA") return L("primes émises", "الأقساط الصادرة", "written premiums");
    if (metric.id === "ef:RN") return L("résultat net", "النتيجة الصافية", "net result");
    if (metric.kind === "ratio") { const r = kb.ratios.find((x) => x.code === metric.key); return r ? L(r.fr, r.ar, RATIO_EN[r.code] ?? r.fr).replace(/^[A-Z](?=[a-zéè])/, (c) => c.toLowerCase()).replace(/ \(([^)]+)\)/, ", $1") : metric.key; }
    const p = kb.postes[metric.key];
    return L((p?.fr ?? metric.key).toLowerCase(), p?.ar ?? metric.key, (p?.fr ?? metric.key).toLowerCase());
  };
  const rowsAt = (metric: MetricDef, y: number) => kb.companies.flatMap((c) => { const r = read(c.id, metric, y); return r ? [{ c, ...r }] : []; });
  /** Dernier exercice où assez de compagnies sont lues. */
  const lastYear = (metric: MetricDef, min = 8) => {
    const ys = [...new Set([...kb.parts.map((p) => p.annee), ...Object.values(kb.ef).flatMap((e) => Object.keys(e).map(Number))])].sort((a, b) => b - a);
    return ys.find((y) => rowsAt(metric, y).length >= min) ?? ys[0]!;
  };
  /** Exercices connus, primes de la FTUSA comprises. */
  const years = [...new Set([...kb.parts.map((x) => x.annee), ...Object.values(kb.ef).flatMap((e) => Object.keys(e).map(Number))])].sort((a, b) => a - b);
  return { years, L, n, pc, signed, m, name, src, uniq, read, show, label, rowsAt, lastYear, isX };
}
const M = (id: string) => METRICS.find((m) => m.id === id)!;
/** Noms affichés des branches (français, arabe, anglais). */
const NAMES: Record<string, [string, string, string]> = { auto: ["automobile", "السيارات", "motor"], vie: ["vie", "الحياة", "life"], sante: ["santé (groupe maladie)", "الصحة (التأمين الجماعي)", "health (group)"], incendie: ["incendie", "الحريق", "fire"], risques_divers: ["risques divers", "المخاطر المختلفة", "miscellaneous risks"], transport: ["transport", "النقل", "marine and transport"], credit: ["crédit", "القرض", "credit"], agricole: ["agricole", "الفلاحي", "agricultural"], accidents_travail: ["accidents du travail", "حوادث الشغل", "workers' compensation"], non_vie: ["non-vie", "غير الحياة", "non-life"] };
const premiumsAllOf = (p: { metric?: MetricDef }) => p.metric?.id === "ef:CA" || p.metric?.kind === "market";
const LOWER = new Set(["sp", "frais", "combine", "pt_cp", "rotation_cp"]);

/** « 7,5 », « 2 milliards », « 100 millions » : premier nombre qui n'est pas une année. */
function threshold(text: string): { v: number; unit: "%" | "M" | "" } | undefined {
  const t = text.normalize("NFKC").toLowerCase().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));
  for (const x of t.matchAll(/(\d+(?:[.,]\d+)?)\s*(%|pour ?cent|percent|بالمائة|بالمئة|في المائة|milliards?|billions?|مليار|millions?|mdt|مليون)?/g)) {
    const v = Number(x[1]!.replace(",", "."));
    if (!x[2] && /^(19|20)\d\d$/.test(x[1]!)) continue;
    if (/^(milliard|billion|مليار)/.test(x[2] ?? "")) return { v: v * 1000, unit: "M" };
    return { v, unit: !x[2] ? "" : /^(million|mdt|مليون)/.test(x[2]) ? "M" : "%" };
  }
  return undefined;
}

/** Calcul simple dicté ou tapé : « 25 fois 4 », « 15 % de 480 ». */
export function arithmetic(text: string): { expr: string; v: number } | null {
  const t = text.normalize("NFKC").toLowerCase().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/(\d),(\d)/g, "$1.$2");
  const p = /(\d+(?:\.\d+)?)\s*(?:%|pour ?cent|percent)\s*(?:de|of|من)\s*(\d+(?:\.\d+)?)/.exec(t);
  if (p) return { expr: `${p[1]} % × ${p[2]}`, v: (Number(p[1]) * Number(p[2])) / 100 };
  const m = /(\d+(?:\.\d+)?)\s*(fois|x|×|\*|multiplié par|times|في|ضرب|plus|\+|زائد|moins|-|−|minus|ناقص|divisé par|\/|÷|divided by|على|قسمة)\s*(\d+(?:\.\d+)?)/.exec(t);
  if (!m) return null;
  const a = Number(m[1]), b = Number(m[3]), o = m[2]!;
  if (/^(19|20)\d\d$/.test(m[1]!) && /^(19|20)\d\d$/.test(m[3]!)) return null;      // « 2024 - 2025 » : des années
  if (/fois|x|×|\*|mult|times|في|ضرب/.test(o)) return { expr: `${a} × ${b}`, v: a * b };
  if (/plus|\+|زائد/.test(o)) return { expr: `${a} + ${b}`, v: a + b };
  if (/moins|^-$|−|minus|ناقص/.test(o)) return { expr: `${a} − ${b}`, v: a - b };
  return b ? { expr: `${a} ÷ ${b}`, v: a / b } : null;
}

const UP = /(progress|croissan|augment|hausse|grimp|accelere|gagne du terrain|gagne des parts|\bgrow|\bgrew|\bincreas|\brise|\brose|\bfastest|نمو|ارتف|تطور|تقدم|زاد)/;
const DOWN = /(\bbaiss|\brecul|diminu|\bchut|perdu des parts|perdu du terrain|\bfell|\bfall|\bdecreas|\bdeclin|\bdrop|\bshrink|انخف|تراجع|هبط)/;
const ASK_WHO = /\b(qui|quelle|quelles|quel|quels|laquelle|lesquelles|compagnie|compagnies|societe|societes|assureur|assureurs|which|who|company|companies|insurer|insurers|top|classement|ranking)\b|(من|اي |شركه|شركات|الشركه|الشركات)/;
const GOOD = /\b(bon|bonne|bien|fiable|solide|solidite|sain|saine|sante financiere|avis|penses|pense|opinion|juge|note|forces?|faiblesses?|points forts|points faibles|risque|risques|risquee?|danger|difficulte|performante?|performances?|evalue|analyse|analyser|diagnostic|confiance|rentable|se porte|va bien|va mal|situation|good|reliable|solid|strong|weak|strengths?|weaknesses?|think|healthy|safe|risky|trust|doing|assess|profitable)\b|(رايك|جيده|موثوق|قوي|قويه|نقاط|ضعف|وضعيه|وضع|مخاطر|تقييم|مربحه|رابحه|صلبه|متينه|ثقه)/;
const BEST = /\b(meilleure?s?|mieux|preferes?|recommandes?|conseilles?|choisir|best|better|recommend|choose|number one)\b|(افضل|تنصح|اختار|الاحسن)/;

export async function think(text: string, o: BrainOptions): Promise<Thought | null> {
  const { kb, locale, prev } = o;
  const now = o.now ?? new Date();
  const q = plain(text).replace(/\b(bonne |mauvaise )?sante financiere\b/, "situation financiere");
  const pad = ` ${q} `;
  let T = tools(kb, locale);
  const { L } = T;
  const p = parse(q, kb, now.getFullYear(), locale === "en");
  const market = async () => (await o.load("market.json")) as Market;
  const cs = p.companies;
  const one = cs.length === 1 ? cs[0] : undefined;
  const ok = (t: string, x: Partial<Thought> = {}): Thought => ({ ok: true, text: t, sources: [], ...x });
  const ctx = (metric?: string, years: number[] = p.years, companies: KbCompany[] = cs): Ctx => ({ companies: companies.map((c) => c.id), metric, branch: p.branch?.id, years });
  const metricOk = p.metric && ["ef", "ratio", "share"].includes(p.metric.kind) ? p.metric : undefined;
  const reg = `${PATHS.regulation}code-essentiel/`;

  // ——— conversation
  const about = /\b(ce site|cette application|cette appli|cette plateforme|l observatoire|this site|this website|this app|the observatory)\b|(هذا الموقع|هذه المنصه|المرصد)/.test(q) && !cs.length;
  const talk = !cs.length && !p.metric && !p.branch && !p.years.length;
  if (about) return ok(L("L'Observatoire Assurance Tunisie rassemble les chiffres et les textes officiels de l'assurance tunisienne : marché, compagnies, comparaisons, réglementation, actualités. Il est gratuit, indépendant, et chaque chiffre a sa source.", "يجمع مرصد التأمين في تونس الأرقام والنصوص الرسمية: السوق والشركات والمقارنات والتشريع والأخبار. وهو مجاني ومستقل ولكل رقم مصدره.", "The Tunisia Insurance Observatory gathers the official figures and texts of Tunisian insurance: market, companies, comparisons, regulation, news. It is free, independent, and every figure has its source."));
  if (talk) {
    const help = [L("Quelle est la meilleure compagnie ?", "ما هي أفضل شركة؟", "Which company is the best?"), L("Donne-moi un résumé du marché", "أعطني ملخصًا عن السوق", "Give me a summary of the market"), L("Que penses-tu de COMAR ?", "ما رأيك في كومار؟", "What do you think of COMAR?"), L("Comment résilier mon contrat ?", "كيف أفسخ عقدي؟", "How do I cancel my contract?")];
    if (/\b(qui es tu|tu es qui|ton nom|t appelles|qui t a (cree|fait)|who are you|your name|who made you|es tu (un robot|une ia|humain)|are you (a robot|an ai|human))\b|(من انت|ما اسمك|اسمك)/.test(q)) return ok(L("Je suis le copilote de l'Observatoire Assurance Tunisie, un site indépendant conçu par Mohamed Aziz Jaouadi. Je calcule mes réponses sur les chiffres officiels publiés par la CGA, la FTUSA, le CMF, la BCT et l'INS, et je cite toujours la source.", "أنا مساعد مرصد التأمين في تونس، وهو موقع مستقل من تصميم محمد عزيز الجوادي. أحسب إجاباتي من الأرقام الرسمية المنشورة وأذكر المصدر دائمًا.", "I am the copilot of the Tunisia Insurance Observatory, an independent site designed by Mohamed Aziz Jaouadi. I work out my answers from the official figures published by the CGA, FTUSA, CMF, BCT and INS, and I always give the source."), { suggestions: help.slice(0, 3) });
    if (/\b(ca va(?! (me|te|nous|vous|lui|leur|couter|faire))|comment vas tu|comment allez vous|tu vas bien|how are you|labes)\b|(كيف حالك|لاباس|لا باس|شنحوالك)/.test(q)) return ok(L("Très bien, merci ! Et prêt à parler d'assurance. Que voulez-vous savoir ?", "بخير، شكرًا! وأنا جاهز للحديث عن التأمين. ماذا تريد أن تعرف؟", "Very well, thank you! And ready to talk insurance. What would you like to know?"), { suggestions: help.slice(0, 3) });
    if (/\b(tu peux faire|peux tu faire|sais tu faire|sais faire|que sais tu|a quoi (tu )?sers|tu sers a quoi|m aider|aide moi|aide|help|can you do|what do you know)\b|(ماذا تستطيع|ماذا يمكنك|ساعدني|مساعده)/.test(q)) return ok(L("Je peux donner mon analyse d'une compagnie, comparer, classer, calculer une somme ou un écart, résumer le marché, expliquer un terme, dire ce que prévoit le code des assurances, comparer la Tunisie au Maroc et à l'Algérie, et ouvrir n'importe quelle page du site.", "يمكنني تحليل شركة، والمقارنة، والترتيب، وحساب مجموع أو فارق، وتلخيص وضع السوق، وشرح مصطلح، وذكر ما ينص عليه قانون التأمين، ومقارنة تونس بالمغرب والجزائر، وفتح أي صفحة في الموقع.", "I can assess a company, compare, rank, work out a sum or a gap, summarise the market, explain a term, say what the insurance code provides, compare Tunisia with Morocco and Algeria, and open any page of the site."), { suggestions: help });
    if (/\b(bete|stupide|nul|nulle|idiot|debile|mauvais|inutile|stupid|dumb|useless)\b|(غبي|سخيف)/.test(q)) return ok(L("Désolé de vous avoir déçu. Dites-moi ce que vous cherchez, avec le nom d'une compagnie ou d'une branche si possible, et je fais de mon mieux.", "آسف لأنني خيّبت ظنك. قل لي عمّا تبحث، مع اسم شركة أو فرع إن أمكن، وسأبذل جهدي.", "Sorry to have let you down. Tell me what you are looking for, with a company or a branch if possible, and I will do my best."), { suggestions: help });
    if (/\b(au revoir|bye|a bientot|bonne (nuit|soiree|journee)|goodbye|see you)\b|(مع السلامه|الي اللقاء|تصبح علي خير)/.test(q)) return ok(L("Au revoir, et à bientôt !", "إلى اللقاء!", "Goodbye, see you soon!"));
    if (/\b(quelle heure|quel jour|quelle date|date d aujourd hui|what time|what day|what date)\b|(كم الساعه|اي يوم|تاريخ اليوم)/.test(q)) {
      const tag = locale === "ar" ? "ar-TN-u-nu-latn" : locale === "en" ? "en-GB" : "fr-FR";
      return ok(new Intl.DateTimeFormat(tag, { dateStyle: "full", timeStyle: "short", timeZone: "Africa/Tunis" }).format(now) + L(", heure de Tunis.", "، بتوقيت تونس.", ", Tunis time."));
    }
    if (/\b(faire confiance|te croire|es tu (fiable|sur|sure)|tes (sources|donnees)|d ou viennent|can i trust you|your sources|your data)\b|(مصادرك|اثق بك)/.test(q)) return ok(L("Chaque chiffre vient d'un document officiel, et je donne le lien pour que vous puissiez vérifier. Si je ne suis pas sûr, je le dis.", "كل رقم مأخوذ من وثيقة رسمية، وأعطيك الرابط للتثبت. وإذا لم أكن متأكدًا أقول ذلك.", "Every figure comes from an official document, and I give the link so you can check. When I am not sure, I say so."), { page: PATHS.sources, suggestions: help.slice(0, 2) });
    const calc = arithmetic(text);
    if (calc) return ok(`${calc.expr} = ${T.n(calc.v, Number.isInteger(calc.v) ? 0 : 2)}.`);
  }

  // ——— « je veux souscrire », « où trouver un agent » : le site ne vend rien, il montre où sont les agents
  if (!cs.length && !p.gouv && (/\b(souscrire|m assurer|assurer (ma|mon|mes|notre)|je cherche une? (assurance|assureur|agent|courtier)|(ou|comment) (trouver|se trouve|contacter|joindre)( un| une| mon| l)? (agent|agence|courtier)|agent (proche|pres)|insure my|(buy|get|need) (an? )?\w* ?insurance|find an? (\w+ )?(agent|broker))\b/.test(q) || (/(وين|اين|نلقي|اجد|اريد)/.test(q) && /(وكيل|وكلاء|وكاله|سمسار)/.test(q)))) {
    return ok(L("Je ne vends pas de contrats et je n'en recommande aucun. Pour souscrire, adressez-vous à un agent ou à un courtier agréé : la page des agents les compte par gouvernorat et par compagnie.", "لا أبيع عقودًا ولا أوصي بأي منها. للاكتتاب، توجّه إلى وكيل أو سمسار مرخص: تعرض صفحة الوكلاء عددهم حسب الولاية وحسب الشركة.", "I do not sell contracts and do not recommend any. To take out insurance, contact a licensed agent or broker: the agents page counts them by governorate and by company."), { page: "agents/", suggestions: [L("Combien d'agents à Sfax ?", "كم وكيلًا في صفاقس؟", "How many agents in Sfax?"), L("Quelle est la meilleure compagnie ?", "ما هي أفضل شركة؟", "Which company is the best?")] });
  }
  if (/\b(lois? de finances?|finance (law|act)s?)\b|(قانون الماليه)/.test(q)) return ok(L("Les articles des lois de finances qui touchent l'assurance sont réunis sur une page, avec le lien vers chaque texte officiel.", "جُمعت فصول قوانين المالية التي تهم التأمين في صفحة واحدة مع رابط كل نص رسمي.", "The finance law articles that affect insurance are gathered on one page, with a link to each official text."), { page: "reglementation/lois-de-finances/" });
  // « que s'est-il passé en 2020 ? » : l'évolution du marché cette année-là
  if (!cs.length && !p.metric && !p.branch && p.years.length === 1 && /\b(passe|arrive|happened)\b|(حدث|صار)/.test(q)) return think(L("évolution des primes du marché en", "تطور أقساط السوق سنة", "growth of market premiums in") + ` ${p.years[0]}`, o);
  if (/\b(prime moyenne|average premium)\b|(متوسط القسط|معدل القسط)/.test(q) && !/compagnie|company|شركه/.test(q)) return { ok: false, text: L("La prime moyenne par contrat n'est pas dans les données : les sources publient des totaux par compagnie et par branche, pas le nombre de contrats.", "متوسط القسط لكل عقد غير موجود في المعطيات: تنشر المصادر المجاميع حسب الشركة والفرع، لا عدد العقود.", "The average premium per policy is not in the data: the sources publish totals by company and by branch, not the number of policies."), sources: [], suggestions: [L("Quel est le poids de l'automobile dans le marché ?", "ما هي حصة فرع السيارات من السوق؟", "What share of the market is motor insurance?")] };

  // ——— ce que le site n'a pas : le dire franchement, et proposer ce qu'il a
  if (/\b(combien (coute|vaut|ca coute)|coute|cout d une|prix|tarif|tarifs|devis|(moins|plus|trop|pas) cheres?|(moins|plus|trop|pas) chers?|how much does|price|prices|quote|cheapest|cheaper)\b|(سعر|ثمن|تكلفه|ارخص|تعريفه)/.test(q) && !(p.metric?.kind === "rate" || p.metric?.kind === "bourse")) {
    return { ok: false, text: L("Je n'ai pas les tarifs : les compagnies ne publient pas leurs prix, ils dépendent de chaque contrat. Demandez un devis à plusieurs agents. Je peux en revanche vous dire quelles compagnies sont les plus présentes et les plus solides.", "لا أملك الأسعار: لا تنشر الشركات تعريفاتها، وهي تختلف من عقد إلى آخر. اطلب عرضًا من عدة وكلاء. لكن يمكنني أن أقول لك ما هي الشركات الأكثر حضورًا وصلابة.", "I do not have prices: companies do not publish them and they depend on each contract. Ask several agents for a quote. I can tell you which companies are the largest and the most solid, though."), sources: [],
      suggestions: [L("Quelle est la meilleure compagnie ?", "ما هي أفضل شركة؟", "Which company is the best?"), L("L'assurance auto est-elle obligatoire ?", "هل تأمين السيارات إجباري؟", "Is motor insurance compulsory?")] };
  }
  if (/\b(directeur (general|commercial|technique|de)|directrice|pdg|dg|dga|president|dirige|dirigeant|patron|ceo|manager|chairman|salaire|salaires|recrutement|emploi|stage|salary|job|jobs|telephone|numero de|adresse|email|phone|address)\b|(المدير|رييس|الرييس|هاتف|عنوان|راتب|تشغيل)/.test(q) && p.metric?.kind !== "rate" && p.metric?.id !== "count") {
    const site = one?.site;
    return { ok: false, text: L("Cette information n'est pas dans les données du site, qui ne contient que des chiffres et des textes officiels.", "هذه المعلومة غير موجودة في معطيات الموقع الذي لا يضم إلا الأرقام والنصوص الرسمية.", "This information is not in the site's data, which holds only official figures and texts.") + (site ? ` ${L(`Le site de ${one!.nom} la donne sans doute`, `قد تجدها في موقع ${one!.nom}`, `The website of ${one!.nom} probably has it`)}${locale === "fr" ? " :" : ":"} ${site}` : ""),
      sources: site ? [{ url: site, label: one!.nom }] : [], page: one ? `compagnies/${one.id}/` : undefined, suggestions: one ? [L(`Que penses-tu de ${one.nom} ?`, `ما رأيك في ${one.nom}؟`, `What do you think of ${one.nom}?`)] : undefined };
  }

  // ——— pays voisins
  const ma = /\b(maroc|marocain|marocaine|morocco|moroccan)\b|(المغرب|مغربي)/.test(q) && !cs.some((c) => /MAGHREBIA/.test(c.cle)), dz = /\b(algerie|algerien|algerienne|algeria|algerian)\b|(الجزاير|الجزائر)/.test(q);
  if (ma || dz) {
    const mk = await market(), mr = (await o.load("maroc.json")) as Maroc;
    const a = compareMaroc(mk.secteur, mr), b = compareAlgerie(mk.secteur, mr);
    const out: string[] = [];
    const y = a.last;
    const add = (who: string, pen: number | null | undefined, yy: number | string) => { if (pen != null) out.push(`${who} : ${T.pc(pen, 2)} (${yy})`); };
    if (y !== null) add(L("Tunisie", "تونس", "Tunisia"), a.kpi?.penTn, y);
    if (ma && y !== null) add(L("Maroc", "المغرب", "Morocco"), a.kpi?.penMa, y);
    const dzr = b?.rows.filter((r) => r.penetration !== null).at(-1);
    if (dz && dzr) add(L("Algérie", "الجزائر", "Algeria"), dzr.penetration, dzr.annee);
    const top = ma && a.kpi?.penTn != null && a.kpi.penMa != null && y !== null
      ? L(`L'assurance pèse ${a.kpi.penMa > a.kpi.penTn ? "plus" : "moins"} lourd au Maroc qu'en Tunisie : ${T.pc(a.kpi.penMa, 2)} du PIB contre ${T.pc(a.kpi.penTn, 2)} en ${y}.`, `وزن التأمين في الاقتصاد ${a.kpi.penMa > a.kpi.penTn ? "أكبر" : "أقل"} في المغرب منه في تونس: ${T.pc(a.kpi.penMa, 2)} من الناتج مقابل ${T.pc(a.kpi.penTn, 2)} سنة ${y}.`, `Insurance weighs ${a.kpi.penMa > a.kpi.penTn ? "more" : "less"} in Morocco than in Tunisia: ${T.pc(a.kpi.penMa, 2)} of GDP against ${T.pc(a.kpi.penTn, 2)} in ${y}.`)
      : L("Poids de l'assurance dans l'économie (primes rapportées au PIB) :", "وزن التأمين في الاقتصاد (الأقساط مقابل الناتج):", "Weight of insurance in the economy (premiums compared with GDP):");
    const gr = ma && a.growth?.tn != null && a.growth.ma != null ? " " + L(`Entre ${a.growth.from} et ${a.growth.to}, les primes ont progressé de ${T.pc(a.growth.tn)} par an en Tunisie et de ${T.pc(a.growth.ma)} au Maroc.`, `بين ${a.growth.from} و${a.growth.to}، نمت الأقساط بنسبة ${T.pc(a.growth.tn)} سنويًا في تونس و${T.pc(a.growth.ma)} في المغرب.`, `Between ${a.growth.from} and ${a.growth.to}, premiums grew by ${T.pc(a.growth.tn)} a year in Tunisia and ${T.pc(a.growth.ma)} in Morocco.`) : "";
    const note = " " + L("Je ne compare pas les montants : les monnaies sont différentes.", "لا أقارن المبالغ لأن العملات مختلفة.", "I do not compare amounts: the currencies differ.");
    if (out.length) return ok(top + gr + note, { list: out, sources: T.uniq([...(mk.secteur?.penetration.at(-1) ? [T.src(mk.secteur.penetration.at(-1)!.url, mk.secteur.penetration.at(-1)!.annee)] : []), ...(ma && mr.sources.penetration?.url ? [T.src(mr.sources.penetration.url)] : []), ...(dz && dzr?.url ? [{ url: dzr.url, label: `CNA ${dzr.annee}` }] : [])]), page: PATHS.morocco });
  }

  // ——— parc automobile, accidents
  if (/\b(combien|nombre|how many|number)\b|(كم|عدد)/.test(q) && /\b(voitures?|vehicules?|cars?|vehicles?|parc|accidents?|morts?|tues|blesses|deaths|injured)\b|(سيار|حوادث المرور|قتلي|جرحي)/.test(q) && !/travail|work|sinistre|claim|jours|prevenir|declarer|delai|days/.test(q) && !one) {
    const mk = await market();
    const auto = (mk as unknown as { auto?: { annees: { annee: number; valeurs: Record<string, number>; sources: Record<string, { rapport: number; page: number }> }[] } }).auto?.annees ?? [];
    const key = /accident|حوادث/.test(q) ? "accidents" : /mort|tues|death|قتلي/.test(q) ? "tues" : /bless|injur|جرحي/.test(q) ? "blesses" : "parc";
    const r = p.years.length ? auto.find((x) => x.annee === p.years[0]) : [...auto].reverse().find((x) => x.valeurs[key] != null);
    if (r?.valeurs[key] != null) {
      const v = T.n(r.valeurs[key]!, 0);
      const rep = mk.secteur?.rapports.find((x) => x.rapport_annee === r.sources[key]?.rapport);
      const t = { parc: L(`Le parc automobile compte ${v} véhicules en ${r.annee}, selon le rapport de la FTUSA.`, `يضم أسطول السيارات ${v} عربة سنة ${r.annee} حسب تقرير الجامعة.`, `There are ${v} vehicles on the road in ${r.annee}, according to the FTUSA report.`), accidents: L(`${v} accidents de la circulation en ${r.annee} (ONSR, repris par la FTUSA).`, `${v} حادث مرور سنة ${r.annee}.`, `${v} road accidents in ${r.annee} (ONSR, quoted by the FTUSA).`), tues: L(`${v} personnes tuées sur la route en ${r.annee}.`, `${v} قتيلًا على الطرقات سنة ${r.annee}.`, `${v} people killed on the roads in ${r.annee}.`), blesses: L(`${v} blessés sur la route en ${r.annee}.`, `${v} جريحًا على الطرقات سنة ${r.annee}.`, `${v} people injured on the roads in ${r.annee}.`) }[key]!;
      return ok(t, { sources: rep ? [{ ...T.src(rep.url, r.sources[key]!.rapport), page: r.sources[key]!.page }] : [], page: PATHS.motor, suggestions: [L("Quel est le poids de l'automobile dans le marché ?", "ما هي حصة فرع السيارات من السوق؟", "What share of the market is motor insurance?")] });
    }
  }

  // ——— effectif, publié dans les notes de certains états financiers
  if (/\b(employes?|salaries|effectifs?|personnel|travaillent|employees|staff|workforce)\b|(موظف|عمال|اعوان)/.test(q) && !p.metric) {
    const b = (await o.load("benchmark.json")) as { documents: string[]; entites: { type: string; company_id: number | null; annees: Record<string, { v: Record<string, string>; src: Record<string, [number, number]> }> }[] };
    const all = b.entites.filter((e) => e.type === "societe" && e.company_id !== null).flatMap((e) => Object.entries(e.annees).filter(([, a]) => a.v.EFF).map(([y, a]) => ({ id: Number(e.company_id), y: Number(y), v: Number(a.v.EFF), src: a.src.EFF })));
    const list = one ? all.filter((x) => x.id === one.id && (!p.years.length || p.years.includes(x.y))).sort((x, z) => z.y - x.y) : [];
    const e = list[0];
    if (one && e) return ok(L(`${one.nom} emploie ${T.n(e.v, 0)} personnes selon ses états financiers ${e.y}.`, `تشغّل ${one.nom} ${T.n(e.v, 0)} شخصًا حسب قوائمها المالية لسنة ${e.y}.`, `${one.nom} employs ${T.n(e.v, 0)} people according to its ${e.y} financial statements.`), { list: list.map((x) => `${x.y} : ${T.n(x.v, 0)}`), sources: e.src && b.documents[e.src[0]] ? [{ ...T.src(b.documents[e.src[0]]!, e.y, one.nom), page: e.src[1] }] : [], page: PATHS.benchmark, ctx: ctx() });
    if (one) return { ok: false, text: L(`L'effectif de ${one.nom} n'est pas disponible : ses états financiers lus ne le donnent pas.`, `عدد موظفي ${one.nom} غير متوفر في القوائم المالية المقروءة.`, `The headcount of ${one.nom} is not available: the financial statements read do not give it.`), sources: [], page: PATHS.benchmark };
  }

  // ——— « la STAR est où dans le classement ? »
  if (one && !p.metric && !p.branch && /\b(premiere?|classement|rang|place|position|classee?|rank|ranked|ranking)\b|(مرتبه|ترتيب|الاولي)/.test(q)) {
    const a = answer(`${locale === "ar" ? "حصه السوق" : locale === "en" ? "market share" : "part de marche"} ${norm(one.nom)} ${p.years.join(" ")}`, kb, locale, undefined, now.getFullYear());
    if (a.ok) return a;
  }

  // ——— indicateurs trimestriels d'une compagnie cotée
  if (one && !p.metric && /\b(trimestre|trimestres|trimestriels?|quarter|quarterly)\b|(ثلاثي|الثلاثي|الثلاثيه)/.test(q)) {
    const a = answer(`${locale === "ar" ? "اقساط" : locale === "en" ? "premiums" : "primes"} ${q}`, kb, locale, undefined, now.getFullYear());
    if (a.ok) return a;
  }

  // ——— poids du takaful, poids des premières compagnies
  const heavy = /\b(poids|part|pese|pourcentage|represente|represent|represents|share|percentage|weight|controlent|concentration|concentre)\b|(حصه|نسبه|يمثل|تركز)/.test(q);
  if (heavy && !cs.length && p.w.takaful) {
    const k = compareMaroc((await market()).secteur, (await o.load("maroc.json")) as Maroc), src0 = (await market()).secteur?.parts.find((x) => x.annee === k.last);
    if (k.kpi?.takTn != null && k.last !== null) return ok(L(`Les compagnies takaful pèsent ${T.pc(k.kpi.takTn)} des primes du marché tunisien en ${k.last}.`, `تمثل شركات التكافل ${T.pc(k.kpi.takTn)} من أقساط السوق التونسية سنة ${k.last}.`, `Takaful companies account for ${T.pc(k.kpi.takTn)} of Tunisian market premiums in ${k.last}.`), { sources: src0 ? [T.src(src0.url, k.last)] : [], page: PATHS.market });
  }
  if (!cs.length && p.w.takaful && (UP.test(q) || DOWN.test(q))) {
    const [a, b] = kb.parts, tk = kb.companies.filter((c) => /takaful|takafulia|baraka/i.test(c.nom + c.keys.join(" "))).map((c) => c.id);
    const at = (x: typeof a) => tk.map((i) => Number(x?.parts.find((z) => z.id === i)?.mdt ?? NaN));
    const n = sum(at(a)), m = sum(at(b));
    if (a && b && m > 0 && Number.isFinite(n)) {
      const g = (n / m - 1) * 100, say = (g >= 0) === UP.test(q);
      return ok(L(`${say ? "Oui" : "Non"}. Les primes des ${tk.length} compagnies takaful ont ${g >= 0 ? "augmenté" : "baissé"} de ${T.pc(Math.abs(g))} entre ${b.annee} et ${a.annee} : de ${T.m(m)} à ${T.m(n)}.`, `${say ? "نعم" : "لا"}. ${g >= 0 ? "ارتفعت" : "انخفضت"} أقساط شركات التكافل (${tk.length}) بنسبة ${T.pc(Math.abs(g))} بين ${b.annee} و${a.annee}: من ${T.m(m)} إلى ${T.m(n)}.`, `${say ? "Yes" : "No"}. The premiums of the ${tk.length} takaful companies ${g >= 0 ? "rose" : "fell"} by ${T.pc(Math.abs(g))} between ${b.annee} and ${a.annee}: from ${T.m(m)} to ${T.m(n)}.`), { list: tk.map((i, k) => `${T.name(i)} : ${T.m(at(a)[k]!)}`), sources: [T.src(a.url, a.annee)], page: PATHS.market, suggestions: [L("Combien pèse le takaful ?", "كم يمثل التكافل من السوق؟", "What share of the market is takaful?")] });
    }
  }
  if (!cs.length && p.w.takaful && (p.w.rankHigh || BEST.test(q) || ASK_WHO.test(q)) && kb.parts[0]) {
    const x = kb.parts.find((z) => z.annee === p.years[0]) ?? kb.parts[0], tk = kb.companies.filter((c) => /takaful|takafulia|baraka/i.test(c.nom + c.keys.join(" ")));
    const rows = x.parts.filter((z) => tk.some((c) => c.id === z.id)).sort((a, b) => Number(b.mdt) - Number(a.mdt));
    if (rows.length > 1) return ok(L(`En takaful, la première compagnie est ${T.name(rows[0]!.id)}, avec ${T.m(Number(rows[0]!.mdt))} de primes en ${x.annee}.`, `في التكافل، الشركة الأولى هي ${T.name(rows[0]!.id)} بـ${T.m(Number(rows[0]!.mdt))} من الأقساط سنة ${x.annee}.`, `In takaful, the leading company is ${T.name(rows[0]!.id)}, with ${T.m(Number(rows[0]!.mdt))} of premiums in ${x.annee}.`), { list: rows.map((z, i) => `${i + 1}. ${T.name(z.id)} : ${T.m(Number(z.mdt))}`), sources: [T.src(x.url, x.annee)], page: PATHS.market });
  }
  const topN = /\b(\d|deux|trois|quatre|cinq|dix|two|three|four|five|ten) (?:premiere?s|plus grandes|plus grands|grandes|largest|biggest|first|leading)\b|\b(?:top|premieres|les) (\d+)\b/.exec(q);
  if (heavy && topN && !cs.length && !p.branch) {
    const w = topN[1] ?? topN[2]!, k = { deux: 2, two: 2, trois: 3, three: 3, quatre: 4, four: 4, cinq: 5, five: 5, dix: 10, ten: 10 }[w] ?? Number(w);
    const pt = p.years.length ? kb.parts.find((x) => x.annee === p.years[0]) : kb.parts[0];
    if (pt && k > 0) { const top = [...pt.parts].sort((a, b) => Number(b.pct) - Number(a.pct)).slice(0, k), t = T.pc(sum(top.map((x) => Number(x.pct)))); return ok(L(`Les ${k} premières compagnies réunissent ${t} du marché en ${pt.annee}.`, `تجمع الشركات الـ${k} الأولى ${t} من السوق سنة ${pt.annee}.`, `The top ${k} companies hold ${t} of the market in ${pt.annee}.`), { list: top.map((x) => `${T.name(x.id)} : ${T.pc(Number(x.pct), 2)}`), sources: [T.src(pt.url, pt.annee)], page: PATHS.market, ctx: ctx("share", [pt.annee]) }); }
  }

  // ——— cours de Bourse : pas de cotation en direct sur le site
  if (/\b(cours|cotation|prix) (de l |de |du )?(action|titre|bourse)|\b(share|stock) price\b|(سعر السهم|سعر سهم)/.test(q)) {
    return { ok: false, text: L("Je n'ai pas le cours de l'action : le site ne diffuse pas les cotations. Il présente les sociétés cotées et leurs publications.", "ليس لدي سعر السهم: الموقع لا ينشر الأسعار، بل يعرض الشركات المدرجة ومنشوراتها.", "I do not have the share price: the site does not carry quotes. It shows the listed companies and their publications."), sources: [], page: PATHS.stock, suggestions: one ? [L(`Que penses-tu de ${one.nom} ?`, `ما رأيك في ${one.nom}؟`, `What do you think of ${one.nom}?`)] : undefined };
  }

  // ——— poids dans l'économie : pénétration, prime par habitant
  const dens = /\b(densite|par habitant|per capita|density|par tunisien)\b|(كثافه|لكل ساكن)/.test(q), pene = /\b(penetration|pib|gdp)\b|(نسبه الاختراق|النفاذ|الناتج)/.test(q);
  if (!cs.length && !p.gouv && (dens || pene) && !/\bagents?\b/.test(q)) {
    const s = (await market()).secteur, series = dens ? s?.primes_par_habitant : s?.penetration;
    const r = p.years.length ? series?.find((x) => x.annee === p.years[0]) : series?.at(-1);
    const f = series?.find((x) => x.annee >= (p.from ?? (r?.annee ?? 0) - 10));
    if (r && f) {
      const V = (v: string | number) => (dens ? `${T.n(Number(v))} ${L("dinars", "دينار", "dinars")}` : T.pc(Number(v), 2));
      return ok((dens ? L(`Chaque habitant a payé en moyenne ${V(r.valeur)} de primes en ${r.annee}`, `دفع كل ساكن في المتوسط ${V(r.valeur)} من الأقساط سنة ${r.annee}`, `Each inhabitant paid ${V(r.valeur)} of premiums on average in ${r.annee}`) : L(`Les primes d'assurance représentent ${V(r.valeur)} du PIB en ${r.annee}`, `تمثل أقساط التأمين ${V(r.valeur)} من الناتج الداخلي سنة ${r.annee}`, `Insurance premiums are ${V(r.valeur)} of GDP in ${r.annee}`))
        + (f.annee < r.annee ? L(`, contre ${V(f.valeur)} en ${f.annee}.`, `، مقابل ${V(f.valeur)} سنة ${f.annee}.`, `, against ${V(f.valeur)} in ${f.annee}.`) : "."), { sources: [{ ...T.src(r.url, r.annee), page: r.page }], page: PATHS.market, ctx: ctx(undefined, [r.annee]), suggestions: [L("Compare la Tunisie et le Maroc", "قارن تونس بالمغرب", "Compare Tunisia and Morocco")] });
    }
  }

  // ——— comptes d'une branche : publiés pour l'automobile et la vie seulement
  if (!cs.length && p.branch && ["ef:CS", "ef:RT", "ef:FG", "r:sp"].includes(p.metric?.id ?? "") && !ASK_WHO.test(q.replace(/\b(quelle?s?) (est|sont)\b/g, ""))) {
    const mk = await market(), k = p.branch.id;
    const d = (mk as unknown as Record<string, { annees: { annee: number; valeurs: Record<string, number>; sources: Record<string, { rapport: number; page: number }> }[] } | undefined>)[k];
    const key = p.metric!.id === "ef:RT" ? "resultat_technique" : p.metric!.id === "ef:FG" ? "frais_gestion" : k === "vie" ? "prestations_payees" : "charges_sinistres";
    const r = (k === "auto" || k === "vie") ? (p.years.length ? d?.annees.find((x) => x.annee === p.years[0]) : d?.annees.at(-1)) : undefined;
    const v = r?.valeurs[key];
    if (!r || v == null) return { ok: false, text: L("Ce chiffre n'est pas disponible pour cette branche : la FTUSA ne publie ces comptes que pour l'automobile et la vie.", "هذا الرقم غير متوفر لهذا الفرع: لا تنشر الجامعة هذه الحسابات إلا للسيارات والحياة.", "This figure is not available for this branch: the FTUSA publishes these accounts for motor and life only."), sources: [], page: PATHS.market };
    const nm = k === "auto" ? L("automobile", "السيارات", "motor") : L("vie", "الحياة", "life"), rep = mk.secteur?.rapports.find((x) => x.rapport_annee === r.sources[key]?.rapport);
    const what = { charges_sinistres: L("Les sinistres", "كلفة الحوادث", "Claims"), prestations_payees: L("Les prestations payées", "الخدمات المدفوعة", "Benefits paid"), resultat_technique: L("Le résultat technique", "النتيجة الفنية", "The technical result"), frais_gestion: L("Les frais de gestion", "مصاريف التصرف", "Management expenses") }[key]!;
    const plural = !/^(Le |The )/.test(what), pa = r.valeurs.primes_acquises;
    return ok(L(`${what} de la branche ${nm} ${plural ? "s'élèvent" : "s'élève"} à ${T.m(v)} en ${r.annee}${key === "charges_sinistres" && pa ? `, soit ${T.pc((v / pa) * 100)} des primes acquises` : ""}.`, `${what} في فرع ${nm}: ${T.m(v)} سنة ${r.annee}${key === "charges_sinistres" && pa ? `، أي ${T.pc((v / pa) * 100)} من الأقساط المكتسبة` : ""}.`, `${what} of the ${nm} branch ${plural ? "come" : "comes"} to ${T.m(v)} in ${r.annee}${key === "charges_sinistres" && pa ? `, or ${T.pc((v / pa) * 100)} of earned premiums` : ""}.`),
      { sources: rep ? [{ ...T.src(rep.url, rep.rapport_annee), page: r.sources[key]!.page }] : [], page: k === "auto" ? PATHS.motor : PATHS.market, ctx: ctx(p.metric!.id, [r.annee]) });
  }

  // ——— code des assurances
  const lawful = /\b(loi|code des assurances|droit|droits|legal|illegal|resili|annuler mon|obligatoire|obligation|declarer|declaration|delai|delais|article|clause|tribunal|proces|litige|rembours|indemnis|sans assurance|mon contrat|mon assureur|mon assurance|refuse|refus|impayee?|(paie|paye|payer) pas|pay my premium|volee?s?|vol de|stolen|j ai eu un accident|en cas d accident|had an accident|que (dois|faut|puis) (je|il)|what should i do|vends? ma|vendu ma|beneficiaire|rachat|law|cancel|terminate|compulsory|mandatory|deadline|time limit|rights|my contract|my insurer|sue|uninsured|report a claim)\w*\b|(قانون|القانون|فسخ|نفسخ|اجباري|اجل|الاجل|الفصل|محكمه|عقدي|التصريح|نصرح|حقوق|سرقت)/;
  if (lawful.test(q) && !p.years.length && !/loi(s)? de finances?|finance law/.test(q) && !(metricOk && one)) {
    // les textes résumés ici ne parlent d'obligation que pour l'automobile : ne pas répondre « auto » à une autre question
    if (/\b(obligatoires?|compulsory|mandatory)\b|(اجباري)/.test(q) && /\b(incendie|sante|maladie|vie|habitation|maison|logement|voyage|transport|construction|decennale|scolaire|grele|agricole|fire|health|life|home|house|travel|marine)\b|(حريق|الصحه|المرض|الحياه|المنزل|السكن|السفر|النقل|البناء)/.test(q)) {
      return { ok: false, text: L("Je n'ai pas cette information : les articles du code résumés ici ne traitent de l'obligation d'assurance que pour l'automobile. Le texte complet est dans la rubrique Réglementation.", "لا أملك هذه المعلومة: الفصول الملخصة هنا لا تتناول إجبارية التأمين إلا للسيارات. النص الكامل في ركن التشريع.", "I do not have that information: the articles summarised here only cover compulsory insurance for motor vehicles. The full text is in the Regulation section."), sources: [], page: reg, suggestions: [L("Est-ce que l'assurance auto est obligatoire ?", "هل تأمين السيارات إجباري؟", "Is motor insurance compulsory?")] };
    }
    const hits = findProvisions(q, locale);
    const h = hits[0];
    if (h && h.score >= 2.2) {
      const near = hits.slice(1, 3).filter((x) => x.score >= h.score * 0.6);
      return ok(`${h.titre}. ${h.texte}`, { list: [...h.delais, ...near.map((x) => L(`Voir aussi l'article ${x.x.num} : ${x.titre}`, `انظر أيضًا الفصل ${x.x.num}: ${x.titre}`, `See also article ${x.x.num}: ${x.titre}`))],
        say: [`${h.titre}. ${h.texte}`, ...h.delais.slice(0, 2)],
        sources: [{ url: `/${locale}/${reg}#${h.x.theme}`, label: L(`Code des assurances, article ${h.x.num}`, `مجلة التأمين، الفصل ${h.x.num}`, `Insurance code, article ${h.x.num}`) }], page: `${reg}#${h.x.theme}`,
        suggestions: near.map((x) => L(`Que dit l'article ${x.x.num} ?`, `ماذا يقول الفصل ${x.x.num}؟`, `What does article ${x.x.num} say?`)) });
    }
  }

  // ——— définitions : le glossaire du site, avec la valeur du secteur quand elle existe
  const define = /\b(c est quoi|qu est ce qu|definition|definir|defini|signifie|veut dire|explique|expliquer|explain|mean|means|meaning|what is a|what is an|what is the difference|define|role|a quoi sert|qui controle|qui surveille|qui regule|who regulates|who supervises)\b|(يراقب|ما هو|ما هي|معني|تعريف|اشرح|يعني)/.test(pad);
  const bare = p.tokens.filter((t) => !STOPWORDS.has(t)).length <= 3 && !cs.length && !p.years.length && !p.w.evolution && !ASK_WHO.test(q);
  if (!cs.length && !p.years.length && !p.w.rankHigh && !p.w.rankLow && !p.gouv && (define || bare)) {
    const t = findTerm(q, locale);
    // pour un mot du contrat, la définition générale et sa réserve passent avant le glossaire
    const g = !t || ["franchise", "avenant", "bonus-malus"].includes(t.id) ? findGeneral(q) : undefined;
    if (g) return ok(`${L(...g.d)} ${L("C'est une définition générale : votre contrat précise la vôtre.", "هذا تعريف عام: عقدك يحدد التفاصيل.", "This is a general definition: your contract sets the details.")}`, { page: PATHS.learn });
    if (t && (define || !["ef", "share", "hhi", "ratio", "agents", "market"].includes(p.metric?.kind ?? ""))) {
      const a = p.metric?.kind === "ratio" ? answer(text, kb, locale, undefined, now.getFullYear()) : null;
      const sector = a?.ok ? /(?:Valeur du secteur|قيمة القطاع|Sector value)[^]*$/.exec(a.text)?.[0] ?? "" : "";
      const other = (t.lies ?? []).map((id) => GLOSSAIRE.find((x) => x.id === id)).filter((x) => !!x).slice(0, 2);
      return ok(`${t.terme[locale]}${locale === "fr" ? " :" : ":"} ${t.def[locale]}${t.formule ? ` ${L("Calcul", "الحساب", "Calculation")}${locale === "fr" ? " :" : ":"} ${t.formule[locale]}.` : ""}${sector ? ` ${sector}` : ""}`,
        { page: PATHS.learn, ctx: ctx(p.metric?.id), suggestions: other.map((x) => L(`C'est quoi : ${x.terme.fr} ?`, `ما معنى ${x.terme.ar}؟`, `What does ${x.terme.en} mean?`)) });
    }
  }

  // ——— actualités et nouveautés
  if (!one && !p.metric && /\b(nouvelles|nouvelle|actualite|actualites|actu|quoi de neuf|neuf|nouveau|nouveautes|recemment|ce mois|cette semaine|dernieres publications|derniers rapports|news|latest|recent|recently|this month|this week|what s new)\b|(اخبار|الاخبار|جديد|الجديد|مستجدات|هذا الشهر)/.test(q)) {
    const ch = (await o.load("changes.json")) as { evenements: ChangeEvent[] };
    const nw = ((await o.load("news.json")) as NewsItem[]).filter((x) => x.source_id === "ftusa_rapport" || x.source_id === "cga_rapports").sort(byRecency)[0];
    const ev = [...ch.evenements].filter((e) => e.date).sort((a, b) => eventDay(b).localeCompare(eventDay(a))).slice(0, 5);
    if (ev.length) return ok(L("Dernières publications officielles repérées :", "آخر المنشورات الرسمية المرصودة:", "Latest official publications found:"), { list: [...(nw ? [nw.titre] : []), ...ev.map((e) => `${eventTitle(e, e.company_id != null ? T.name(e.company_id) : undefined, locale)} (${eventDay(e).split("-").reverse().join("/")})`)],
      sources: T.uniq([...(nw ? [T.src(nw.url)] : []), ...ev.slice(0, 2).map((e) => T.src(e.url, undefined, e.company_id != null ? T.name(e.company_id) : undefined))]), page: PATHS.updates });
  }

  // primes et parts par compagnie : le CGA donne les dernières années, la FTUSA toute la série depuis 2003
  if ((!p.metric || p.metric.id === "ef:CA" || p.metric.kind === "share") && (p.years.length || p.from || p.last || p.w.evolution || UP.test(q) || DOWN.test(q))) {
    const have = new Set(kb.parts.map((x) => x.annee));
    const old = ((await market()).secteur?.parts ?? []).filter((x) => !have.has(x.annee)).map((x) => ({ annee: x.annee, url: x.url, nb: x.nb_societes, hhi: String(x.hhi), total: String(Number(x.total_dt) / 1e6),
      parts: x.societes.filter((c) => c.company_id != null).map((c) => ({ id: c.company_id!, mdt: String(Number(c.primes_dt) / 1e6), pct: String(c.part_pct) })) }));
    T = tools({ ...kb, parts: [...kb.parts, ...old] }, locale);
  }

  const gapYears = p.years.length === 2 ? [Math.min(...p.years), Math.max(...p.years)] as const : null;

  // ——— poids des branches
  const branchAsk = /\b(poids|part|pourcentage|proportion|represente|pese|share|percentage|weight)\b|(حصه|نسبه|وزن|يمثل)/.test(q);
  const whichBranch = /\b(branche|branches|line of business|lines of business|branch)\b|(فرع|الفروع|فروع)/.test(q) && (p.w.rankHigh || p.w.rankLow || /\b(repartition|structure|quelles?|principales?|breakdown|which|main)\b|(توزيع|اكبر|ما هي)/.test(q));
  if (!p.gouv && ((p.branch && branchAsk && !p.metric?.id.startsWith("r:")) || whichBranch) && cs.length <= 1) {
    const ys = (await market()).secteur?.branches?.annees ?? [];
    const y = p.years.length ? ys.find((x) => x.annee === p.years[0]) : [...ys].reverse().find((x) => !one || x.societes.some((s) => s.company_id === one.id));
    const vals = y && (one ? y.societes.find((s) => s.company_id === one.id)?.valeurs : y.total) as Record<string, string> | undefined;
    if (y && vals) {
      const tot = Number(vals.total_directes);
      const rows = Object.keys(NAMES).flatMap((k) => (toNumber(vals[k]) ? [{ k, nm: L(...NAMES[k]!), v: Number(vals[k]), s: (Number(vals[k]) / tot) * 100 }] : [])).sort((a, b) => b.s - a.s);
      const id = p.branch?.id === "credit_export" ? "credit" : p.branch?.id;
      const r = rows.find((x) => x.k === id);
      const who = one ? one.nom : L("du marché", "من السوق", "of the market");
      const list = rows.map((x) => `${x.nm} : ${T.pc(x.s)} (${T.m(x.v / 1e6)})`);
      const s = { list, sources: [{ ...T.src(y.url, y.annee), page: y.page }], ctx: ctx(undefined, [y.annee]), page: one ? `compagnies/${one.id}/` : PATHS.market };
      if (r && !whichBranch) return ok(one ? L(`La branche ${r.nm} représente ${T.pc(r.s)} des primes de ${who} en ${y.annee}, soit ${T.m(r.v / 1e6)}.`, `يمثل فرع ${r.nm} نسبة ${T.pc(r.s)} من أقساط ${who} سنة ${y.annee}، أي ${T.m(r.v / 1e6)}.`, `The ${r.nm} branch makes up ${T.pc(r.s)} of the premiums of ${who} in ${y.annee}, or ${T.m(r.v / 1e6)}.`)
        : L(`La branche ${r.nm} pèse ${T.pc(r.s)} du marché en ${y.annee}, soit ${T.m(r.v / 1e6)}. C'est la ${rows.indexOf(r) === 0 ? "première" : `${rows.indexOf(r) + 1}e`} branche.`, `يمثل فرع ${r.nm} نسبة ${T.pc(r.s)} من السوق سنة ${y.annee}، أي ${T.m(r.v / 1e6)}، وهو في المرتبة ${rows.indexOf(r) + 1}.`, `The ${r.nm} branch accounts for ${T.pc(r.s)} of the market in ${y.annee}, or ${T.m(r.v / 1e6)}. It ranks number ${rows.indexOf(r) + 1}.`), s);
      const f = p.w.rankLow ? rows.at(-1)! : rows[0]!, g = rows[1];
      return ok(p.w.rankLow ? L(`La plus petite branche en ${y.annee} est ${f.nm}, avec ${T.pc(f.s)} des primes.`, `أصغر فرع سنة ${y.annee} هو ${f.nm} بنسبة ${T.pc(f.s)} من الأقساط.`, `The smallest branch in ${y.annee} is ${f.nm}, with ${T.pc(f.s)} of premiums.`)
        : L(`${one ? `Chez ${one.nom}, la` : "La"} première branche en ${y.annee} : ${f.nm}, avec ${T.pc(f.s)} des primes${g ? `, devant ${g.nm} (${T.pc(g.s)})` : ""}.`, `أكبر فرع ${one ? `لدى ${one.nom} ` : ""}سنة ${y.annee} هو ${f.nm} بنسبة ${T.pc(f.s)} من الأقساط${g ? `، يليه ${g.nm} (${T.pc(g.s)})` : ""}.`, `${one ? `At ${one.nom}, the` : "The"} largest branch in ${y.annee} is ${f.nm}, with ${T.pc(f.s)} of premiums${g ? `, ahead of ${g.nm} (${T.pc(g.s)})` : ""}.`), s);
    }
  }

  // ——— classement d'une branche : « qui est leader en auto », « meilleure compagnie en santé »
  if (p.branch && !cs.length && !metricOk?.id.startsWith("r:") && p.metric?.kind !== "agents" && (ASK_WHO.test(q) || BEST.test(q)) && (p.w.rankHigh || BEST.test(q) || /\b(leader|domine|dominant|numero un|premiere?)\b/.test(q))) {
    const ys = (await market()).secteur?.branches?.annees ?? [];
    const y = p.years.length ? ys.find((x) => x.annee === p.years[0]) : ys.at(-1);
    const id = p.branch.id === "credit_export" ? "credit" : p.branch.id;
    const tot = y ? toNumber((y.total as Record<string, string>)[id]) : null;
    if (y && tot) {
      const rows = y.societes.flatMap((s) => { const v = toNumber((s.valeurs as Record<string, string>)[id]); return v ? [{ nm: s.company_id !== null ? T.name(s.company_id) : s.libelle, v }] : []; }).sort((a, b) => b.v - a.v);
      const bn = L(...(NAMES[id] ?? [id, id, id]));
      if (rows[0]) return ok(L(`Branche ${bn} : la première compagnie est ${rows[0].nm}, avec ${T.m(rows[0].v / 1e6)} de primes en ${y.annee}, soit ${T.pc((rows[0].v / tot) * 100)} de la branche.`, `في فرع ${bn}، الشركة الأولى هي ${rows[0].nm}: ${T.m(rows[0].v / 1e6)} من الأقساط سنة ${y.annee}، أي ${T.pc((rows[0].v / tot) * 100)} من الفرع.`, `In ${bn} insurance, the leading company is ${rows[0].nm}: ${T.m(rows[0].v / 1e6)} of premiums in ${y.annee}, or ${T.pc((rows[0].v / tot) * 100)} of the branch.`)
        + (BEST.test(q) ? " " + L("C'est la taille, pas la qualité du service : aucune source officielle ne la mesure.", "هذا يخص الحجم لا جودة الخدمة: لا يوجد مصدر رسمي يقيسها.", "This is size, not quality of service, which no official source measures.") : ""),
        { list: rows.slice(0, 5).map((r, i) => `${i + 1}. ${r.nm} : ${T.m(r.v / 1e6)} (${T.pc((r.v / tot) * 100)})`), sources: [{ ...T.src(y.url, y.annee), page: y.page }], ctx: ctx(undefined, [y.annee]), page: PATHS.market });
    }
  }

  // ——— filtre par seuil : « ROE supérieur à 15 % », « primes de plus de 200 millions »
  const above = /\b(superieure?s? a|plus de|plus que|au dessus|depasse|depassent|depassant|above|over|more than|greater than|at least|au moins)\b|(اكثر من|فوق|تجاوز|يتجاوز|تتجاوز|اعلي من)/.test(q), below = /\b(inferieure?s? a|moins de|au dessous|en dessous|below|under|less than|lower than)\b|(اقل من|تحت|ادني من)/.test(q);
  const th = threshold(text);
  if (metricOk && !cs.length && (above || below) && th && ASK_WHO.test(q)) {
    const y = p.years[0] ?? T.lastYear(metricOk);
    const rows = T.rowsAt(metricOk, y).filter((r) => (above ? r.v > th.v : r.v < th.v)).sort((a, b) => (above ? b.v - a.v : a.v - b.v));
    const all = T.rowsAt(metricOk, y).length, lim = T.show(metricOk, th.v), lab = T.label(metricOk);
    return ok(rows.length ? L(`${rows.length} compagnie${rows.length > 1 ? "s" : ""} sur ${all} ${rows.length > 1 ? "sont" : "est"} ${above ? "au-dessus de" : "en dessous de"} ${lim} en ${y} (${lab}).`, `${rows.length} من ${all} شركة لديها ${lab} ${above ? "أعلى من" : "أقل من"} ${lim} سنة ${y}.`, `${rows.length} of ${all} companies have a ${lab} ${above ? "above" : "below"} ${lim} in ${y}.`)
      : L(`Aucune des ${all} compagnies lues n'est ${above ? "au-dessus de" : "en dessous de"} ${lim} en ${y} (${lab}).`, `لا توجد أي شركة من ${all} ${above ? "أعلى من" : "أقل من"} ${lim} سنة ${y} (${lab}).`, `None of the ${all} companies read is ${above ? "above" : "below"} ${lim} in ${y} (${lab}).`),
    { list: rows.map((r) => `${r.c.nom} : ${T.show(metricOk, r.v)}`), sources: T.uniq(rows.slice(0, 3).map((r) => T.src(r.url, y, metricOk.kind === "share" || /ftusa|cga/.test(r.url) ? undefined : r.c.nom))), ctx: ctx(metricOk.id, [y]), page: `analyse/?exercice=${y}` });
  }

  // ——— compagnies en perte
  if (!cs.length && ASK_WHO.test(q) && /\b(perdu de l argent|perdent de l argent|en perte|en pertes|deficit|deficitaires?|pertes?|resultat negatif|lost money|losing money|loss making|made a loss|in the red|negative result)\b|(خساره|خساير|الخاسره|خاسره|عجز)/.test(q) && !p.w.rankHigh) {
    const rn = M("ef:RN"), y = p.years[0] ?? T.lastYear(rn);
    const all = T.rowsAt(rn, y), rows = all.filter((r) => r.v < 0).sort((a, b) => a.v - b.v);
    return ok(rows.length ? L(`${rows.length} compagnie${rows.length > 1 ? "s" : ""} en perte en ${y}, sur ${all.length} dont les comptes sont lus : ${rows.map((r) => `${r.c.nom} (${T.m(r.v)})`).join(", ")}.`, `${rows.length} من ${all.length} شركة سجلت خسارة سنة ${y}: ${rows.map((r) => `${r.c.nom} (${T.m(r.v)})`).join("، ")}.`, `${rows.length} of the ${all.length} companies whose accounts are read made a loss in ${y}: ${rows.map((r) => `${r.c.nom} (${T.m(r.v)})`).join(", ")}.`)
      : L(`Aucune : les ${all.length} compagnies dont les comptes ${y} sont lus ont toutes un résultat net positif.`, `لا أحد: كل الشركات (${all.length}) التي قرئت حساباتها لسنة ${y} حققت نتيجة صافية إيجابية.`, `None: the ${all.length} companies whose ${y} accounts are read all have a positive net result.`),
    { sources: T.uniq((rows.length ? rows : all).slice(0, 3).map((r) => T.src(r.url, y, r.c.nom))), ctx: ctx("ef:RN", [y]), page: `analyse/?exercice=${y}` });
  }

  // ——— qui a le plus progressé (ou reculé)
  const up = UP.test(q), down = DOWN.test(q);
  if (!cs.length && !p.branch && !p.gouv && (up || down) && ASK_WHO.test(q) && (!p.metric || metricOk) && p.metric?.id !== "r:croissance" && !/\b(marche|secteur|market|sector)\b/.test(q.replace(/part[s]? de marche|market share/g, ""))) {
    const mt = metricOk ?? M("ef:CA");
    const y = gapYears ? gapYears[1] : p.from ? T.lastYear(mt) : p.years[0] ?? T.lastYear(mt), y0 = gapYears ? gapYears[0] : p.from ?? y - 1;
    const pts = mt.kind === "ratio" || mt.kind === "share";
    const rows = T.rowsAt(mt, y).flatMap((r) => { const b = T.read(r.c.id, mt, y0); return !b || (!pts && b.v < 1) ? [] : [{ ...r, b: b.v, g: pts ? r.v - b.v : (r.v / b.v - 1) * 100 }]; }).sort((a, b) => (down && !up ? a.g - b.g : b.g - a.g));
    const G = (g: number) => (pts ? `${g >= 0 ? "+" : "−"}${T.n(Math.abs(g), mt.kind === "share" ? 2 : 1)} ${L("point", "نقطة", "pt")}${locale === "fr" && Math.abs(g) >= 2 ? "s" : ""}` : T.signed(g));
    const f = rows[0];
    if (f) {
      const lab = T.label(mt), dn = down && !up;
      const none = dn && f.g >= 0;
      return ok(none ? L(`Aucune compagnie n'a reculé entre ${y0} et ${y} (${lab}). La plus faible hausse est celle de ${f.c.nom} : ${G(f.g)}.`, `لم تتراجع أي شركة بين ${y0} و${y} (${lab}). أضعف ارتفاع: ${f.c.nom} ${G(f.g)}.`, `No company fell between ${y0} and ${y} (${lab}). The smallest rise is ${f.c.nom}: ${G(f.g)}.`)
        : L(`${dn ? "Le plus fort recul" : "La plus forte progression"} entre ${y0} et ${y} (${lab}) est ${dn ? "celui" : "celle"} de ${f.c.nom} : ${G(f.g)}, de ${T.show(mt, f.b)} à ${T.show(mt, f.v)}.`, `${dn ? "أكبر تراجع" : "أكبر تقدم"} بين ${y0} و${y} (${lab}): ${f.c.nom} ${G(f.g)}، من ${T.show(mt, f.b)} إلى ${T.show(mt, f.v)}.`, `The ${dn ? "sharpest fall" : "strongest growth"} between ${y0} and ${y} (${lab}) is ${f.c.nom}: ${G(f.g)}, from ${T.show(mt, f.b)} to ${T.show(mt, f.v)}.`),
      { list: rows.filter((r) => !dn || none || r.g < 0).slice(0, 5).map((r, i) => `${i + 1}. ${r.c.nom} : ${G(r.g)}`), sources: T.uniq([T.src(f.url, y, /ftusa|cga/.test(f.url) ? undefined : f.c.nom)]), ctx: ctx(mt.id, [y]), page: mt.id === "ef:CA" || mt.kind === "share" ? PATHS.market : `analyse/?exercice=${y}` });
    }
  }

  // ——— calculs sur plusieurs compagnies
  if (cs.length >= 2 && (metricOk || !p.metric)) {
    const mt = metricOk ?? (/\b(rentable|rentabilite|profitable)\b|(مربح|مردود)/.test(q) ? M("r:roe") : /\b(plus|moins) (solide|solvable)|more solid|safer/.test(q) ? M("r:tms") : M("ef:CA"));
    const plus = /\b(additionn\w*|somme|cumul\w*|a (eux|elles) (deux|trois)|ensemble|reunies?|au total|together|sum|combined|added|total)\b|(مجموع|معا|جمله)/.test(q.replace(/ratio combine|combined ratio/g, "")) || (/ (plus|و زايد|زايد) /.test(pad) && !p.w.rankHigh && !/\bplus (que|de|grand|gros|petit|rentable|solide|forte?)/.test(q));
    const gap = /\b(difference|ecart|fois plus|combien de plus|de plus que|gap|how much more|times (bigger|larger))\b|(الفرق|فارق|كم مره)/.test(q);
    const years = [...T.years].reverse();
    const y = p.years[0] ?? years.find((yy) => cs.every((c) => T.read(c.id, mt, yy)));
    const vs = y !== undefined ? cs.map((c) => ({ c, r: T.read(c.id, mt, y) })) : [];
    if (y !== undefined && vs.length && vs.every((x) => x.r)) {
      const s = { list: vs.map((x) => `${x.c.nom} : ${T.show(mt, x.r!.v)}`), sources: T.uniq(vs.map((x) => T.src(x.r!.url, y, /ftusa|cga/.test(x.r!.url) ? undefined : x.c.nom))), ctx: ctx(mt.id, [y]), page: `duel/?onglet=evolution&societes=${cs.map((c) => c.id).join(",")}` };
      const names = [cs.slice(0, -1).map((c) => c.nom).join(L(", ", "، ", ", ")), cs.at(-1)!.nom].filter(Boolean).join(L(" et ", " و", " and "));
      if (plus && mt.kind !== "ratio") {
        const t = sum(vs.map((x) => x.r!.v));
        const pt = kb.parts.find((x) => x.annee === y), sh = mt.id === "ef:CA" && pt ? sum(cs.map((c) => Number(pt.parts.find((x) => x.id === c.id)?.pct ?? 0))) : null;
        return ok(L(`${names} réunies : ${T.show(mt, t)} (${T.label(mt)}, ${y})${sh ? `, soit ${T.pc(sh)} du marché` : ""}.`, `${names} معًا: ${T.show(mt, t)} (${T.label(mt)}، ${y})${sh ? `، أي ${T.pc(sh)} من السوق` : ""}.`, `${names} together: ${T.show(mt, t)} (${T.label(mt)}, ${y})${sh ? `, or ${T.pc(sh)} of the market` : ""}.`), s);
      }
      const [a, b] = [...vs].sort((x, z) => z.r!.v - x.r!.v);
      if (gap && cs.length === 2) {
        const d = a!.r!.v - b!.r!.v, pts = mt.kind === "ratio" || mt.kind === "share", k = b!.r!.v > 0 ? a!.r!.v / b!.r!.v : 0;
        const dd = pts && !T.isX(mt) ? `${T.n(d, 1)} ${L("points", "نقطة", "points")}` : T.show(mt, d);
        return ok(L(`${a!.c.nom} est devant ${b!.c.nom} de ${dd} en ${y} (${T.label(mt)})${!pts && k >= 1.05 ? `, soit ${T.n(k, 1)} fois plus` : ""}.`, `تتقدم ${a!.c.nom} على ${b!.c.nom} بـ${dd} سنة ${y} (${T.label(mt)})${!pts && k >= 1.05 ? `، أي ${T.n(k, 1)} مرة` : ""}.`, `${a!.c.nom} is ahead of ${b!.c.nom} by ${dd} in ${y} (${T.label(mt)})${!pts && k >= 1.05 ? `, or ${T.n(k, 1)} times as much` : ""}.`), s);
      }
      // « STAR est-elle plus grande que BIAT ? » : oui ou non, puis les deux valeurs
      const than = cs.length === 2 && / (plus|moins|bigger|larger|smaller|more|less|safer|اكبر|اصغر|اكثر|اقل) /.test(pad) && / (que|qu|than|من) /.test(pad) && !/ (qui|laquelle|lequel|which|who) /.test(pad)
        && (!!metricOk || /\b(grande?|grosse?|petite?|rentable|solide|solvable|bigger|larger|smaller|profitable|solid|safer)\b|(اكبر|اصغر)/.test(q));
      if (than && a!.r!.v !== b!.r!.v) {
        // la première compagnie citée est celle dont on demande si elle est devant
        const at = (c: KbCompany) => Math.min(...[c.nom, ...c.keys].map((x) => pad.indexOf(` ${norm(x)} `)).filter((x) => x >= 0), 1e6);
        const [s1, s2] = at(a!.c) <= at(b!.c) ? [a!, b!] : [b!, a!];
        const yes = (s1.r!.v > s2.r!.v) === !/ (moins|petite?|smaller|less|اصغر|اقل) /.test(pad);
        return ok(L(`${yes ? "Oui" : "Non"} : ${s1.c.nom} ${T.show(mt, s1.r!.v)}, ${s2.c.nom} ${T.show(mt, s2.r!.v)} en ${y} (${T.label(mt)}).`, `${yes ? "نعم" : "لا"}: ${s1.c.nom} ${T.show(mt, s1.r!.v)}، ${s2.c.nom} ${T.show(mt, s2.r!.v)} سنة ${y} (${T.label(mt)}).`, `${yes ? "Yes" : "No"}: ${s1.c.nom} ${T.show(mt, s1.r!.v)}, ${s2.c.nom} ${T.show(mt, s2.r!.v)} in ${y} (${T.label(mt)}).`), s);
      }
      // « qui est la plus rentable, STAR ou COMAR ? » : dire laquelle, pas seulement montrer les valeurs
      if (metricOk && cs.length === 2 && (p.w.rankHigh || p.w.rankLow || BEST.test(q) || / (ou|or|او) /.test(pad))) {
        const low = mt.kind === "ratio" && LOWER.has(mt.key), first = (p.w.rankLow && !p.w.rankHigh) || (low && BEST.test(q)) ? b! : a!, sec = first === a ? b! : a!;
        return ok(L(`${first.c.nom} : ${T.show(mt, first.r!.v)}, contre ${T.show(mt, sec.r!.v)} pour ${sec.c.nom} en ${y} (${T.label(mt)}).`, `${first.c.nom}: ${T.show(mt, first.r!.v)} مقابل ${T.show(mt, sec.r!.v)} لـ${sec.c.nom} سنة ${y} (${T.label(mt)}).`, `${first.c.nom}: ${T.show(mt, first.r!.v)}, against ${T.show(mt, sec.r!.v)} for ${sec.c.nom} in ${y} (${T.label(mt)}).`), s);
      }
    }
    // « laquelle est la meilleure ? » : cinq critères, on compte
    if (cs.length === 2 && !p.metric && (BEST.test(q) || GOOD.test(q) || / (ou|or|او) /.test(pad))) {
      const [a, b] = cs as [KbCompany, KbCompany];
      const crit = ["ef:CA", "r:roe", "r:combine", "r:tms", "ef:RN"].flatMap((id) => { const mm = M(id); const yy = years.find((x) => T.read(a.id, mm, x) && T.read(b.id, mm, x)); return yy ? [{ mm, yy, x: T.read(a.id, mm, yy)!, z: T.read(b.id, mm, yy)! }] : []; });
      if (crit.length >= 3) {
        const win = (c: (typeof crit)[number]) => (c.x.v === c.z.v ? null : (c.x.v > c.z.v) !== LOWER.has(c.mm.key) ? a : b);
        const wa = crit.filter((c) => win(c) === a).length, wb = crit.filter((c) => win(c) === b).length;
        const f = wa >= wb ? a : b;
        return ok((wa === wb ? L(`Égalité : ${a.nom} et ${b.nom} gagnent chacune ${wa} critères sur ${crit.length}.`, `تعادل: ${wa} معايير لكل من ${a.nom} و${b.nom} من أصل ${crit.length}.`, `It is a tie: ${a.nom} and ${b.nom} each win ${wa} criteria out of ${crit.length}.`)
          : L(`Sur les chiffres publiés, ${f.nom} passe devant : ${Math.max(wa, wb)} critères sur ${crit.length}.`, `حسب الأرقام المنشورة، تتقدم ${f.nom}: ${Math.max(wa, wb)} معايير من ${crit.length}.`, `On the published figures, ${f.nom} comes out ahead: ${Math.max(wa, wb)} criteria out of ${crit.length}.`)) + " " + L("Cela ne dit rien des prix ni de la qualité du service.", "هذا لا يخص الأسعار ولا جودة الخدمة.", "This says nothing about prices or quality of service."),
        { list: crit.map((c) => `${T.label(c.mm)} ${c.yy} : ${a.nom} ${T.show(c.mm, c.x.v)}, ${b.nom} ${T.show(c.mm, c.z.v)}`), sources: T.uniq(crit.flatMap((c) => [T.src(c.x.url, c.yy, /ftusa|cga/.test(c.x.url) ? undefined : a.nom), T.src(c.z.url, c.yy, /ftusa|cga/.test(c.z.url) ? undefined : b.nom)])).slice(0, 4), ctx: ctx(), page: `${PATHS.duel}?a=c${a.id}&b=c${b.id}` });
      }
    }
  }

  // ——— moyenne et médiane
  if (metricOk && !cs.length && /\b(moyenne|moyen|mediane|average|median)\b|(متوسط|معدل)/.test(q)) {
    const y = p.years[0] ?? T.lastYear(metricOk);
    const v = T.rowsAt(metricOk, y).map((r) => r.v).sort((a, b) => a - b);
    if (v.length) {
      const med = v.length % 2 ? v[(v.length - 1) / 2]! : (v[v.length / 2 - 1]! + v[v.length / 2]!) / 2, r0 = T.rowsAt(metricOk, y)[0]!;
      return ok(L(`En ${y}, la moyenne simple des ${v.length} compagnies est de ${T.show(metricOk, sum(v) / v.length)} (${T.label(metricOk)}). La moitié est au-dessous de ${T.show(metricOk, med)}.`, `سنة ${y}، المتوسط البسيط لـ${v.length} شركة هو ${T.show(metricOk, sum(v) / v.length)} (${T.label(metricOk)})، ونصفها أقل من ${T.show(metricOk, med)}.`, `In ${y}, the simple average of the ${v.length} companies is ${T.show(metricOk, sum(v) / v.length)} (${T.label(metricOk)}). Half of them are below ${T.show(metricOk, med)}.`), { sources: [T.src(r0.url, y, /ftusa|cga/.test(r0.url) ? undefined : r0.c.nom)], ctx: ctx(metricOk.id, [y]), page: `analyse/?exercice=${y}` });
    }
  }

  // ——— avis sur une compagnie : forces et points à surveiller par rapport au secteur
  const topical = !p.metric || ["r:roe", "r:tms", "r:marge", "ef:RN", "share"].includes(p.metric.id);
  if (one && topical && !p.branch && GOOD.test(q) && !p.w.evolution && one.type !== "reassurance") {
    const c = one, ys = Object.keys(kb.ef[String(c.id)] ?? {}).map(Number).sort((a, b) => b - a);
    const y = p.years[0] && ys.includes(p.years[0]) ? p.years[0] : ys[0];
    const e = y !== undefined ? kb.ef[String(c.id)]?.[String(y)] : undefined;
    if (e && y !== undefined) {
      const pos: string[] = [], neg: string[] = [];
      const cmp = (code: string, hi: [string, string, string], lo: [string, string, string], better: "up" | "down", lim: number) => {
        const v = e.r[code] != null ? Number(e.r[code]) * 100 : null, s = kb.secteur[String(y)]?.r[code] != null ? Number(kb.secteur[String(y)]!.r[code]) * 100 : null;
        if (v === null) return;
        const good = better === "up" ? v >= (s ?? lim) : v <= (s ?? lim);
        (good ? pos : neg).push(`${L(...(good ? hi : lo))} (${T.pc(v)}${s !== null ? L(`, secteur ${T.pc(s)}`, `، القطاع ${T.pc(s)}`, `, sector ${T.pc(s)}`) : ""})`);
      };
      const rn = toNumber(e.p.RN);
      cmp("roe", ["rentabilité supérieure au secteur", "مردودية أعلى من القطاع", "profitability above the sector"], ["rentabilité inférieure au secteur", "مردودية أقل من القطاع", "profitability below the sector"], "up", 9);
      cmp("combine", ["ratio combiné mieux maîtrisé", "نسبة مجمعة أفضل", "better combined ratio"], ["ratio combiné plus lourd", "نسبة مجمعة أثقل", "heavier combined ratio"], "down", 100);
      const tms = e.r.tms != null ? Number(e.r.tms) * 100 : null;
      if (tms !== null) (tms >= 100 ? pos : neg).push(`${tms >= 100 ? L("marge de solvabilité au-dessus du minimum", "هامش ملاءة فوق الحد الأدنى", "solvency margin above the minimum") : L("marge de solvabilité sous le minimum", "هامش ملاءة دون الحد الأدنى", "solvency margin below the minimum")} (${T.pc(tms, 0)}, ${L("calcul simplifié", "حساب مبسط", "simplified calculation")})`);
      const pt = kb.parts[0], pv = kb.parts.find((x) => x.annee === (pt?.annee ?? 0) - 1), me = pt?.parts.find((x) => x.id === c.id), mv = pv?.parts.find((x) => x.id === c.id);
      if (pt && pv && me && mv) {
        const g = (Number(me.mdt) / Number(mv.mdt) - 1) * 100, gm = (sum(pt.parts.map((x) => Number(x.mdt))) / sum(pv.parts.map((x) => Number(x.mdt))) - 1) * 100;
        (g >= gm ? pos : neg).push(`${g >= gm ? L("primes en croissance plus rapide que le marché", "نمو الأقساط أسرع من السوق", "premiums growing faster than the market") : L("primes en croissance moins rapide que le marché", "نمو الأقساط أبطأ من السوق", "premiums growing slower than the market")} (${T.signed(g)}, ${L("marché", "السوق", "market")} ${T.signed(gm)})`);
      }
      const rk = me && pt ? [...pt.parts].sort((a, b) => Number(b.pct) - Number(a.pct)).indexOf(me) + 1 : null;
      const yesno = /\b(rentable|profitable)\b|(مربحه|رابحه)/.test(q) && rn !== null ? (rn > 0 ? L("Oui. ", "نعم. ", "Yes. ") : L("Non. ", "لا. ", "No. ")) : "";
      const lead = L(`${c.nom} ${rn !== null ? `a ${rn >= 0 ? "gagné" : "perdu"} ${T.m(Math.abs(rn) / 1e6)} en ${y}` : `, exercice ${y}`}${rk ? ` et occupe la ${rk === 1 ? "1re" : `${rk}e`} place du marché (${T.pc(Number(me!.pct))})` : ""}.`, `${c.nom} ${rn !== null ? `${rn >= 0 ? "ربحت" : "خسرت"} ${T.m(Math.abs(rn) / 1e6)} سنة ${y}` : `سنة ${y}`}${rk ? ` وتحتل المرتبة ${rk} في السوق (${T.pc(Number(me!.pct))})` : ""}.`, `${c.nom} ${rn !== null ? `${rn >= 0 ? "earned" : "lost"} ${T.m(Math.abs(rn) / 1e6)} in ${y}` : `in ${y}`}${rk ? ` and ranks number ${rk} in the market (${T.pc(Number(me!.pct))})` : ""}.`);
      const P = pos.length ? L(`Points forts : ${pos.join(" ; ")}.`, `نقاط القوة: ${pos.join("؛ ")}.`, `Strengths: ${pos.join("; ")}.`) : "", N = neg.length ? L(`À surveiller : ${neg.join(" ; ")}.`, `للمتابعة: ${neg.join("؛ ")}.`, `To watch: ${neg.join("; ")}.`) : "";
      return ok([yesno + lead, P, N, L("C'est une lecture automatique des comptes publiés, pas un conseil.", "هذه قراءة آلية للحسابات المنشورة وليست نصيحة.", "This is an automatic reading of the published accounts, not advice.")].filter(Boolean).join("\n"),
        { say: [yesno + lead, P, N].filter(Boolean), sources: T.uniq([T.src(e.url, y, c.nom), ...(pt && me ? [T.src(pt.url, pt.annee)] : [])]), ctx: ctx(undefined, [y]), page: `compagnies/${c.id}/comprendre/`, suggestions: [L(`Évolution des primes de ${c.nom}`, `تطور أقساط ${c.nom}`, `Trend of the premiums of ${c.nom}`), L(`Quelles sont les branches de ${c.nom} ?`, `ما هي فروع ${c.nom}؟`, `Which are the branches of ${c.nom}?`), L(`Compare ${c.nom} et ${c.cle === "STAR" ? "COMAR" : "STAR"}`, `قارن ${c.nom} و ${c.cle === "STAR" ? "كومار" : "ستار"}`, `Compare ${c.nom} and ${c.cle === "STAR" ? "COMAR" : "STAR"}`)] });
    }
  }

  // ——— « la meilleure compagnie » : tout dépend du critère, on donne la première pour chacun
  if (!cs.length && !p.metric && !p.branch && !p.gouv && BEST.test(q) && ASK_WHO.test(q)) {
    const crit: [string, [string, string, string]][] = [["ef:CA", ["la plus grande (primes)", "الأكبر (الأقساط)", "largest (premiums)"]], ["ef:RN", ["le plus gros bénéfice", "أكبر ربح", "highest profit"]], ["r:roe", ["la plus rentable (ROE)", "الأكثر مردودية", "most profitable (ROE)"]], ["r:combine", ["le meilleur ratio combiné", "أفضل نسبة مجمعة", "best combined ratio"]]];
    const got = crit.flatMap(([id, l]) => { const mm = M(id), y = p.years[0] ?? T.lastYear(mm); const r = T.rowsAt(mm, y).filter((x) => mm.kind !== "ratio" || x.v > 0).sort((a, b) => (LOWER.has(mm.key) ? a.v - b.v : b.v - a.v))[0]; return r ? [{ l: L(...l), r, y, mm }] : []; });
    if (got.length) return ok(L("Cela dépend de ce que vous cherchez. ", "الأمر يتوقف على ما تبحث عنه. ", "It depends on what you are looking for. ") + got.map((g) => `${g.l[0]!.toUpperCase()}${g.l.slice(1)}${locale === "fr" ? " :" : ":"} ${g.r.c.nom}, ${T.show(g.mm, g.r.v)}`).join(L(". ", ". ", ". ")) + `. ${L(`Chiffres ${got[0]!.y}. Les prix et la qualité du service ne sont mesurés par aucune source officielle.`, `أرقام ${got[0]!.y}. لا يوجد مصدر رسمي يقيس الأسعار أو جودة الخدمة.`, `Figures for ${got[0]!.y}. No official source measures prices or quality of service.`)}`,
      { sources: T.uniq(got.map((g) => T.src(g.r.url, g.y, /ftusa|cga/.test(g.r.url) ? undefined : g.r.c.nom))), page: PATHS.compare, suggestions: got.slice(0, 2).map((g) => L(`Que penses-tu de ${g.r.c.nom} ?`, `ما رأيك في ${g.r.c.nom}؟`, `What do you think of ${g.r.c.nom}?`)) });
  }

  // ——— évolution d'une compagnie : le total sur la période, pas seulement la dernière année
  if (one && !p.branch && !p.quarter && (up || down || p.w.evolution || p.from || gapYears) && (metricOk ?? !p.metric)) {
    const mt = metricOk ?? M("ef:CA");
    const all = T.years.flatMap((y) => { const r = T.read(one.id, mt, y); return r ? [{ y, ...r }] : []; });
    const single = !gapYears && !p.from && p.years.length === 1 ? p.years[0]! : undefined;
    const b = all.filter((x) => x.y <= (gapYears?.[1] ?? single ?? 9999)).at(-1);
    const a = b && all.find((x) => x.y >= (gapYears?.[0] ?? p.from ?? (single !== undefined || !/\b(evolution|evolue|tendance|trend|historique|depuis|over time)\b|(تطور|منذ)/.test(q) ? b.y - 1 : p.last ? b.y - p.last : 0)) && x.y < b.y);
    if (a && b && (!gapYears || (a.y === gapYears[0] && b.y === gapYears[1])) && (single === undefined || b.y === single)) {
      const pts = mt.kind === "ratio" || mt.kind === "share", d = pts ? b.v - a.v : a.v > 0 ? (b.v / a.v - 1) * 100 : null, k = b.y - a.y;
      if (d !== null) {
        const g = pts ? (T.isX(mt) ? T.n(Math.abs(d), 2) : `${T.n(Math.abs(d), 1)} ${L(Math.abs(d) >= 2 ? "points" : "point", "نقطة", "points")}`) : T.pc(Math.abs(d));
        const yes = /\b(est ce que|a t elle|a t il|ont elles|t elle|did|has|is)\b|^(هل)/.test(q) && (up || down) ? ((d >= 0) === (up || !down) ? L("Oui. ", "نعم. ", "Yes. ") : L("Non. ", "لا. ", "No. ")) : /\b(pourquoi|why)\b|(لماذا)/.test(q) && (up !== down) && (d >= 0) !== up ? L("En fait, non. ", "في الواقع لا. ", "Actually, no. ") : "";
        const avg = !pts && k > 1 && b.v > 0 ? T.signed(((b.v / a.v) ** (1 / k) - 1) * 100) : "";
        return ok(yes + L(`${one.nom}, ${T.label(mt)} : ${d >= 0 ? "hausse" : "baisse"} de ${g} entre ${a.y} et ${b.y}, de ${T.show(mt, a.v)} à ${T.show(mt, b.v)}${avg ? `, soit ${avg} par an en moyenne` : ""}.`, `${one.nom}، ${T.label(mt)}: ${d >= 0 ? "ارتفاع" : "انخفاض"} بـ${g} بين ${a.y} و${b.y}، من ${T.show(mt, a.v)} إلى ${T.show(mt, b.v)}${avg ? `، أي ${avg} سنويًا في المتوسط` : ""}.`, `${one.nom}, ${T.label(mt)}: ${d >= 0 ? "up" : "down"} ${g} between ${a.y} and ${b.y}, from ${T.show(mt, a.v)} to ${T.show(mt, b.v)}${avg ? `, or ${avg} a year on average` : ""}.`),
          { list: all.filter((x) => x.y >= a.y && x.y <= b.y).map((x) => `${x.y} : ${T.show(mt, x.v)}`), sources: T.uniq([T.src(b.url, b.y, /ftusa|cga/.test(b.url) ? undefined : one.nom), T.src(a.url, a.y, /ftusa|cga/.test(a.url) ? undefined : one.nom)]), ctx: ctx(mt.id, [b.y]), page: `compagnies/${one.id}/` });
      }
    }
  }

  // ——— primes du marché pour une année : la série de la FTUSA remonte à 2003
  if (!cs.length && !p.branch && !p.gouv && premiumsAllOf(p) && p.years.length === 1 && !p.from && !p.w.evolution && !ASK_WHO.test(q.replace(/\b(quelle?s?) (est|sont|etaient|etait)\b/g, ""))) {
    const s = (await market()).secteur?.primes_totales_md ?? [], r = s.find((x) => x.annee === p.years[0]), b = s.find((x) => x.annee === p.years[0]! - 1);
    if (r) return ok(L(`Le marché a collecté ${T.m(Number(r.valeur))} de primes en ${r.annee}${b ? ` (${T.signed((Number(r.valeur) / Number(b.valeur) - 1) * 100)} sur un an)` : ""}.`, `جمع السوق ${T.m(Number(r.valeur))} من الأقساط سنة ${r.annee}${b ? ` (${T.signed((Number(r.valeur) / Number(b.valeur) - 1) * 100)} على سنة)` : ""}.`, `The market wrote ${T.m(Number(r.valeur))} of premiums in ${r.annee}${b ? ` (${T.signed((Number(r.valeur) / Number(b.valeur) - 1) * 100)} year on year)` : ""}.`), { sources: [{ ...T.src(r.url, r.annee), page: r.page }], ctx: ctx("ef:CA", [r.annee]), page: PATHS.market });
  }

  // ——— le marché : évolution sur une période, ou état général
  const aboutMarket = /\b(marche|secteur|assurance tunisienne|assurance en tunisie|market|sector|industry)\b|(السوق|القطاع|سوق|قطاع)/.test(q);
  const premiumsAll = premiumsAllOf(p);
  if (!cs.length && !p.gouv && (!p.metric || premiumsAll) && !ASK_WHO.test(q.replace(/\b(quelle?s?) (est|sont|a)\b/g, "")) && ((up || down || p.w.evolution) && (aboutMarket || premiumsAll || p.branch))) {
    const mk = await market();
    const id = p.branch?.id === "credit_export" ? "credit" : p.branch?.id;
    const s: Series = id && id !== "non_vie" ? new Map((mk.secteur?.branches?.annees ?? []).flatMap((y) => { const v = toNumber((y.total as Record<string, string>)[id]); return v ? [[y.annee, v / 1e6] as const] : []; })) : id ? new Map() : new Map((mk.secteur?.primes_totales_md ?? []).map((x) => [x.annee, Number(x.valeur)]));
    const ys = [...s.keys()].sort((a, b) => a - b), last = ys.at(-1);
    if (last !== undefined) {
      const y1 = gapYears && s.has(gapYears[1]) ? gapYears[1] : !p.from && p.years.length === 1 && s.has(p.years[0]!) ? p.years[0]! : last;
      const want = gapYears?.[0] ?? p.from ?? (p.last ? y1 - p.last : y1 - 1), y0 = ys.filter((y) => y >= want && y < y1)[0];
      if (y0 !== undefined) {
        const a = s.get(y0)!, b = s.get(y1)!, g = (b / a - 1) * 100, k = y1 - y0, avg = ((b / a) ** (1 / k) - 1) * 100;
        const what = id ? L(`primes de la branche ${NAMES[id]?.[0] ?? id}`, `أقساط فرع ${NAMES[id]?.[1] ?? id}`, `premiums of the ${NAMES[id]?.[2] ?? id} branch`) : L("primes du marché", "أقساط السوق", "market premiums");
        const inf = kb.taux.find((x) => x.code === "IPC_GLISSEMENT");
        return ok(L(`${(g >= 0) === (up || !down) ? "Oui, les" : "Non, les"} ${what} ont ${g >= 0 ? "augmenté" : "baissé"} de ${T.pc(Math.abs(g))} entre ${y0} et ${y1} : de ${T.m(a)} à ${T.m(b)}${k > 1 ? `, soit ${T.signed(avg)} par an en moyenne` : ""}.`, `${g >= 0 ? "ارتفعت" : "انخفضت"} ${what} بنسبة ${T.pc(Math.abs(g))} بين ${y0} و${y1}: من ${T.m(a)} إلى ${T.m(b)}${k > 1 ? `، أي ${T.signed(avg)} سنويًا في المتوسط` : ""}.`, `The ${what} ${g >= 0 ? "rose" : "fell"} by ${T.pc(Math.abs(g))} between ${y0} and ${y1}: from ${T.m(a)} to ${T.m(b)}${k > 1 ? `, or ${T.signed(avg)} a year on average` : ""}.`).replace(/^(Oui|Non), les/, /\b(est ce que|t il|t elle|elles?|ils?)\b/.test(q) && !/\bcombien\b/.test(q) ? "$1, les" : "Les")
          + (!id && k === 1 && g > 0 && y1 === ys.at(-1) && inf ? " " + L(`L'inflation est de ${T.pc(Number(inf.valeur), 2)}, donc une partie de la hausse vient des prix.`, `ونسبة التضخم ${T.pc(Number(inf.valeur), 2)}، فجزء من الارتفاع ناتج عن الأسعار.`, `Inflation is ${T.pc(Number(inf.valeur), 2)}, so part of the rise comes from prices.`) : ""),
        { list: ys.filter((y) => y >= y0 && y <= y1).map((y) => `${y} : ${T.m(s.get(y)!)}`), say: undefined, sources: mk.secteur ? [T.src((id ? mk.secteur.branches!.annees.find((x) => x.annee === y1)?.url : mk.secteur.primes_totales_md.find((x) => x.annee === y1)?.url) ?? "", y1)] : [], ctx: ctx("ef:CA", [y1]), page: PATHS.market, suggestions: [L("Pourquoi les primes ont augmenté ?", "لماذا ارتفعت الأقساط؟", "Why did premiums rise?")] });
      }
    }
  }
  if (!cs.length && !p.metric && !p.branch && !p.gouv && (aboutMarket || /\b(assurance|insurance)\b|(التامين)/.test(q)) && /\b(resume|resumer|situation|etat|bilan|synthese|chiffres cles|comment (va|se porte)|se porte|probleme|problemes|defi|defis|faiblesses?|parle|apercu|presente|general|summary|summarise|overview|state|how is|key figures|problems|challenges|about|tell)\b|(ملخص|لخص|وضع|حاله|لمحه|ارقام|مشاكل|تحديات|حدثني)/.test(q)) {
    const mk = await market(), s = mk.secteur, pt = kb.parts[0];
    if (s && pt) {
      const tot = s.primes_totales_md.at(-1)!, pr = s.primes_totales_md.at(-2), pen = s.penetration.at(-1), y = String(tot.annee), sec = kb.secteur[y];
      const br = s.branches?.annees.at(-1), sh = (k: string) => (br ? ((toNumber((br.total as Record<string, string>)[k]) ?? 0) / Number(br.total.total_directes)) * 100 : 0);
      const top = [...pt.parts].sort((a, b) => Number(b.pct) - Number(a.pct)).slice(0, 3);
      const lines = [
        L(`Le marché a collecté ${T.m(Number(tot.valeur))} de primes en ${y}${pr ? `, ${T.signed((Number(tot.valeur) / Number(pr.valeur) - 1) * 100)} sur un an` : ""}.`, `جمع السوق ${T.m(Number(tot.valeur))} من الأقساط سنة ${y}${pr ? `، ${T.signed((Number(tot.valeur) / Number(pr.valeur) - 1) * 100)} على سنة` : ""}.`, `The market wrote ${T.m(Number(tot.valeur))} of premiums in ${y}${pr ? `, ${T.signed((Number(tot.valeur) / Number(pr.valeur) - 1) * 100)} year on year` : ""}.`),
        br ? L(`L'automobile pèse ${T.pc(sh("auto"), 0)} des primes, la vie ${T.pc(sh("vie"), 0)} et la santé ${T.pc(sh("sante"), 0)}.`, `تمثل السيارات ${T.pc(sh("auto"), 0)} من الأقساط، والحياة ${T.pc(sh("vie"), 0)}، والصحة ${T.pc(sh("sante"), 0)}.`, `Motor makes up ${T.pc(sh("auto"), 0)} of premiums, life ${T.pc(sh("vie"), 0)} and health ${T.pc(sh("sante"), 0)}.`) : "",
        L(`Les trois premières compagnies sont ${top.map((x) => `${T.name(x.id)} (${T.pc(Number(x.pct))})`).join(", ")}.`, `الشركات الثلاث الأولى: ${top.map((x) => `${T.name(x.id)} (${T.pc(Number(x.pct))})`).join("، ")}.`, `The top three companies are ${top.map((x) => `${T.name(x.id)} (${T.pc(Number(x.pct))})`).join(", ")}.`),
        sec?.r.combine ? L(`Le ratio combiné du secteur est de ${T.pc(Number(sec.r.combine) * 100)} : sinistres et frais absorbent ${Number(sec.r.combine) >= 0.995 ? "toutes les primes, le bénéfice vient des placements" : "presque toutes les primes"}.`, `النسبة المجمعة للقطاع ${T.pc(Number(sec.r.combine) * 100)}: ${Number(sec.r.combine) >= 0.995 ? "تمتص الحوادث والمصاريف كل الأقساط، ويأتي الربح من التوظيفات" : "تمتص الحوادث والمصاريف أغلب الأقساط"}.`, `The sector's combined ratio is ${T.pc(Number(sec.r.combine) * 100)}: claims and expenses absorb ${Number(sec.r.combine) >= 0.995 ? "all premiums, so profit comes from investments" : "almost all premiums"}.`) : "",
        pen ? L(`L'assurance ne représente que ${T.pc(Number(pen.valeur), 2)} du PIB : la marge de progression reste large.`, `لا يمثل التأمين سوى ${T.pc(Number(pen.valeur), 2)} من الناتج الداخلي، وهامش النمو يبقى واسعًا.`, `Insurance is only ${T.pc(Number(pen.valeur), 2)} of GDP, so there is still room to grow.`) : "",
      ].filter(Boolean);
      if (/\b(problemes?|defis?|faiblesses?|problems|challenges|weaknesses)\b|(مشاكل|تحديات)/.test(q)) {
        const auto = (mk as unknown as { auto?: { annees: { annee: number; valeurs: Record<string, number> }[] } }).auto?.annees.at(-1);
        const sp = auto?.valeurs.primes_acquises ? (auto.valeurs.charges_sinistres! / auto.valeurs.primes_acquises) * 100 : null;
        lines.splice(0, 3, L("Voici ce que les chiffres montrent :", "هذا ما تبيّنه الأرقام:", "Here is what the figures show:"), L(`Le marché dépend de l'automobile (${T.pc(sh("auto"), 0)} des primes)${sp ? `, où les sinistres prennent ${T.pc(sp)} des primes acquises en ${auto!.annee}` : ""}.`, `يعتمد السوق على السيارات (${T.pc(sh("auto"), 0)} من الأقساط)${sp ? `، حيث تستهلك الحوادث ${T.pc(sp)} من الأقساط المكتسبة سنة ${auto!.annee}` : ""}.`, `The market relies on motor insurance (${T.pc(sh("auto"), 0)} of premiums)${sp ? `, where claims take ${T.pc(sp)} of earned premiums in ${auto!.annee}` : ""}.`));
      }
      return ok(lines.join("\n"), { say: lines, sources: [{ ...T.src(tot.url, tot.annee), page: tot.page }], page: PATHS.market, ctx: ctx(undefined, [tot.annee]), suggestions: [L("Quelle compagnie a le plus progressé ?", "ما هي الشركة التي تقدمت أكثر؟", "Which company grew the most?"), L("Quelle est la plus grande branche ?", "ما هو أكبر فرع؟", "Which is the largest branch?"), L("Compare la Tunisie et le Maroc", "قارن تونس بالمغرب", "Compare Tunisia and Morocco")] });
    }
  }
  void prev;
  return null;
}

/** Questions proches, quand rien ne répond avec certitude : jamais une réponse au hasard. */
export function near(text: string, o: Pick<BrainOptions, "kb" | "locale">): string[] {
  const { kb, locale } = o, { L } = tools(kb, locale), q = plain(text);
  const p = parse(q, kb, new Date().getFullYear(), locale === "en");
  const out: string[] = [];
  const c = p.companies[0];
  if (c) out.push(L(`Que penses-tu de ${c.nom} ?`, `ما رأيك في ${c.nom}؟`, `What do you think of ${c.nom}?`), L(`Primes de ${c.nom}`, `أقساط ${c.nom}`, `Premiums of ${c.nom}`));
  const t = findTerm(q, locale);
  if (t) out.push(L(`C'est quoi : ${t.terme.fr} ?`, `ما معنى ${t.terme.ar}؟`, `What does ${t.terme.en} mean?`));
  const h = findProvisions(q, locale)[0];
  if (h && h.score >= 2.4) out.push(L(`Que dit l'article ${h.x.num} ?`, `ماذا يقول الفصل ${h.x.num}؟`, `What does article ${h.x.num} say?`));
  out.push(L("Donne-moi un résumé du marché", "أعطني ملخصًا عن السوق", "Give me a summary of the market"), L("Quelle est la meilleure compagnie ?", "ما هي أفضل شركة؟", "Which company is the best?"), L("Quelles sont les dernières nouvelles ?", "ما هي آخر الأخبار؟", "What is the latest news?"));
  return [...new Set(out)].slice(0, 3);
}

/** « et la COMAR ? », « et en 2023 ? », « et la santé ? » : la suite de la question précédente. */
export function isFollow(text: string, kb: Kb, locale: SiteLocale): boolean {
  const m = /^(?:(?:et|and|what about|how about|و|وماذا عن|ماذا عن)\s+|و(?=\S{3}))(.+)$/.exec(plain(text));
  if (!m || m[1]!.split(" ").length > 5) return false;
  const p = parse(m[1]!, kb, new Date().getFullYear(), locale === "en");
  return (p.companies.length > 0 || p.years.length > 0 || !!p.branch || !!p.metric) && !p.free.length;
}

/** La question précédente, où la compagnie, l'année ou la branche nouvellement citée remplace l'ancienne. */
function carry(prevQ: string, text: string, kb: Kb, locale: SiteLocale): string {
  const y = new Date().getFullYear(), en = locale === "en";
  const p = parse(plain(text), kb, y, en);
  const kept = plain(prevQ).split(" ").filter((t) => {
    const one = parse(t, kb, y, en);
    return !(p.companies.length && one.companies.length) && !(p.years.length && one.years.length) && !(p.branch && one.branch);
  });
  return `${kept.join(" ")} ${plain(text).replace(/^(et|and|what about|how about|وماذا عن|ماذا عن|و)\s+/, "")}`;
}

/** Réponse complète : raisonnement, puis recherche de valeur, puis aveu avec des questions proches. */
export async function reply(text: string, o: BrainOptions): Promise<Thought> {
  const p0 = parse(plain(text), o.kb, new Date().getFullYear(), o.locale === "en");
  if (o.prev?.q && !p0.metric && isFollow(text, o.kb, o.locale)) {
    const full = carry(o.prev.q, text, o.kb, o.locale);
    const a = await solve(full, { ...o, prev: undefined });
    if (a.ok) return { ...a, ctx: a.ctx && { ...a.ctx, q: full } };
  }
  const a = await solve(text, o);
  // « non disponible » pour une compagnie : « et celui de STAR ? » reste la suite de cette question
  if (!a.ok && a.text && p0.metric && p0.companies.length) return { ...a, ctx: { companies: p0.companies.map((c) => c.id), metric: p0.metric.id, years: p0.years, q: plain(text) } };
  return a.ok && a.ctx ? { ...a, ctx: { ...a.ctx, q: plain(text) } } : a;
}

/** Mots qui n'ajoutent rien à la question : ils ne la rendent pas incomprise. */
const FILLER = new Set("comparer compare comparez comparaison comparatif comparison versus contre قارن مقارنه تامين plus moins grand grande grands grandes petit petite petites gros grosse premier premiere premiers premieres paye payes payer verse total totale global beaucoup bien tout toute toutes tous fait faire realise annee an dernierement largest biggest smallest total paid many most least اكبر اصغر اعلي اقل من كم اجمالي مجموع parle parler parlez dis donne donnez situation montre voir veux savoir connaitre explique classement tell show about give secteur marche marches ratio taux montant chiffre chiffres valeur niveau compagnie compagnies societe societes assureur assurance assurances tunisie tunisien tunisienne tunisiennes actuel actuelle actuellement aujourd hui maintenant copilote svp stp plait resume fiche infos information informations presente dernier derniere derniers dernieres recent merci bonjour salut market sector ratio rate level company companies insurer insurance tunisia tunisian please current currently today latest figure figures سوق السوق القطاع شركه الشركه تونس التونسي التونسيه التامين نسبه قيمه اليوم الان".split(" "));

async function solve(text: string, o: BrainOptions): Promise<Thought> {
  const now = o.now ?? new Date(), q = plain(text);
  const p = parse(q, o.kb, now.getFullYear(), o.locale === "en");
  p.free = p.free.filter((x) => !FILLER.has(x));
  const follow = !!o.prev && isFollow(text, o.kb, o.locale);
  // « elle est rentable ? » : la compagnie dont on parlait
  const pronoun = o.prev?.companies.length === 1 && !p.companies.length && (/\b(elle|sa|son|ses|cette compagnie|its|it|this company)\b|(هذه الشركه|عندها|لها)/.test(q)) ? o.kb.companies.find((c) => c.id === o.prev!.companies[0]) : undefined;
  const asked = pronoun ? `${q} ${norm(pronoun.nom)}` : text;
  if (!(follow && o.prev?.metric)) { const t = await think(pronoun ? asked : text, o); if (t) return t; }
  const a = answer(pronoun ? asked : q, o.kb, o.locale, o.prev, now.getFullYear());
  const known = p.companies.length * 2 + (p.metric ? 2 : 0) + (p.branch ? 1 : 0) + (p.gouv ? 2 : 0) + (follow ? 2 : 0) + (p.w.help || p.w.thanks || p.w.takaful || p.w.cotee ? 2 : 0) + ((p.w.rankHigh || p.w.rankLow) && p.w.company ? 2 : 0);
  // une compagnie et un mot inconnu (« combien d'employés à la STAR ») : la fiche générale serait une réponse à côté
  if (a.ok && p.companies.length && !p.metric && !p.branch && !p.gouv && p.free.length && !follow) return { ok: false, text: "", sources: [], page: a.page, search: p.free, suggestions: near(text, o) };
  if (a.ok && known > 0 && (known > 2 || p.companies.length || p.metric?.kind === "rate" || !p.free.length) && p.free.length * (p.metric?.kind === "rate" ? 1 : 2) <= known) return a;
  if (!a.ok && a.text) return { ...a, suggestions: a.suggestions ?? near(text, o) };       // « non disponible », avec la raison
  return { ok: false, text: "", sources: [], search: a.search ?? (p.free.length ? p.free : undefined), suggestions: near(text, o) };
}

/** À quel point une phrase entendue ressemble à une demande compréhensible (choix entre les propositions de la dictée). */
export function clarity(text: string, kb: Kb, locale: SiteLocale): number {
  const p = parse(plain(text), kb, new Date().getFullYear(), locale === "en");
  return p.companies.length * 3 + (p.metric ? 2 : 0) + (p.branch ? 1 : 0) + (p.gouv ? 1 : 0) + (p.years.length ? 1 : 0) - p.free.length;
}

/** Texte à dire : sigles et abréviations développés, premiers résultats d'une liste lus à la suite. */
export function spoken(a: { text: string; list?: string[]; say?: string[] }, locale: SiteLocale): string[] {
  const u = locale === "ar" ? "مليون دينار" : locale === "en" ? "million dinars" : "millions de dinars";
  const tidy = (s: string) => s.replace(/\b(MDT|m TND)\b|م\.د/g, u).replace(/https?:\/\/\S+/g, "").replace(/−\s?(?=\d)/g, locale === "ar" ? "ناقص " : locale === "en" ? "minus " : "moins ").replace(/\+(?=\d)/g, locale === "ar" ? "زائد " : "plus ").replace(/\s*:\s*$/, ".").replace(/^\d+\. /, "").replace(/ : /g, ", ");
  if (a.say) return a.say.map(tidy);
  const open = /:\s*$/.test(a.text.trim());                      // « Classement : » : sans la liste, la phrase ne dit rien
  return [...a.text.split("\n").map(tidy), ...(open ? (a.list ?? []).slice(0, 3).map((x) => `${tidy(x)}.`) : [])];
}
