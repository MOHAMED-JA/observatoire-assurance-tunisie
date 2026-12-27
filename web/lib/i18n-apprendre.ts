// Textes de l'espace pédagogique (N11), en français et en arabe.
import type { SiteLocale } from "./format";

const fr = {
  title: "Apprendre l'assurance",
  intro: "« Le Grand Livre de l'Assurance », les mots du secteur expliqués simplement avec des exemples tirés des chiffres publiés, puis des exercices de calcul sur les vrais états financiers des compagnies.",
  glossaire: "Glossaire",
  glossaireIntro: "Cherchez un mot, un sigle (S/P, ROE, HHI…) ou une idée. Chaque terme renvoie à la rubrique du site où il est utilisé.",
  chercher: "Chercher dans le glossaire",
  aucun: "Aucun terme ne correspond à cette recherche.",
  formule: "Formule",
  exemple: "Exemple réel",
  voir: "Voir dans « {r} »",
  lies: "Voir aussi",
  source: "Source",
  page: "page {p}",
  exercices: "Exercices",
  exercicesIntro: "Cinq questions tirées au hasard parmi les chiffres réels des compagnies. Donnez la réponse en pourcentage, à 0,5 point près. Chaque question cite le document d'où viennent les chiffres.",
  nouvelleSerie: "Nouvelle série",
  verifier: "Vérifier",
  reponse: "Votre réponse (%)",
  juste: "Juste !",
  faux: "Pas tout à fait.",
  attendu: "Réponse : {v}",
  invalide: "Tapez un nombre, par exemple 77,3.",
  score: "Score : {s} sur {n}",
  aucunExercice: "Exercices non disponibles : aucune donnée complète n'a été publiée.",
  q: {
    sp: "{nom}, exercice {a} : primes acquises {pa}, charge des sinistres {cs}. Quel est le ratio sinistres à primes (S/P) ?",
    roe: "{nom}, exercice {a} : résultat net {rn}, fonds propres {cp}. Quelle est la rentabilité des capitaux propres (ROE) ?",
    croissance: "{nom} : primes émises {ca1} en {a1}, puis {ca} en {a}. Quelle est la croissance des primes ?",
    part: "En {a}, {nom} a émis {primes} de primes, sur {total} pour tout le secteur. Quelle est sa part de marché ?",
    leader: "Quelle compagnie a émis le plus de primes en {a} ?",
  },
  explication: {
    sp: "S/P = sinistres ÷ primes acquises = {cs} ÷ {pa}.",
    roe: "ROE = résultat net ÷ fonds propres = {rn} ÷ {cp}.",
    croissance: "Croissance = primes {a} ÷ primes {a1} − 1 = {ca} ÷ {ca1} − 1.",
    part: "Part de marché = primes de la compagnie ÷ primes du secteur = {primes} ÷ {total}.",
    leader: "Classement des primes émises publié par la FTUSA.",
  },
  ex: {
    "prime-emise": "En {a}, le secteur a émis {v} de primes (FTUSA).",
    sp: "En {a}, le S/P de l'ensemble des compagnies dont les états sont lus est de {v}.",
    "ratio-combine": "En {a}, le ratio combiné du secteur est de {v}.",
    roe: "En {a}, la rentabilité des capitaux propres du secteur est de {v}.",
    "part-marche": "En {a}, {nom} est la première compagnie avec {v} des primes.",
    hhi: "En {a}, le HHI du marché tunisien est de {v}{lecture}.",
    penetration: "En {a}, les primes représentent {v} du PIB tunisien.",
    densite: "En {a}, chaque habitant a dépensé en moyenne {v} en assurance.",
  },
  peuConcentre: " : marché peu concentré",
  exSecteur: "Agrégat des états financiers publiés ({n} compagnies)",
};

type Dict = typeof fr;

