// Lexique de l'assistant : synonymes français, arabes et en « franco-arabe » de chaque notion.
// Les expressions sont comparées après normalisation (sans accents, alef et ta marbouta unifiés) et avec une
// tolérance aux fautes de frappe : on n'écrit ici que la forme correcte.

export type MetricKind = "ef" | "ratio" | "cmf" | "market" | "share" | "hhi" | "agents" | "rate" | "bourse" | "count" | "list" | "info";

export interface MetricDef { id: string; kind: MetricKind; key: string; phrases: string[] }

export const METRICS: MetricDef[] = [
  // postes des états financiers (CMF)
  { id: "ef:CA", kind: "ef", key: "CA", phrases: ["primes emises", "primes", "prime", "chiffre d affaires", "cotisations", "production", "encaissements", "primes encaissees", "volume d affaires", "activite", "الاقساط", "الاقساط الصادره", "اقساط", "رقم المعاملات", "رقم معاملات", "الانتاج", "انتاج"] },
  { id: "ef:RN", kind: "ef", key: "RN", phrases: ["resultat net", "resultat", "benefice", "benefices", "profit", "profits", "gain", "gains", "perte", "pertes", "rn", "net", "a gagne", "gagne", "النتيجه الصافيه", "النتيجه", "الربح", "الارباح", "ربح", "ارباح", "الخساره", "خساره", "صافي الربح"] },
  { id: "ef:RT", kind: "ef", key: "RT", phrases: ["resultat technique", "rt", "solde technique", "النتيجه الفنيه"] },
  { id: "ef:CP", kind: "ef", key: "CP", phrases: ["capitaux propres", "fonds propres", "situation nette", "الاموال الذاتيه", "اموال ذاتيه", "راس المال"] },
  { id: "ef:TA", kind: "ef", key: "TA", phrases: ["total bilan", "total du bilan", "total actif", "total de l actif", "bilan", "actifs", "actif", "taille", "مجموع الموازنه", "الموازنه", "مجموع الاصول", "الاصول"] },
  { id: "ef:PLAC", kind: "ef", key: "PLAC", phrases: ["placements", "investissements", "portefeuille", "التوظيفات", "الاستثمارات"] },
  { id: "ef:PT", kind: "ef", key: "PT", phrases: ["provisions techniques", "provisions", "reserves techniques", "engagements techniques", "المدخرات الفنيه", "المخصصات الفنيه", "المدخرات"] },
  { id: "ef:PA", kind: "ef", key: "PA", phrases: ["primes acquises", "الاقساط المكتسبه"] },
  { id: "ef:CS", kind: "ef", key: "CS", phrases: ["charge de sinistres", "charges de sinistres", "cout des sinistres", "sinistres", "sinistre", "claims", "عبء الحوادث", "اعباء الحوادث", "الحوادث", "التعويضات"] },
  { id: "ef:FG", kind: "ef", key: "FG", phrases: ["frais de gestion", "frais generaux", "charges de gestion", "frais", "مصاريف التصرف", "المصاريف"] },
  { id: "ef:RPLAC", kind: "ef", key: "RPLAC", phrases: ["resultat financier", "resultat des placements", "produits financiers", "produits des placements", "solde financier", "revenus financiers", "النتيجه الماليه", "مداخيل التوظيفات", "المداخيل الماليه"] },
  { id: "ef:TREV", kind: "ef", key: "TREV", phrases: ["total des revenus", "revenus", "المداخيل", "مجموع المداخيل"] },
  // ratios d'analyse financière (calculés par l'observatoire)
  { id: "r:roe", kind: "ratio", key: "roe", phrases: ["roe", "rentabilite des capitaux propres", "rentabilite des fonds propres", "rentabilite financiere", "rendement des fonds propres", "rentabilite", "rentable", "rentables", "مردوديه الاموال الذاتيه", "المردوديه", "مردوديه"] },
  { id: "r:roa", kind: "ratio", key: "roa", phrases: ["roa", "rentabilite des actifs", "rentabilite economique", "مردوديه الاصول"] },
  { id: "r:sp", kind: "ratio", key: "sp", phrases: ["sinistralite", "s p", "sinistres a primes", "sinistres sur primes", "loss ratio", "taux de sinistralite", "نسبه الحوادث", "نسبه التعويضات", "نسبه الخسائر"] },
  { id: "r:frais", kind: "ratio", key: "frais", phrases: ["taux de frais", "ratio de frais", "expense ratio", "نسبه المصاريف"] },
  { id: "r:combine", kind: "ratio", key: "combine", phrases: ["ratio combine", "combined ratio", "combine", "النسبه المجمعه", "المجمعه"] },
  { id: "r:tms", kind: "ratio", key: "tms", phrases: ["marge de solvabilite", "taux de marge de solvabilite", "solvabilite", "solvable", "solide", "solidite", "solvency", "الملاءه", "هامش الملاءه", "الملاءه الماليه"] },
  { id: "r:couverture", kind: "ratio", key: "couverture", phrases: ["taux de couverture", "couverture des provisions", "couverture", "تغطيه المدخرات", "التغطيه"] },
  { id: "r:croissance", kind: "ratio", key: "croissance", phrases: ["taux de croissance", "croissance des primes", "croissance", "progression des primes", "نسبه النمو", "النمو", "نمو"] },
  { id: "r:marge", kind: "ratio", key: "marge", phrases: ["marge de profit", "marge nette", "marge", "rentabilite commerciale", "هامش الربح", "الهامش"] },
  { id: "r:taux_profit", kind: "ratio", key: "taux_profit", phrases: ["taux de profit"] },
  { id: "r:trt", kind: "ratio", key: "trt", phrases: ["taux de resultat technique", "marge technique"] },
  { id: "r:rendement_plac", kind: "ratio", key: "rendement_plac", phrases: ["rendement des placements", "rentabilite des placements", "rendement financier", "عائد التوظيفات"] },
  { id: "r:levier_fin", kind: "ratio", key: "levier_fin", phrases: ["levier financier", "levier"] },
  { id: "r:levier_plac", kind: "ratio", key: "levier_plac", phrases: ["levier des placements", "placements sur primes"] },
  { id: "r:rotation_cp", kind: "ratio", key: "rotation_cp", phrases: ["rotation des capitaux propres"] },
  { id: "r:productivite", kind: "ratio", key: "productivite", phrases: ["productivite des actifs", "productivite"] },
  { id: "r:trp", kind: "ratio", key: "trp", phrases: ["taux de resultat des placements"] },
  { id: "r:trnt", kind: "ratio", key: "trnt", phrases: ["taux de resultat non technique", "resultat non technique"] },
  { id: "r:taux_marge", kind: "ratio", key: "taux_marge", phrases: ["solde de souscription", "marge d assurance", "marge de souscription"] },
  { id: "r:taux_primes", kind: "ratio", key: "taux_primes", phrases: ["taux de primes"] },
  { id: "r:pt_primes", kind: "ratio", key: "pt_primes", phrases: ["provisions sur primes", "provisions techniques sur primes"] },
  { id: "r:liquidite", kind: "ratio", key: "liquidite", phrases: ["liquidite", "liquidite immediate", "ratio de liquidite", "tresorerie", "السيوله"] },
  { id: "r:part_disp", kind: "ratio", key: "part_disp", phrases: ["part des disponibilites", "disponibilites", "avoirs en banque", "السيوله المتاحه"] },
  { id: "r:pt_cp", kind: "ratio", key: "pt_cp", phrases: ["risque de provisionnement", "provisions sur capitaux propres"] },
  // indicateurs trimestriels (CMF) propres
  { id: "cmf:primes_cedees", kind: "cmf", key: "primes_cedees", phrases: ["primes cedees", "cessions", "reassurance cedee", "cede", "cedees", "الاقساط المسنده", "الاسناد"] },
  { id: "cmf:sinistres_regles", kind: "cmf", key: "sinistres_regles", phrases: ["sinistres regles", "sinistres payes", "indemnites versees", "remboursements", "reglements", "الحوادث المسدده", "التعويضات المدفوعه"] },
  { id: "cmf:commissions", kind: "cmf", key: "commissions", phrases: ["commissions", "commission", "العمولات"] },
  { id: "cmf:nb_sinistres_declares", kind: "cmf", key: "nb_sinistres_declares", phrases: ["nombre de sinistres", "sinistres declares", "accidents declares", "nombre d accidents", "عدد الحوادث"] },
  // marché (CGA)
  { id: "m:indemnisations", kind: "market", key: "indemnisations_marche", phrases: ["indemnisations", "indemnites", "indemnisation", "التعويضات"] },
  { id: "m:charges_techniques", kind: "market", key: "charges_techniques_marche", phrases: ["charges techniques", "الاعباء الفنيه"] },
  // parts de marché, concentration
  { id: "share", kind: "share", key: "share", phrases: ["part de marche", "parts de marche", "pdm", "part du marche", "position", "positionnement", "rang", "leader", "domine", "dominant", "premier assureur", "plus grand assureur", "حصه", "حصه في السوق", "حصص السوق", "الحصه", "الصداره", "اكبر شركه"] },
  { id: "hhi", kind: "hhi", key: "hhi", phrases: ["concentration", "hhi", "herfindahl", "concurrence", "concurrentiel", "تركيز", "المنافسه"] },
  // agents généraux (CGA)
  { id: "agents", kind: "agents", key: "agents", phrases: ["agents", "agent", "agents generaux", "agences", "agence", "intermediaires", "reseau", "points de vente", "وكيل", "وكلاء", "الوكلاء", "وكالات", "الوكالات", "وكاله"] },
  // taux et macroéconomie (BCT, INS)
  { id: "rate:TAUX_DIRECTEUR", kind: "rate", key: "TAUX_DIRECTEUR", phrases: ["taux directeur", "taux de la bct", "taux d interet", "taux de base", "politique monetaire", "نسبه الفائده المديريه", "الفائده المديريه", "المديريه", "نسبه الفائده"] },
  { id: "rate:TMM", kind: "rate", key: "TMM", phrases: ["tmm", "taux moyen du marche monetaire", "taux moyen mensuel", "marche monetaire", "السوق النقديه"] },
  { id: "rate:TM_JOUR", kind: "rate", key: "TM_JOUR", phrases: ["taux au jour le jour", "taux du jour", "taux jour"] },
  { id: "rate:IPC_GLISSEMENT", kind: "rate", key: "IPC_GLISSEMENT", phrases: ["inflation", "ipc", "hausse des prix", "indice des prix", "التضخم", "الاسعار", "غلاء"] },
  { id: "rate:FX_EUR", kind: "rate", key: "FX_EUR", phrases: ["euro", "eur", "اليورو", "الاورو", "الأورو"] },
  { id: "rate:FX_USD", kind: "rate", key: "FX_USD", phrases: ["dollar", "usd", "الدولار"] },
  // Bourse de Tunis
  { id: "b:per", kind: "bourse", key: "per", phrases: ["per", "price earning", "multiple des benefices", "مكرر الارباح"] },
  { id: "b:bpa", kind: "bourse", key: "bpa", phrases: ["bpa", "benefice par action", "eps", "ربح السهم"] },
  { id: "b:dividende_action", kind: "bourse", key: "dividende_action", phrases: ["dividende", "dividendes", "dividende par action", "الارباح الموزعه", "ربح موزع"] },
  { id: "b:rendement_dividende", kind: "bourse", key: "rendement_dividende", phrases: ["rendement du dividende", "dividend yield", "yield", "عائد الربح الموزع"] },
  { id: "b:pbr", kind: "bourse", key: "pbr", phrases: ["pbr", "price to book", "valeur comptable"] },
  { id: "b:isin", kind: "bourse", key: "isin", phrases: ["isin", "code isin", "mnemonique", "ticker", "code bourse", "action", "actions", "cotation", "bourse", "البورصه", "السهم", "اسهم"] },
  // sociétés
  { id: "count", kind: "count", key: "count", phrases: ["combien de societes", "nombre de societes", "combien de compagnies", "nombre de compagnies", "combien d assureurs", "nombre d assureurs", "combien de societes d assurance", "عدد الشركات", "كم شركه", "كم عدد الشركات", "عدد شركات التامين"] },
  { id: "list", kind: "list", key: "list", phrases: ["liste des societes", "liste des compagnies", "quelles sont les societes", "quelles sont les compagnies", "les societes", "les compagnies", "les assureurs", "liste", "قائمه الشركات", "ما هي الشركات", "الشركات"] },
  { id: "info:site", kind: "info", key: "site", phrases: ["site web", "site internet", "site", "internet", "contact", "الموقع", "موقع"] },
  { id: "info:cotee", kind: "info", key: "cotee", phrases: ["cotee", "cotees", "est elle cotee", "en bourse", "introduite en bourse", "مدرجه", "المدرجه"] },
];

