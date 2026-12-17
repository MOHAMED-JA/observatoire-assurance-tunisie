// Espace pédagogique (N11) : glossaire FR/AR et exercices tirés des chiffres publiés.
// Les définitions sont du texte écrit pour le site ; les exemples et les exercices n'utilisent que des valeurs
// réelles (états financiers du CMF, rapports de la FTUSA), chacune avec son document source. Rien n'est inventé :
// un exemple dont la valeur manque n'est simplement pas affiché.
import type { Benchmark } from "./benchmark";
import type { NavKey } from "./nav";
import type { SectorShareYear } from "./types";

export type Text = { fr: string; ar: string };

export interface Terme {
  id: string;
  terme: Text;
  /** Sigle ou abréviation courante, utile à la recherche. */
  sigle?: string;
  def: Text;
  formule?: Text;
  /** Rubrique du site où le terme est utilisé. */
  voir?: NavKey;
  /** Termes liés (identifiants). */
  lies?: string[];
}

export const GLOSSAIRE: Terme[] = [
  {
    id: "prime-emise", terme: { fr: "Prime émise", ar: "الأقساط الصادرة" }, voir: "market", lies: ["prime-acquise", "part-marche"],
    def: { fr: "Somme facturée aux assurés pendant l'année pour les contrats souscrits ou renouvelés. C'est le « chiffre d'affaires » d'un assureur.",
      ar: "المبلغ المفوتر للمؤمَّن لهم خلال السنة مقابل العقود المبرمة أو المجددة. هو « رقم معاملات » شركة التأمين." },
  },
  {
    id: "prime-acquise", terme: { fr: "Prime acquise", ar: "الأقساط المكتسبة" }, voir: "analysis", lies: ["prime-emise", "sp"],
    def: { fr: "Part des primes qui couvre réellement l'exercice. Un contrat payé en octobre couvre en partie l'année suivante : cette part est mise de côté.",
      ar: "جزء الأقساط الذي يغطي فعلا السنة المالية. عقد يُدفع في أكتوبر يغطي جزئيا السنة الموالية: يُرصد هذا الجزء جانبا." },
    formule: { fr: "Primes émises − variation des primes non acquises", ar: "الأقساط الصادرة − تغيّر الأقساط غير المكتسبة" },
  },
  {
    id: "sinistre", terme: { fr: "Sinistre", ar: "الحادث" }, lies: ["sp", "provisions-techniques"],
    def: { fr: "Événement couvert par le contrat (accident, incendie, maladie…) qui oblige l'assureur à indemniser. La « charge des sinistres » regroupe les sommes payées et celles mises en réserve pour les dossiers en cours.",
      ar: "حدث يغطيه العقد (حادث، حريق، مرض…) يُلزم المؤمِّن بالتعويض. تجمع « كلفة الحوادث » المبالغ المدفوعة والمبالغ المرصودة للملفات الجارية." },
  },
  {
    id: "sp", terme: { fr: "Ratio sinistres à primes", ar: "نسبة الحوادث إلى الأقساط" }, sigle: "S/P", voir: "benchmark", lies: ["sinistre", "prime-acquise", "ratio-combine"],
    def: { fr: "Part des primes reversée aux assurés sous forme d'indemnisations. Plus il est bas, plus il reste de marge pour les frais et le bénéfice.",
      ar: "نسبة الأقساط التي تعود للمؤمَّن لهم في شكل تعويضات. كلما انخفضت بقي هامش أكبر للمصاريف والربح." },
    formule: { fr: "Charge des sinistres ÷ primes acquises", ar: "كلفة الحوادث ÷ الأقساط المكتسبة" },
  },
  {
    id: "ratio-combine", terme: { fr: "Ratio combiné", ar: "النسبة المجمعة" }, voir: "analysis", lies: ["sp", "frais-gestion"],
    def: { fr: "Sinistres et frais rapportés aux primes. Au-dessous de 100 %, assurer est rentable avant même les revenus des placements.",
      ar: "الحوادث والمصاريف منسوبة إلى الأقساط. تحت 100 % يكون التأمين مربحا حتى قبل عائدات التوظيفات." },
    formule: { fr: "(Sinistres + frais) ÷ primes acquises", ar: "(الحوادث + المصاريف) ÷ الأقساط المكتسبة" },
  },
  {
    id: "frais-gestion", terme: { fr: "Frais de gestion", ar: "مصاريف التصرف" }, lies: ["ratio-combine"],
    def: { fr: "Frais d'acquisition (commissions des intermédiaires, publicité) et d'administration (salaires, locaux, informatique).",
      ar: "مصاريف الاكتساب (عمولات الوسطاء، الإشهار) ومصاريف الإدارة (أجور، مقرات، إعلامية)." },
  },
  {
    id: "provisions-techniques", terme: { fr: "Provisions techniques", ar: "المدخرات الفنية" }, voir: "analysis", lies: ["sinistre", "provision-mathematique", "placements"],
    def: { fr: "Argent mis en réserve pour payer ce qui est dû aux assurés : sinistres pas encore réglés, primes couvrant l'année suivante, épargne des contrats vie. C'est la plus grosse dette d'un assureur.",
      ar: "أموال مرصودة لدفع ما هو مستحق للمؤمَّن لهم: حوادث لم تُسوَّ بعد، أقساط تغطي السنة الموالية، ادخار عقود الحياة. هي أكبر دين لدى شركة التأمين." },
  },
  {
    id: "provision-mathematique", terme: { fr: "Provision mathématique", ar: "المدخرات الحسابية" }, lies: ["assurance-vie", "provisions-techniques"],
    def: { fr: "En assurance vie, valeur de l'épargne et des engagements que l'assureur devra verser aux assurés ou à leurs bénéficiaires.",
      ar: "في التأمين على الحياة، قيمة الادخار والالتزامات التي سيدفعها المؤمِّن للمؤمَّن لهم أو للمستفيدين." },
  },
  {
    id: "placements", terme: { fr: "Placements", ar: "التوظيفات" }, voir: "analysis", lies: ["provisions-techniques", "rendement-placements"],
    def: { fr: "Obligations, actions, immobilier et dépôts dans lesquels l'assureur investit l'argent des provisions en attendant de payer les sinistres.",
      ar: "رقاع وأسهم وعقارات وودائع يستثمر فيها المؤمِّن أموال المدخرات في انتظار دفع الحوادث." },
  },
  {
    id: "rendement-placements", terme: { fr: "Rendement des placements", ar: "مردود التوظيفات" }, lies: ["placements"],
    def: { fr: "Revenus des placements rapportés à leur montant : ce que rapporte l'argent mis de côté.",
      ar: "عائدات التوظيفات منسوبة إلى قيمتها: ما تدره الأموال المرصودة." },
    formule: { fr: "Produits des placements ÷ placements", ar: "عائدات التوظيفات ÷ التوظيفات" },
  },
  {
    id: "resultat-technique", terme: { fr: "Résultat technique", ar: "النتيجة الفنية" }, voir: "benchmark", lies: ["ratio-combine", "reassurance"],
    def: { fr: "Bénéfice ou perte du métier d'assurer lui-même, branche par branche, après réassurance.",
      ar: "ربح أو خسارة نشاط التأمين نفسه، فرعا بفرع، بعد إعادة التأمين." },
  },
  {
    id: "fonds-propres", terme: { fr: "Fonds propres", ar: "الأموال الذاتية" }, lies: ["roe", "marge-solvabilite"],
    def: { fr: "Argent apporté par les actionnaires et bénéfices laissés dans la société. Il sert de coussin si les sinistres dépassent les prévisions.",
      ar: "أموال المساهمين والأرباح المتروكة في الشركة. تُستعمل كاحتياطي إذا تجاوزت الحوادث التوقعات." },
  },
  {
    id: "roe", terme: { fr: "Rentabilité des capitaux propres", ar: "مردودية الأموال الذاتية" }, sigle: "ROE", voir: "analysis", lies: ["fonds-propres"],
    def: { fr: "Bénéfice de l'année pour 100 dinars de fonds propres : ce que gagnent les actionnaires sur l'argent qu'ils ont laissé dans la société.",
      ar: "ربح السنة عن كل 100 دينار من الأموال الذاتية: ما يربحه المساهمون على الأموال التي تركوها في الشركة." },
    formule: { fr: "Résultat net ÷ fonds propres", ar: "النتيجة الصافية ÷ الأموال الذاتية" },
  },
  {
    id: "reassurance", terme: { fr: "Réassurance", ar: "إعادة التأمين" }, lies: ["taux-cession", "resultat-technique"],
    def: { fr: "Assurance des assureurs : une compagnie cède une partie de ses risques (et des primes correspondantes) à un réassureur, comme Tunis Re.",
      ar: "تأمين شركات التأمين: تُسند الشركة جزءا من أخطارها (والأقساط المقابلة) إلى معيد تأمين مثل التونسية لإعادة التأمين." },
  },
  {
    id: "taux-cession", terme: { fr: "Taux de cession", ar: "نسبة الإسناد" }, voir: "benchmark", lies: ["reassurance"],
    def: { fr: "Part des primes confiée aux réassureurs.", ar: "نسبة الأقساط المسندة إلى معيدي التأمين." },
    formule: { fr: "Primes cédées ÷ primes acquises", ar: "الأقساط المسندة ÷ الأقساط المكتسبة" },
  },
  {
    id: "marge-solvabilite", terme: { fr: "Marge de solvabilité", ar: "هامش الملاءة" }, voir: "benchmark", lies: ["fonds-propres"],
    def: { fr: "Fonds propres minimaux exigés par la réglementation selon le volume de primes et de sinistres. Le site en donne une estimation, formule affichée.",
      ar: "الحد الأدنى من الأموال الذاتية الذي تفرضه التراتيب حسب حجم الأقساط والحوادث. يقدّم الموقع تقديرا مع عرض الصيغة." },
  },
  {
    id: "assurance-vie", terme: { fr: "Assurance vie et capitalisation", ar: "التأمين على الحياة والرسملة" }, lies: ["provision-mathematique", "non-vie"],
    def: { fr: "Contrats d'épargne, de retraite ou de prévoyance liés à la durée de la vie humaine (décès, survie).",
      ar: "عقود ادخار أو تقاعد أو حيطة مرتبطة بمدة حياة الإنسان (وفاة، بقاء على قيد الحياة)." },
  },
  {
    id: "non-vie", terme: { fr: "Assurance non-vie", ar: "التأمين على غير الحياة" }, voir: "market", lies: ["assurance-vie"],
    def: { fr: "Toutes les autres branches : automobile, santé (groupe), incendie, transport, risques divers…",
      ar: "كل الفروع الأخرى: السيارات، الصحة (المجموعة)، الحريق، النقل، الأخطار المختلفة…" },
  },
  {
    id: "takaful", terme: { fr: "Assurance takaful", ar: "التأمين التكافلي" }, lies: ["non-vie", "assurance-vie"],
    def: { fr: "Assurance conforme à la finance islamique : les adhérents versent des contributions dans un fonds commun (général ou familial) géré par la compagnie, qui est rémunérée pour cette gestion.",
      ar: "تأمين مطابق للمالية الإسلامية: يدفع المشتركون مساهمات في صندوق مشترك (عام أو عائلي) تديره الشركة مقابل أجر." },
  },
  {
    id: "part-marche", terme: { fr: "Part de marché", ar: "حصة السوق" }, voir: "market", lies: ["prime-emise", "hhi"],
    def: { fr: "Primes d'une compagnie rapportées au total des primes du secteur.", ar: "أقساط شركة منسوبة إلى مجموع أقساط القطاع." },
    formule: { fr: "Primes de la compagnie ÷ primes du secteur", ar: "أقساط الشركة ÷ أقساط القطاع" },
  },
  {
    id: "hhi", terme: { fr: "Indice de Herfindahl-Hirschman", ar: "مؤشر هيرفندال-هيرشمان" }, sigle: "HHI", voir: "market", lies: ["part-marche"],
    def: { fr: "Mesure de la concentration du marché : somme des carrés des parts de marché (en %). Moins de 1 500 : marché peu concentré.",
      ar: "مقياس لتركّز السوق: مجموع مربعات حصص السوق (بالنسبة المائوية). أقل من 1500: سوق قليلة التركّز." },
    formule: { fr: "Σ (part de marché en %)²", ar: "Σ (حصة السوق بالنسبة المائوية)²" },
  },
  {
    id: "penetration", terme: { fr: "Taux de pénétration", ar: "نسبة النفاذ" }, voir: "market", lies: ["densite"],
    def: { fr: "Poids de l'assurance dans l'économie : primes du secteur rapportées au produit intérieur brut (PIB).",
      ar: "وزن التأمين في الاقتصاد: أقساط القطاع منسوبة إلى الناتج المحلي الإجمالي." },
    formule: { fr: "Primes ÷ PIB", ar: "الأقساط ÷ الناتج المحلي الإجمالي" },
  },
  {
    id: "densite", terme: { fr: "Densité d'assurance", ar: "الكثافة التأمينية" }, voir: "market", lies: ["penetration"],
    def: { fr: "Primes d'assurance par habitant, en dinars.", ar: "أقساط التأمين لكل ساكن، بالدينار." },
    formule: { fr: "Primes ÷ population", ar: "الأقساط ÷ عدد السكان" },
  },
  {
    id: "intermediaire", terme: { fr: "Intermédiaire d'assurance", ar: "وسيط التأمين" }, voir: "agents",
    def: { fr: "Agent général (représente une compagnie) ou courtier (représente le client et compare plusieurs compagnies). Leur rémunération est une commission.",
      ar: "وكيل عام (يمثل شركة) أو سمسار (يمثل الحريف ويقارن بين عدة شركات). أجرهم عمولة." },
  },
  {
    id: "etats-financiers", terme: { fr: "États financiers", ar: "القوائم المالية" }, voir: "news", lies: ["exercice"],
    def: { fr: "Bilan, état de résultat, comptes techniques et notes publiés chaque année ; ceux des sociétés faisant appel public à l'épargne sont publiés par le CMF.",
      ar: "الموازنة وقائمة النتائج والحسابات الفنية والإيضاحات المنشورة سنويا؛ تنشر هيئة السوق المالية قوائم الشركات التي تلجأ إلى المساهمة العامة." },
  },
  {
    id: "exercice", terme: { fr: "Exercice", ar: "السنة المالية" }, lies: ["etats-financiers"],
    def: { fr: "Période comptable d'un an, du 1er janvier au 31 décembre pour les assureurs tunisiens.",
      ar: "فترة محاسبية مدتها سنة، من غرة جانفي إلى 31 ديسمبر بالنسبة لشركات التأمين التونسية." },
  },
  {
    id: "cga", terme: { fr: "Comité général des assurances", ar: "الهيئة العامة للتأمين" }, sigle: "CGA", voir: "regulation",
    def: { fr: "Autorité de contrôle du secteur : agréments, contrôle de la solvabilité, rapport annuel sur le marché.",
      ar: "سلطة رقابة القطاع: المصادقات، مراقبة الملاءة، التقرير السنوي حول السوق." },
  },
  {
    id: "ftusa", terme: { fr: "Fédération tunisienne des sociétés d'assurances", ar: "الجامعة التونسية لشركات التأمين" }, sigle: "FTUSA", voir: "sources",
    def: { fr: "Association professionnelle des assureurs ; son rapport annuel donne les primes et les sinistres de chaque compagnie.",
      ar: "الهيكل المهني لشركات التأمين؛ يقدّم تقريرها السنوي أقساط وحوادث كل شركة." },
  },
  {
    id: "cmf", terme: { fr: "Conseil du marché financier", ar: "هيئة السوق المالية" }, sigle: "CMF", voir: "sources",
    def: { fr: "Autorité de la Bourse ; elle publie les états financiers et les indicateurs trimestriels des sociétés cotées ou faisant appel public à l'épargne.",
      ar: "سلطة البورصة؛ تنشر القوائم المالية والمؤشرات الثلاثية للشركات المدرجة أو التي تلجأ إلى المساهمة العامة." },
  },
];