const ar: Dict = {
  title: "تعلّم التأمين",
  intro: "دروس كاملة (بالفرنسية)، ومصطلحات القطاع مشروحة ببساطة مع أمثلة من الأرقام المنشورة، ثم تمارين حساب على القوائم المالية الحقيقية للشركات.",
  glossaire: "المسرد",
  glossaireIntro: "ابحث عن كلمة أو اختصار (ح/ق، ROE، HHI…) أو فكرة. كل مصطلح يحيل إلى قسم الموقع الذي يُستعمل فيه.",
  chercher: "ابحث في المسرد",
  aucun: "لا يوجد مصطلح يطابق هذا البحث.",
  formule: "الصيغة",
  exemple: "مثال حقيقي",
  voir: "انظر في « {r} »",
  lies: "انظر أيضا",
  source: "المصدر",
  page: "صفحة {p}",
  exercices: "تمارين",
  exercicesIntro: "خمسة أسئلة مختارة عشوائيا من الأرقام الحقيقية للشركات. اكتب الجواب بالنسبة المائوية بفارق 0,5 نقطة على الأكثر. يذكر كل سؤال الوثيقة التي أُخذت منها الأرقام.",
  nouvelleSerie: "سلسلة جديدة",
  verifier: "تحقّق",
  reponse: "جوابك (%)",
  juste: "صحيح!",
  faux: "ليس تماما.",
  attendu: "الجواب: {v}",
  invalide: "اكتب عددا، مثلا 77,3.",
  score: "النتيجة: {s} من {n}",
  aucunExercice: "التمارين غير متوفرة: لم تُنشر أي معطيات كاملة.",
  q: {
    sp: "{nom}، السنة المالية {a}: الأقساط المكتسبة {pa}، كلفة الحوادث {cs}. ما هي نسبة الحوادث إلى الأقساط (ح/ق)؟",
    roe: "{nom}، السنة المالية {a}: النتيجة الصافية {rn}، الأموال الذاتية {cp}. ما هي مردودية الأموال الذاتية؟",
    croissance: "{nom}: الأقساط الصادرة {ca1} في {a1}، ثم {ca} في {a}. ما هي نسبة نمو الأقساط؟",
    part: "في {a}، أصدرت {nom} أقساطا بقيمة {primes} من أصل {total} لكامل القطاع. ما هي حصتها من السوق؟",
    leader: "أي شركة أصدرت أكبر حجم من الأقساط في {a}؟",
  },
  explication: {
    sp: "ح/ق = الحوادث ÷ الأقساط المكتسبة = {cs} ÷ {pa}.",
    roe: "المردودية = النتيجة الصافية ÷ الأموال الذاتية = {rn} ÷ {cp}.",
    croissance: "النمو = أقساط {a} ÷ أقساط {a1} − 1 = {ca} ÷ {ca1} − 1.",
    part: "حصة السوق = أقساط الشركة ÷ أقساط القطاع = {primes} ÷ {total}.",
    leader: "ترتيب الأقساط الصادرة الذي نشرته الجامعة التونسية لشركات التأمين.",
  },
  ex: {
    "prime-emise": "في {a}، أصدر القطاع أقساطا بقيمة {v} (الجامعة التونسية لشركات التأمين).",
    sp: "في {a}، بلغت نسبة الحوادث إلى الأقساط لمجموع الشركات المقروءة قوائمها {v}.",
    "ratio-combine": "في {a}، بلغت النسبة المجمعة للقطاع {v}.",
    roe: "في {a}، بلغت مردودية الأموال الذاتية للقطاع {v}.",
    "part-marche": "في {a}، {nom} هي الشركة الأولى بنسبة {v} من الأقساط.",
    hhi: "في {a}، بلغ مؤشر هيرفندال-هيرشمان للسوق التونسية {v}{lecture}.",
    penetration: "في {a}، تمثل الأقساط {v} من الناتج المحلي الإجمالي التونسي.",
    densite: "في {a}، أنفق كل ساكن في المعدل {v} على التأمين.",
  },
  peuConcentre: ": سوق قليلة التركّز",
  exSecteur: "مجموع القوائم المالية المنشورة ({n} شركة)",
};

