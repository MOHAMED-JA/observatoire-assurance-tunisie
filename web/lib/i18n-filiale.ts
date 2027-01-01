import type { SiteLocale } from "./format";

export interface FilialeDict {
  tabs: { fusion: string; filiale: string };
  intro: string; warning: string; company: string; year: string; only: string;
  hyp: string; capital: string; capitalHelp: string; dividend: string; dividendHelp: string; tax: string;
  summary: string; summaryNet: string; summaryLoss: string; sub: string; subOf: string; parent: string; before: string; today: string;
  tiles: { rt: string; rn: string; share: string; cover: string }; left: string; rank: string; times: string; required: string; noMargin: string;
  amounts: string; amountsSub: string; posts: Record<"CA" | "PA" | "CS" | "RT" | "PM" | "RN", string>; estimate: string; item: string; indicator: string;
  ratios: string; ratiosSub: string; roeNote: string; marge: string;
  netUp: string; netLoss: string; compare: string; compareSub: string; cols: { ca: string; sp: string; rt: string; roe: string }; simulated: string;
  learn: string; points: string[]; operation: string; merger: string; simulate: string;
}
export const FILIALE_TXT: Record<SiteLocale, FilialeDict> = {
  fr: {
    tabs: { fusion: "Réunir deux compagnies", filiale: "Créer une filiale vie" },
    intro: "Que deviendraient les comptes d'une compagnie si son assurance vie passait dans une filiale ? L'inverse d'une fusion.",
    warning: "Ceci est un calcul sur les comptes publiés, pas une prévision. Ni les frais de l'opération, ni les contrats de réassurance entre les deux sociétés ne sont comptés.",
    company: "Compagnie", year: "Exercice", only: "Seules les compagnies qui exercent les deux activités, et qui publient le résultat de chacune, sont proposées.",
    hyp: "Vos hypothèses", capital: "Capital apporté à la filiale", capitalHelp: "Au départ : 15 MDT pour la STAR, capital annoncé d'Alyssa Vie ; pour les autres, l'exigence de marge estimée, 10 MDT au moins.",
    dividend: "Part du bénéfice reversée à la société mère", dividendHelp: "0 % : la filiale garde tout son bénéfice.", tax: "Impôt : {p}, le taux réellement supporté par la compagnie en {y} (impôt / résultat avant impôt).",
    summary: "L'assurance vie représente {p} des primes de {s} en {y}, et {r} de son résultat technique.", summaryNet: "Sans elle, le résultat technique passerait de {a} à {b} {u}.",
    summaryLoss: "L'assurance vie représente {p} des primes de {s} en {y}. Son résultat technique est de {v} {u}.", sub: "Filiale vie", subOf: "Filiale vie de {s}", parent: "{s} sans la vie", before: "{s} aujourd'hui", today: "Aujourd'hui",
    tiles: { rt: "Résultat technique restant", rn: "Résultat net restant", share: "Part de marché restante", cover: "Capital de la filiale / exigence de marge" }, left: "contre {v} aujourd'hui", rank: "contre {p} aujourd'hui ; rang {a}, contre {b}", times: "{n} fois", required: "capital {c} {u}, exigence estimée {e} {u}", noMargin: "exigence de marge non disponible",
    amounts: "Le partage des comptes", amountsSub: "Montants publiés de l'exercice {y}, en millions de dinars",
    posts: { CA: "Primes émises", PA: "Primes acquises", CS: "Charges de sinistres", RT: "Résultat technique", PM: "Provisions mathématiques (vie)", RN: "Résultat net" }, estimate: "estimation", item: "Poste", indicator: "Indicateur",
    ratios: "Les ratios avant et après", ratiosSub: "Mêmes formules que le Benchmark, appliquées à chaque partie", roeNote: "ROE de la filiale : bénéfice estimé / capital apporté. ROE de la société mère : ses capitaux propres ne changent pas le jour de l'apport, car la participation dans la filiale remplace les placements apportés.",
    marge: "Exigence de marge (estimation)",
    netUp: "Avant dividende, les deux résultats nets s'additionnent et redonnent celui d'aujourd'hui : séparer les comptes ne crée pas de bénéfice, cela le déplace.",
    netLoss: "Ici la vie perd de l'argent. Dans une société à part, cette perte ne réduit plus l'impôt de la société mère : les deux résultats ensemble baissent de {v} {u}.",
    compare: "Face aux compagnies vie existantes", compareSub: "La filiale simulée parmi les compagnies qui ne font que de la vie, exercice {y}", cols: { ca: "Primes émises (MDT)", sp: "S/P brut", rt: "Résultat technique / primes", roe: "ROE" }, simulated: "simulation",
    learn: "Ce qui change, ce qui ne change pas",
    points: ["Les contrats continuent : mêmes garanties, mêmes échéances. Seul l'assureur qui les porte change.", "Les provisions techniques suivent les contrats, avec des placements du même montant pour les couvrir.", "Chaque société doit avoir sa propre marge de solvabilité : l'argent de l'une ne couvre plus les pertes de l'autre.", "La société mère ne voit plus le bénéfice de la vie dans ses comptes individuels, sauf par les dividendes. Ses comptes consolidés gardent l'ensemble."],
    operation: "Suivre l'opération réelle de la STAR", merger: "Simuler l'inverse : réunir deux compagnies", simulate: "Simuler l'effet sur les comptes",
  },
  ar: {
    tabs: { fusion: "جمع شركتين", filiale: "إحداث شركة فرعية للحياة" },
    intro: "ماذا تصبح حسابات شركة لو انتقل التأمين على الحياة إلى شركة فرعية؟ عكس الاندماج.",
    warning: "هذا حساب على القوائم المنشورة وليس توقعًا. لا تُحتسب مصاريف العملية ولا عقود إعادة التأمين بين الشركتين.",
    company: "الشركة", year: "السنة", only: "لا تُقترح إلا الشركات التي تمارس النشاطين وتنشر نتيجة كل منهما.",
    hyp: "فرضياتك", capital: "رأس المال المقدَّم للشركة الفرعية", capitalHelp: "في البداية: 15 م.د لستار، وهو رأس المال المعلن لـ Alyssa Vie؛ ولغيرها متطلب الهامش المقدَّر، على ألا يقل عن 10 م.د.",
    dividend: "نسبة الربح المحوّلة إلى الشركة الأم", dividendHelp: "0 %: تحتفظ الشركة الفرعية بكامل ربحها.", tax: "الضريبة: {p}، وهي النسبة التي تحملتها الشركة فعلا سنة {y} (الضريبة / النتيجة قبل الضريبة).",
    summary: "يمثل التأمين على الحياة {p} من أقساط {s} سنة {y}، و{r} من نتيجتها الفنية.", summaryNet: "من دونه تنتقل النتيجة الفنية من {a} إلى {b} {u}.",
    summaryLoss: "يمثل التأمين على الحياة {p} من أقساط {s} سنة {y}. ونتيجته الفنية {v} {u}.", sub: "الشركة الفرعية للحياة", subOf: "فرع الحياة لـ {s}", parent: "{s} دون الحياة", before: "{s} اليوم", today: "اليوم",
    tiles: { rt: "النتيجة الفنية المتبقية", rn: "النتيجة الصافية المتبقية", share: "الحصة المتبقية في السوق", cover: "رأس مال الشركة الفرعية / متطلب الهامش" }, left: "مقابل {v} اليوم", rank: "مقابل {p} اليوم؛ المرتبة {a} مقابل {b}", times: "{n} مرة", required: "رأس المال {c} {u}، المتطلب المقدَّر {e} {u}", noMargin: "متطلب الهامش غير متوفر",
    amounts: "تقاسم الحسابات", amountsSub: "المبالغ المنشورة لسنة {y}، بملايين الدنانير",
    posts: { CA: "الأقساط الصادرة", PA: "الأقساط المكتسبة", CS: "أعباء الحوادث", RT: "النتيجة الفنية", PM: "المدخرات الحسابية (الحياة)", RN: "النتيجة الصافية" }, estimate: "تقدير", item: "البند", indicator: "المؤشر",
    ratios: "النسب قبل العملية وبعدها", ratiosSub: "صيغ المقارنة المرجعية نفسها، مطبّقة على كل جزء", roeNote: "مردود الأموال الذاتية للشركة الفرعية: الربح المقدَّر / رأس المال المقدَّم. أما الشركة الأم فلا تتغير أموالها الذاتية يوم المساهمة، لأن المساهمة في الشركة الفرعية تعوّض التوظيفات المقدَّمة.",
    marge: "متطلب الهامش (تقدير)",
    netUp: "قبل توزيع الأرباح، مجموع النتيجتين الصافيتين يساوي نتيجة اليوم: فصل الحسابات لا يخلق ربحًا بل ينقله.",
    netLoss: "هنا يسجل التأمين على الحياة خسارة. وفي شركة مستقلة لا تخفّض هذه الخسارة ضريبة الشركة الأم: ينخفض مجموع النتيجتين بـ {v} {u}.",
    compare: "مقارنة بشركات الحياة الموجودة", compareSub: "الشركة الفرعية المحاكاة بين الشركات المختصة في الحياة، سنة {y}", cols: { ca: "الأقساط الصادرة (م.د)", sp: "نسبة الحوادث الخام", rt: "النتيجة الفنية / الأقساط", roe: "مردود الأموال الذاتية" }, simulated: "محاكاة",
    learn: "ما يتغير وما لا يتغير",
    points: ["تستمر العقود: الضمانات نفسها والآجال نفسها. لا يتغير إلا المؤمِّن الذي يحملها.", "تتبع المدخرات الفنية العقود، مع توظيفات بالمبلغ نفسه لتغطيتها.", "على كل شركة أن تملك هامش ملاءة خاصًا بها: أموال إحداهما لا تغطي خسائر الأخرى.", "لا يظهر ربح الحياة في الحسابات الفردية للشركة الأم إلا عبر الأرباح الموزعة. أما حساباتها المجمّعة فتحتفظ بالكل."],
    operation: "متابعة عملية ستار الحقيقية", merger: "محاكاة العكس: جمع شركتين", simulate: "محاكاة الأثر على الحسابات",
  },
  en: {
    tabs: { fusion: "Combine two companies", filiale: "Create a life subsidiary" },
    intro: "What would a company's accounts become if its life business moved to a subsidiary? The reverse of a merger.",
    warning: "This is a calculation on published accounts, not a forecast. Neither the costs of the operation nor reinsurance between the two companies is counted.",
    company: "Company", year: "Year", only: "Only companies that run both activities, and publish the result of each, are offered.",
    hyp: "Your assumptions", capital: "Capital given to the subsidiary", capitalHelp: "Starting point: TND 15m for STAR, the announced capital of Alyssa Vie; for the others, the estimated margin requirement, at least TND 10m.",
    dividend: "Share of profit paid to the parent", dividendHelp: "0%: the subsidiary keeps all its profit.", tax: "Tax: {p}, the rate the company actually bore in {y} (tax / profit before tax).",
    summary: "Life insurance makes up {p} of {s}'s premiums in {y}, and {r} of its technical result.", summaryNet: "Without it, the technical result would go from {a} to {b} {u}.",
    summaryLoss: "Life insurance makes up {p} of {s}'s premiums in {y}. Its technical result is {v} {u}.", sub: "Life subsidiary", subOf: "{s} life subsidiary", parent: "{s} without life", before: "{s} today", today: "Today",
    tiles: { rt: "Remaining technical result", rn: "Remaining net profit", share: "Remaining market share", cover: "Subsidiary capital / margin requirement" }, left: "versus {v} today", rank: "versus {p} today; rank {a}, versus {b}", times: "{n} times", required: "capital {c} {u}, estimated requirement {e} {u}", noMargin: "margin requirement not available",
    amounts: "How the accounts split", amountsSub: "Published amounts for {y}, in millions of dinars",
    posts: { CA: "Written premiums", PA: "Earned premiums", CS: "Claims expenses", RT: "Technical result", PM: "Mathematical provisions (life)", RN: "Net profit" }, estimate: "estimate", item: "Item", indicator: "Indicator",
    ratios: "Ratios before and after", ratiosSub: "Same formulas as the Benchmark, applied to each part", roeNote: "Subsidiary ROE: estimated profit / capital given. Parent ROE: its equity does not change on the day of the contribution, because the stake in the subsidiary replaces the investments contributed.",
    marge: "Margin requirement (estimate)",
    netUp: "Before dividends, the two net profits add up to today's: splitting the accounts does not create profit, it moves it.",
    netLoss: "Here the life business loses money. In a separate company, that loss no longer reduces the parent's tax: the two results together fall by {v} {u}.",
    compare: "Against existing life companies", compareSub: "The simulated subsidiary among companies that only do life insurance, {y}", cols: { ca: "Written premiums (m TND)", sp: "Gross loss ratio", rt: "Technical result / premiums", roe: "ROE" }, simulated: "simulation",
    learn: "What changes and what does not",
    points: ["The contracts go on: same covers, same dates. Only the insurer carrying them changes.", "Technical provisions follow the contracts, with investments of the same amount to cover them.", "Each company needs its own solvency margin: the money of one no longer covers the losses of the other.", "The parent no longer sees the life profit in its own accounts, except through dividends. Its consolidated accounts keep the whole."],
    operation: "Follow STAR's real operation", merger: "Simulate the reverse: combine two companies", simulate: "Simulate the effect on the accounts",
  },
};