/** Branches d'assurance : codes du marché (CGA) et des indicateurs trimestriels (CMF). */
export const BRANCHES: { id: string; market: string; cmf: string | null; phrases: string[] }[] = [
  { id: "auto", market: "auto", cmf: "auto", phrases: ["automobile", "auto", "voiture", "voitures", "vehicule", "vehicules", "السيارات", "سيارات"] },
  { id: "vie", market: "vie", cmf: "vie", phrases: ["assurance vie", "vie", "epargne", "retraite", "الحياه", "التامين على الحياه"] },
  { id: "non_vie", market: "non_vie", cmf: "non_vie", phrases: ["non vie", "dommages", "iard", "غير الحياه"] },
  { id: "sante", market: "sante", cmf: "sante", phrases: ["sante", "maladie", "assurance groupe", "groupe maladie", "الصحه", "المرض"] },
  { id: "incendie", market: "incendie", cmf: "incendie_rd", phrases: ["incendie", "habitation", "multirisque", "الحريق"] },
  { id: "transport", market: "transport", cmf: "transport", phrases: ["transport", "maritime", "marchandises", "النقل", "البحري"] },
  { id: "agricole", market: "agricole", cmf: null, phrases: ["agricole", "agriculture", "grele", "betail", "الفلاحي", "الفلاحه"] },
  { id: "accidents_travail", market: "accidents_travail", cmf: null, phrases: ["accidents du travail", "accident de travail", "حوادث الشغل"] },
  { id: "risques_divers", market: "risques_divers", cmf: null, phrases: ["risques divers", "المخاطر المختلفه"] },
  { id: "credit_export", market: "credit_export", cmf: null, phrases: ["credit a l export", "assurance credit", "credit export", "تامين القرض"] },
  { id: "acceptations", market: "acceptations", cmf: null, phrases: ["acceptations", "reassurance acceptee", "القبول"] },
];