const en: Dict = {
  title: "Learn about insurance",
  intro: "“The Great Book of Insurance” (in French), the words of the sector explained simply with examples taken from the published figures, then calculation exercises on the companies' real financial statements.",
  glossaire: "Glossary",
  glossaireIntro: "Look up a word, an abbreviation (ROE, HHI…) or an idea. Each term links to the section of the site where it is used.",
  chercher: "Search the glossary",
  aucun: "No term matches this search.",
  formule: "Formula",
  exemple: "Real example",
  voir: "See in “{r}”",
  lies: "See also",
  source: "Source",
  page: "page {p}",
  exercices: "Exercises",
  exercicesIntro: "Five questions drawn at random from the companies' real figures. Give the answer as a percentage, to within 0.5 point. Each question quotes the document the figures come from.",
  nouvelleSerie: "New set",
  verifier: "Check",
  reponse: "Your answer (%)",
  juste: "Correct!",
  faux: "Not quite.",
  attendu: "Answer: {v}",
  invalide: "Type a number, for example 77.3.",
  score: "Score: {s} out of {n}",
  aucunExercice: "Exercises not available: no complete data has been published.",
  q: {
    sp: "{nom}, {a}: earned premiums {pa}, claims incurred {cs}. What is the loss ratio (claims to premiums)?",
    roe: "{nom}, {a}: net result {rn}, equity {cp}. What is the return on equity (ROE)?",
    croissance: "{nom}: written premiums {ca1} in {a1}, then {ca} in {a}. What is the premium growth?",
    part: "In {a}, {nom} wrote {primes} of premiums, out of {total} for the whole sector. What is its market share?",
    leader: "Which company wrote the most premiums in {a}?",
  },
  explication: {
    sp: "Loss ratio = claims ÷ earned premiums = {cs} ÷ {pa}.",
    roe: "ROE = net result ÷ equity = {rn} ÷ {cp}.",
    croissance: "Growth = premiums {a} ÷ premiums {a1} − 1 = {ca} ÷ {ca1} − 1.",
    part: "Market share = premiums of the company ÷ premiums of the sector = {primes} ÷ {total}.",
    leader: "Ranking of written premiums published by the FTUSA.",
  },
  ex: {
    "prime-emise": "In {a}, the sector wrote {v} of premiums (FTUSA).",
    sp: "In {a}, the loss ratio of all the companies whose statements were read is {v}.",
    "ratio-combine": "In {a}, the combined ratio of the sector is {v}.",
    roe: "In {a}, the return on equity of the sector is {v}.",
    "part-marche": "In {a}, {nom} is the leading company with {v} of premiums.",
    hhi: "In {a}, the HHI of the Tunisian market is {v}{lecture}.",
    penetration: "In {a}, premiums represent {v} of Tunisia's GDP.",
    densite: "In {a}, each inhabitant spent {v} on insurance on average.",
  },
  peuConcentre: ": a market with low concentration",
  exSecteur: "Aggregate of the published financial statements ({n} companies)",
};

export function getApprendreDict(locale: SiteLocale): Dict {
  return locale === "en" ? en : locale === "ar" ? ar : fr;
}

/** Remplace {cle} par sa valeur. */
export function remplir(s: string, v: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? `{${k}}`));
}

/** « 1 terme », « 29 termes » ; en arabe, le nom suit le nombre (مصطلح واحد، مصطلحان، 3 مصطلحات، 29 مصطلحا). */
export function nbTermes(n: number, locale: SiteLocale): string {
  if (locale === "fr") return `${n} terme${n > 1 ? "s" : ""}`;
  if (locale === "en") return `${n} term${n === 1 ? "" : "s"}`;
  if (n === 0) return "0 مصطلح";
  if (n === 1) return "مصطلح واحد";
  if (n === 2) return "مصطلحان";
  return n <= 10 ? `${n} مصطلحات` : `${n} مصطلحا`;
}
