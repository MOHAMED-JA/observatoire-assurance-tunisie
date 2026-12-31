import type { SiteLocale } from "./format";
import type { NAV, SpaceId } from "./nav";

type Key = (typeof NAV)[number];
export interface SpacesDict {
  names: Record<SpaceId, string>;
  /** ce que contient l'espace, en quelques mots */
  desc: Record<SpaceId, string>;
  /** libellés courts des onglets ; à défaut, le nom de la rubrique */
  short: Partial<Record<Key, string>>;
  reg: Record<"list" | "code-essentiel/" | "lois-de-finances/" | "comparer/" | "search", string>;
  regDesc: Record<"code-essentiel/" | "lois-de-finances/" | "comparer/", string>;
  /** titres des pages qui réunissent deux anciennes rubriques */
  pages: Record<"duel" | "fan", string>;
  tools: string; tabsLabel: string; menu: string;
  pager: { prev: string; next: string; page: string };
  moved: { title: string; text: string; go: string };
  tabs: Record<string, string>;
}

const fr: SpacesDict = {
  names: { home: "Accueil", market: "Marché", companies: "Compagnies", compare: "Comparer", branches: "Branches", analysis: "Analyse", forecast: "Prévoir",
    stock: "Bourse et taux", agents: "Agents", regulation: "Réglementation", news: "Actualités", assistant: "Assistant", learn: "Apprendre" },
  desc: { home: "Le secteur en un coup d'œil", market: "Vue d'ensemble, évolution, trois pays, ville 3D", companies: "Fiches, liens entre compagnies",
    compare: "Duel, benchmark, fusion, vos chiffres", branches: "Automobile, vie, santé", analysis: "Ratios, tableaux de bord, variations, enquêtes",
    forecast: "Projections, scénarios, chocs, objectifs", stock: "Sociétés cotées, taux, change, inflation", agents: "Carte, courtiers, experts",
    regulation: "Codes, lois de finances, circulaires", news: "FTUSA et CGA, publications, calendrier, vidéo", assistant: "Écrire, parler, vérifier un texte",
    learn: "Cours, glossaire, exercices, récit, jeu" },
  short: { market: "Vue d'ensemble", time: "Évolution dans le temps", morocco: "Tunisie, Maroc, Algérie", companies: "Fiches des compagnies", graph: "Liens entre compagnies",
    duel: "Comparer", merger: "Fusion", myfigures: "Mes chiffres", motor: "Automobile", life: "Vie", health: "Santé", analysis: "États financiers", why: "Pourquoi ce changement ?",
    detective: "Détective", fan: "Projections et scénarios", stock: "Sociétés cotées", news: "Publications", calendar: "Calendrier", learn: "Cours, glossaire, exercices",
    assistant: "Poser une question", factcheck: "Vérifier un texte" },
  reg: { list: "Textes et codes", "code-essentiel/": "L'essentiel du code", "lois-de-finances/": "Lois de finances", "comparer/": "Comparer deux versions", search: "Recherche par le sens" },
  regDesc: { "code-essentiel/": "Les dispositions à retenir", "lois-de-finances/": "Les articles qui touchent l'assurance", "comparer/": "Ce qui a changé dans un texte" },
  pages: { duel: "Comparer les compagnies", fan: "Projections et scénarios" },
  tools: "Outils avancés", tabsLabel: "Pages de l'espace {s}", menu: "Menu",
  pager: { prev: "Page précédente", next: "Page suivante", page: "Page {p} sur {n}" },
  moved: { title: "Cette page a changé d'adresse", text: "Son contenu se trouve maintenant ici :", go: "Ouvrir la page" },
  tabs: { label: "Parties de la page", all: "Tout voir", allAria: "Tout voir : {n} parties", less: "Réduire", essentiel: "L'essentiel", detail: "Tableau et méthode", methode: "Méthode", compagnies: "Par compagnie", resultats: "Résultats", parc: "Parc et accidents",
    epargne: "Épargne et résultats", primes: "Primes et sinistres", parts: "Parts de marché", records: "Records", long: "Depuis {y}", branches: "Par branche", profils: "Profils", textes: "Textes de loi",
    codes: "Codes", structure: "Structure", finances: "Finances", algerie: "Algérie", algbr: "Algérie : branches", algtab: "Algérie : chiffres par année", sinistres: "Sinistres", algsoc: "Compagnies algériennes", duel: "Duel de deux compagnies", evolution: "Évolution de plusieurs compagnies",
    projections: "Évolution probable", hypotheses: "Vos hypothèses", epingles: "Mes épingles", apercu: "Vue d'ensemble", agents: "Agents", intermediaires: "Courtiers et autres", societe: "Une compagnie", marche: "Tout le marché",
    test: "Le test", rupture: "Point de rupture", echeances: "Échéances", trimestre: "Trimestres", semestre: "Semestres", annuel: "Comptes annuels", tendance: "Tendance", cours: "Cours", glossaire: "Glossaire", exercices: "Exercices",
    maroc: "Maroc en détail", cartes: "Les compagnies", tableau: "Tableau", fichiers: "Fichiers du site", documents: "Documents sources", definitions: "Définitions", ratios: "Ratios", postes: "Postes comptables", evol: "Primes et densité", reseau: "Réseau",
    activite: "Activité", rapports: "Rapports", exemplesVoix: "Ce que vous pouvez dire au copilote vocal" },
};