export const WORDS = {
  define: ["c est quoi", "qu est ce", "qu est ce que", "definition", "definir", "defini", "signifie", "veut dire", "explique", "expliquer", "comment calculer", "comment est calcule", "comment on calcule", "formule", "ca veut dire", "chnowa", "chnia", "chneya", "شنوه", "شنيه", "ما هو", "ما هي", "ماذا يعني", "ما معنى", "تعريف", "يعني", "كيف يحسب"],
  rankHigh: ["plus grand", "plus grande", "plus gros", "plus grosse", "plus eleve", "plus elevee", "plus fort", "plus forte", "plus haut", "plus importante", "plus important", "le plus", "la plus", "top", "premier", "premiere", "premiers", "leader", "classement", "classer", "classe", "meilleur", "meilleure", "meilleurs", "meilleures", "maximum", "max", "اكبر", "افضل", "الاكبر", "الافضل", "ترتيب", "الاولى", "الاول", "اعلى"],
  rankLow: ["plus petit", "plus petite", "plus faible", "plus bas", "plus basse", "le moins", "la moins", "moins", "pire", "dernier", "derniere", "minimum", "min", "اصغر", "اقل", "اضعف", "الاخير", "الاخيره", "ادنى"],
  compare: ["compare", "comparer", "comparaison", "compar", "vs", "versus", "contre", "face a", "par rapport", "difference entre", "entre", "مقارنه", "قارن", "مقابل", "الفرق بين"],
  evolution: ["evolution", "historique", "tendance", "depuis", "progression", "a augmente", "augmente", "augmentation", "hausse", "baisse", "diminution", "variation", "evolue", "au fil des ans", "chaque annee", "par annee", "par an", "serie", "تطور", "منذ", "على مر السنين", "كل سنه", "ارتفاع", "انخفاض", "تغير"],
  density: ["densite", "par habitant", "pour 100 000", "pour 100000", "par 100 000", "habitants", "كثافه", "لكل ساكن", "لكل 100"],
  semester: ["semestre", "semestriel", "s1", "premier semestre", "1er semestre", "mi annee", "30 juin", "السداسي", "السداسي الاول", "نصف السنه"],
  quarterWord: ["trimestre", "trimestriel", "trim", "الثلاثي", "ثلاثي", "الربع"],
  market: ["marche", "secteur", "total", "tunisie", "pays", "national", "global", "globale", "ensemble", "toutes les societes", "tout le secteur", "السوق", "القطاع", "تونس", "المجموع", "الجملي"],
  company: ["societe", "societes", "compagnie", "compagnies", "assureur", "assureurs", "entreprise", "entreprises", "شركه", "الشركات", "شركات"],
  governorate: ["gouvernorat", "gouvernorats", "region", "regions", "ville", "villes", "ولايه", "الولايات", "ولايات", "جهه"],
  help: ["bonjour", "salut", "bonsoir", "aide", "aidez", "que peux tu", "que sais tu", "tu fais quoi", "comment ca marche", "help", "hello", "hi", "salam", "aslema", "مرحبا", "السلام", "اهلا", "عسلامه", "ساعدني"],
  thanks: ["merci", "شكرا", "يعطيك الصحه", "thanks"],
  cotee: ["cotee", "cotees", "en bourse", "bourse", "المدرجه", "البورصه"],
  takaful: ["takaful", "islamique", "islamiques", "تكافل", "التكافلي"],
  reinsurance: ["reassurance", "reassureur", "reassureurs", "اعاده التامين"],
};

/** Mots sans valeur pour la recherche dans les rapports. */
export const STOPWORDS = new Set(("le la les l un une des de du d et ou en a au aux pour par sur dans avec sans que qui quoi quel quelle quels quelles est sont " +
  "c ce cette ces il elle ils elles on je tu nous vous me te se sa son ses leur leurs mon ma mes ton ta tes y ne pas plus moins tres " +
  "combien comment pourquoi quand donne donner moi svp stp merci s il te plait peux peut pouvez dire montre affiche cherche trouve " +
  "في من على الى عن ما هو هي هل كم كيف لماذا متى التي الذي ذلك هذه هذا مع او و ثم").split(" "));