/** Texte sans accents ni casse, sans signes diacritiques arabes : la recherche tolère « sinistre » ou « Sinistré ». */
export function plier(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f\u064b-\u0652]/g, "").toLowerCase();
}

/** Termes dont le nom, le sigle ou la définition (dans la langue de la page) contiennent tous les mots cherchés ;
 *  ceux dont le nom correspond passent d'abord. Le tri suit l'ordre alphabétique de la langue. */
export function chercher(termes: Terme[], q: string, locale: "fr" | "ar"): Terme[] {
  const mots = plier(q).split(/\s+/).filter(Boolean);
  const nom = (t: Terme) => plier(`${t.terme[locale]} ${t.sigle ?? ""}`);
  const trie = [...termes].sort((a, b) => a.terme[locale].localeCompare(b.terme[locale], locale));
  if (!mots.length) return trie;
  const ok = trie.filter((t) => mots.every((m) => `${nom(t)} ${plier(t.def[locale])}`.includes(m)));
  return ok.sort((a, b) => Number(!mots.every((m) => nom(a).includes(m))) - Number(!mots.every((m) => nom(b).includes(m))));
}

// ---------------------------------------------------------------------------------------------- exercices

export interface Source { url: string; page: number | null }

/** Données réelles d'un exercice, préparées au moment de la construction du site. */
export type Donnee =
  | { kind: "sp"; nom: string; annee: number; pa: number; cs: number; src: Source[] }
  | { kind: "roe"; nom: string; annee: number; rn: number; cp: number; src: Source[] }
  | { kind: "croissance"; nom: string; annee: number; ca: number; ca1: number; src: Source[] }
  | { kind: "part"; nom: string; annee: number; primes: number; total: number; src: Source[] }
  | { kind: "leader"; annee: number; noms: string[]; src: Source[] };