const ar: SpacesDict = {
  names: { home: "الرئيسية", market: "السوق", companies: "الشركات", compare: "المقارنة", branches: "الفروع", analysis: "التحليل", forecast: "التوقّع",
    stock: "البورصة والنسب", agents: "الوكلاء", regulation: "التشريع", news: "الأخبار", assistant: "المساعد", learn: "التعلّم" },
  desc: { home: "القطاع في لمحة", market: "نظرة عامة، التطور، ثلاث دول، مدينة ثلاثية الأبعاد", companies: "بطاقات الشركات والروابط بينها",
    compare: "مواجهة، مقارنة مرجعية، اندماج، أرقامك", branches: "السيارات، الحياة، الصحة", analysis: "نسب، لوحات قيادة، تغيّرات، تحقيقات",
    forecast: "إسقاطات، سيناريوهات، صدمات، أهداف", stock: "الشركات المدرجة، النسب، الصرف، التضخم", agents: "الخريطة، الوسطاء، الخبراء",
    regulation: "المجلات، قوانين المالية، المناشير", news: "أخبار القطاع، المنشورات، الرزنامة، الفيديو", assistant: "اكتب، تحدّث، تحقّق من نص",
    learn: "دروس، معجم، تمارين، حكاية، لعبة" },
  short: { market: "نظرة عامة", time: "التطور عبر الزمن", companies: "بطاقات الشركات", graph: "الروابط بين الشركات",
    duel: "المقارنة", merger: "الاندماج", myfigures: "أرقامي", motor: "السيارات", life: "الحياة", health: "الصحة", analysis: "القوائم المالية", why: "لماذا هذا التغيّر؟",
    fan: "إسقاطات وسيناريوهات", stock: "الشركات المدرجة", news: "المنشورات", calendar: "الرزنامة", learn: "دروس ومعجم وتمارين",
    assistant: "اطرح سؤالًا", factcheck: "تحقّق من نص" },
  reg: { list: "النصوص والمجلات", "code-essentiel/": "أهم ما في المجلة", "lois-de-finances/": "قوانين المالية", "comparer/": "مقارنة صيغتين", search: "البحث حسب المعنى" },
  regDesc: { "code-essentiel/": "الأحكام التي يجب معرفتها", "lois-de-finances/": "الفصول التي تهمّ التأمين", "comparer/": "ما الذي تغيّر في النص" },
  pages: { duel: "مقارنة الشركات", fan: "إسقاطات وسيناريوهات" },
  tools: "أدوات متقدمة", tabsLabel: "صفحات قسم {s}", menu: "القائمة",
  pager: { prev: "الصفحة السابقة", next: "الصفحة التالية", page: "الصفحة {p} من {n}" },
  moved: { title: "تغيّر عنوان هذه الصفحة", text: "أصبح محتواها هنا:", go: "فتح الصفحة" },
  tabs: { label: "أجزاء الصفحة", all: "عرض الكل", allAria: "عرض الكل: {n} أجزاء", less: "طيّ", essentiel: "الأهم", detail: "الجدول والمنهجية", methode: "المنهجية", compagnies: "حسب الشركة", resultats: "النتائج", parc: "الأسطول والحوادث",
    epargne: "الادخار والنتائج", primes: "الأقساط والتعويضات", parts: "حصص السوق", records: "أرقام قياسية", long: "منذ {y}", branches: "حسب الفرع", profils: "الأصناف", textes: "النصوص القانونية",
    codes: "المجلات", structure: "الهيكلة", finances: "المالية", algerie: "الجزائر", algbr: "الجزائر: الفروع", algtab: "الجزائر: الأرقام حسب السنة", sinistres: "التعويضات", algsoc: "الشركات الجزائرية", duel: "مواجهة بين شركتين", evolution: "تطور عدة شركات",
    projections: "التطور المحتمل", hypotheses: "فرضياتك", epingles: "مثبّتاتي", apercu: "نظرة عامة", agents: "الوكلاء", intermediaires: "الوسطاء وغيرهم", societe: "شركة واحدة", marche: "كامل السوق",
    test: "الاختبار", rupture: "نقطة الانهيار", echeances: "المواعيد", trimestre: "الثلاثيات", semestre: "السداسيات", annuel: "الحسابات السنوية", tendance: "الاتجاه", cours: "الدروس", glossaire: "المعجم", exercices: "التمارين",
    maroc: "المغرب بالتفصيل", cartes: "الشركات", tableau: "الجدول", fichiers: "ملفات الموقع", documents: "الوثائق المصدرية", definitions: "التعريفات", ratios: "النسب", postes: "البنود المحاسبية", evol: "الأقساط والكثافة", reseau: "الشبكة",
    activite: "النشاط", rapports: "التقارير", exemplesVoix: "ما يمكنك قوله للمساعد الصوتي" },
};

const en: SpacesDict = {
  names: { home: "Home", market: "Market", companies: "Companies", compare: "Compare", branches: "Lines", analysis: "Analysis", forecast: "Forecast",
    stock: "Stocks and rates", agents: "Agents", regulation: "Regulation", news: "News", assistant: "Assistant", learn: "Learn" },
  desc: { home: "The sector at a glance", market: "Overview, trends, three countries, 3D city", companies: "Company pages and links between them",
    compare: "Duel, benchmark, merger, your figures", branches: "Motor, life, health", analysis: "Ratios, dashboards, changes, investigations",
    forecast: "Projections, scenarios, shocks, targets", stock: "Listed companies, rates, currencies, inflation", agents: "Map, brokers, experts",
    regulation: "Codes, finance acts, circulars", news: "FTUSA and CGA, publications, calendar, video", assistant: "Type, talk, check a text",
    learn: "Course, glossary, exercises, story, game" },
  short: { market: "Overview", time: "Change over time", companies: "Company pages", graph: "Links between companies",
    duel: "Compare", merger: "Merger", myfigures: "My figures", motor: "Motor", life: "Life", health: "Health", analysis: "Financial statements", why: "Why the change?",
    detective: "Detective", fan: "Projections and scenarios", stock: "Listed companies", news: "Publications", calendar: "Calendar", learn: "Course, glossary, exercises",
    assistant: "Ask a question", factcheck: "Check a text" },
  reg: { list: "Texts and codes", "code-essentiel/": "Code essentials", "lois-de-finances/": "Finance acts", "comparer/": "Compare two versions", search: "Search by meaning" },
  regDesc: { "code-essentiel/": "The provisions to remember", "lois-de-finances/": "The articles that affect insurance", "comparer/": "What changed in a text" },
  pages: { duel: "Compare companies", fan: "Projections and scenarios" },
  tools: "Advanced tools", tabsLabel: "Pages in {s}", menu: "Menu",
  pager: { prev: "Previous page", next: "Next page", page: "Page {p} of {n}" },
  moved: { title: "This page has moved", text: "Its content is now here:", go: "Open the page" },
  tabs: { label: "Parts of the page", all: "Show all", allAria: "Show all: {n} parts", less: "Collapse", essentiel: "Key points", detail: "Table and method", methode: "Method", compagnies: "By company", resultats: "Results", parc: "Fleet and accidents",
    epargne: "Savings and results", primes: "Premiums and claims", parts: "Market shares", records: "Records", long: "Since {y}", branches: "By line", profils: "Profiles", textes: "Legal texts",
    codes: "Codes", structure: "Structure", finances: "Finances", algerie: "Algeria", algbr: "Algeria: classes", algtab: "Algeria: figures by year", sinistres: "Claims", algsoc: "Algerian companies", duel: "Two-company duel", evolution: "Several companies over time",
    projections: "Likely path", hypotheses: "Your assumptions", epingles: "My pins", apercu: "Overview", agents: "Agents", intermediaires: "Brokers and others", societe: "One company", marche: "Whole market",
    test: "The test", rupture: "Breaking point", echeances: "Deadlines", trimestre: "Quarters", semestre: "Half-years", annuel: "Annual accounts", tendance: "Trend", cours: "Course", glossaire: "Glossary", exercices: "Exercises",
    maroc: "Morocco in detail", cartes: "The companies", tableau: "Table", fichiers: "Site files", documents: "Source documents", definitions: "Definitions", ratios: "Ratios", postes: "Accounting items", evol: "Premiums and density", reseau: "Network",
    activite: "Activity", rapports: "Reports", exemplesVoix: "What you can say to the voice copilot" },
};

export const getSpacesDict = (locale: SiteLocale): SpacesDict => ({ fr, ar, en })[locale];