export interface Question {
  donnee: Donnee;
  /** Réponse attendue : un pourcentage (calcul) ou l'indice du bon choix. */
  reponse: number;
  choix?: string[];
}

/** Générateur pseudo-aléatoire reproductible : la même série revient avec la même graine. */
export function graine(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bonne réponse d'un calcul, en pourcentage. */
export function solution(d: Donnee): number {
  switch (d.kind) {
    case "sp": return (d.cs / d.pa) * 100;
    case "roe": return (d.rn / d.cp) * 100;
    case "croissance": return (d.ca / d.ca1 - 1) * 100;
    case "part": return (d.primes / d.total) * 100;
    case "leader": return 0;
  }
}

/** Une réponse est juste à 0,5 point près (les élèves arrondissent). */
export function juste(q: Question, saisie: number): boolean {
  return q.choix ? saisie === q.reponse : Math.abs(saisie - q.reponse) <= 0.5;
}

/** Lecture d'un nombre tapé à la française ou à l'anglaise (« 77,3 », « 77.3 », « 77,3 % »). */
export function lireNombre(s: string): number | null {
  const t = s.replace(/[\s%\u00a0\u202f]/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

/** Série de `n` questions : un type de calcul différent à chaque fois tant que possible, sans répéter une donnée.
 *  Pour « qui est le premier », les choix sont mélangés et la bonne réponse est retrouvée après mélange. */
export function serie(pool: Donnee[], seed: number, n = 5): Question[] {
  const rnd = graine(seed);
  const parType = new Map<Donnee["kind"], Donnee[]>();
  for (const d of pool) parType.set(d.kind, [...(parType.get(d.kind) ?? []), d]);
  // Types mélangés une fois, puis pris à tour de rôle : cinq questions = cinq calculs différents quand c'est possible.
  const types = [...parType.keys()];
  for (let k = types.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [types[k], types[j]] = [types[j]!, types[k]!]; }
  const out: Question[] = [];
  const pris = new Set<Donnee>();
  for (let i = 0; out.length < n && i < n * types.length; i++) {
    const liste = parType.get(types[i % types.length]!)!.filter((d) => !pris.has(d));
    if (!liste.length) continue;
    const d = liste[Math.floor(rnd() * liste.length)]!;
    pris.add(d);
    if (d.kind === "leader") {
      const choix = [...d.noms];
      for (let k = choix.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [choix[k], choix[j]] = [choix[j]!, choix[k]!]; }
      out.push({ donnee: d, choix, reponse: choix.indexOf(d.noms[0]!) });
    } else {
      out.push({ donnee: d, reponse: solution(d) });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------------------------- données des exercices


/** Documents (et pages) d'où viennent des postes d'une entité pour un exercice. */
function sourcesPostes(b: Benchmark, src: Record<string, [number, number | null][]>, cles: string[]): Source[] {
  const vus = new Map<string, Source>();
  for (const k of cles) for (const [d, p] of src[k] ?? []) {
    const url = b.documents[d];
    if (url) vus.set(`${d}:${p}`, { url, page: p });
  }
  return [...vus.values()];
}

/** Toutes les données réelles utilisables en exercice : les deux derniers exercices du benchmark (sociétés seules,
 *  postes lus dans leurs états financiers) et le dernier classement des primes de la FTUSA. Une donnée n'entre que
 *  si tous ses postes et leur source sont présents. */
export function poolExercices(b: Benchmark, parts: SectorShareYear[], nom: (id: number | null, libelle: string) => string): Donnee[] {
  const out: Donnee[] = [];
  const annees = [...b.annees].sort((x, y) => y - x).slice(0, 2);
  for (const e of b.entites) {
    if (e.type !== "societe") continue;
    for (const annee of annees) {
      const a = e.annees[String(annee)];
      if (!a) continue;
      const v = a.v, src = a.src as Record<string, [number, number | null][]>;
      const s = (cles: string[]) => sourcesPostes(b, src, cles);
      // Chaque poste doit avoir sa valeur et au moins un document source.
      const ok = (cles: string[]) => cles.every((k) => Number.isFinite(v[k]) && s([k]).length > 0);
      if (ok(["PA", "CS"]) && v.PA! > 0) out.push({ kind: "sp", nom: e.nom, annee, pa: v.PA!, cs: v.CS!, src: s(["PA", "CS"]) });
      if (ok(["RN", "CP"]) && v.CP! > 0) out.push({ kind: "roe", nom: e.nom, annee, rn: v.RN!, cp: v.CP!, src: s(["RN", "CP"]) });
      // CA_1 (exercice précédent) est lu dans les mêmes états que CA : sa source est celle de CA.
      if (ok(["CA"]) && Number.isFinite(v.CA_1) && v.CA_1! > 0) out.push({ kind: "croissance", nom: e.nom, annee, ca: v.CA!, ca1: v.CA_1!, src: s(["CA"]) });
    }
  }
  const der = [...parts].sort((x, y) => y.annee - x.annee)[0];
  const total = Number(der?.total_dt);
  if (der && total > 0) {
    const src: Source[] = [{ url: der.url, page: der.page }];
    const soc = [...der.societes].filter((x) => Number(x.primes_dt) > 0).sort((x, y) => x.rang - y.rang);
    for (const x of soc) out.push({ kind: "part", nom: nom(x.company_id, x.libelle), annee: der.annee, primes: Number(x.primes_dt), total, src });
    if (soc.length >= 4) out.push({ kind: "leader", annee: der.annee, noms: soc.slice(0, 4).map((x) => nom(x.company_id, x.libelle)), src });
  }
  return out;
}
