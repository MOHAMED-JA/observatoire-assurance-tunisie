import type { Etape, Piege } from "./etude";
import type { Locale } from "./format";

interface EtapeTxt { nom: string; q: string; f: string; lire: string }
export interface EtudeDict {
  titre: string; intro: string; compagnie: string; annee: string; comptes: string; poste: string; mdt: string; source: string; page: string; etape: string; etapes: string; reussie: string; reponse: string; verifier: string; invalide: string;
  juste: string; faux: string; cherche: string; voir: string; cacher: string; formule: string; calcul: string; resultat: string; lecture: string; mediane: string; mieux: string; moins: string; suivante: string; chapitre: string;
  score: string; bilan: string; bilanIntro: string; ratio: string; med: string; absent: string; aucune: string; e: Record<Etape, EtapeTxt>; p: Record<Piege, string>;
}
const fr: EtudeDict = {
  titre: "Étude guidée d'une compagnie",
  intro: "Choisissez une compagnie. Voici ses vrais comptes, tels qu'elle les a publiés. Calculez ses ratios un par un : si vous vous trompez de ligne, la correction vous dit laquelle.",
  compagnie: "Compagnie", annee: "Exercice", comptes: "Ses comptes publiés", poste: "Ligne du compte", mdt: "Montants en millions de dinars", source: "Document", page: "page {p}",
  etape: "Étape {i} sur {n}", etapes: "Étapes de l'étude", reussie: "réussie", reponse: "Votre réponse, en %", verifier: "Vérifier", invalide: "Écrivez un nombre, par exemple 72,4.",
  juste: "Juste.", faux: "Pas encore.", cherche: "Relisez la question et cherchez les bonnes lignes dans le tableau, ou ouvrez la correction.", voir: "Voir la correction", cacher: "Masquer la correction",
  formule: "La formule", calcul: "Le calcul", resultat: "Le résultat", lecture: "Ce que cela veut dire",
  mediane: "La médiane de {n} compagnies est de {m} : la moitié est au-dessus, la moitié au-dessous.", mieux: "Sur ce ratio, {nom} est dans la moitié la plus favorable.", moins: "Sur ce ratio, {nom} est dans la moitié la moins favorable.", suivante: "Étape suivante", chapitre: "Lire le chapitre du Grand Livre",
  score: "Étapes réussies : {s} sur {n}", bilan: "Lecture d'ensemble", bilanIntro: "Un ratio seul ne dit presque rien. Ensemble, ils racontent l'année.", ratio: "Ratio", med: "Médiane", absent: "Ratios laissés de côté, car un montant n'est pas publié : {x}.", aucune: "Aucune compagnie n'a publié assez de chiffres.",
  e: {
    croissance: { nom: "Croissance des primes", q: "De combien de pour cent les primes émises ont-elles changé en un an ?", f: "(primes émises de l'année − primes émises de l'année d'avant) ÷ primes émises de l'année d'avant", lire: "Pour 100 DT vendus l'année d'avant, la variation est de {v} DT." },
    "sp_brut.nv": { nom: "S/P non-vie", q: "En non-vie, quelle part des primes acquises les sinistres ont-ils prise ?", f: "charges de sinistres non-vie ÷ primes acquises non-vie", lire: "Sur 100 DT de primes acquises, {v} DT sont allés aux sinistres." },
    "frais.nv": { nom: "Taux de frais non-vie", q: "En non-vie, quelle part des primes acquises les frais ont-ils prise ?", f: "charges d'acquisition et de gestion non-vie ÷ primes acquises non-vie", lire: "Sur 100 DT de primes acquises, {v} DT ont payé les commissions, les salaires et la gestion." },
    "combine.nv": { nom: "Ratio combiné non-vie", q: "En non-vie, que représentent ensemble les sinistres et les frais ?", f: "(charges de sinistres + charges d'acquisition et de gestion) ÷ primes acquises", lire: "Pour 100 DT de primes acquises, la compagnie a dépensé {v} DT avant réassurance. Au-dessus de 100, le métier d'assureur perd de l'argent avant les placements." },
    "cession.nv": { nom: "Taux de cession non-vie", q: "En non-vie, quelle part des primes acquises est partie chez les réassureurs ?", f: "primes cédées aux réassureurs ÷ primes acquises non-vie", lire: "Sur 100 DT de primes acquises, {v} DT ont été versés aux réassureurs. Un taux élevé n'est ni bon ni mauvais : il dépend des risques assurés." },
    rendement_plac: { nom: "Rendement des placements", q: "Combien les placements ont-ils rapporté, par rapport à leur moyenne sur les deux années ?", f: "résultat des placements ÷ moyenne des placements (début et fin d'année)", lire: "100 DT placés ont laissé {v} DT." },
    ror: { nom: "Marge nette", q: "Quelle part des primes acquises (vie et non-vie) reste en résultat net ?", f: "résultat net ÷ primes acquises", lire: "Sur 100 DT de primes acquises, il reste {v} DT à la fin, après les placements et l'impôt." },
    roe: { nom: "Rentabilité des capitaux propres (ROE)", q: "Combien le résultat net rapporte-t-il aux actionnaires, par rapport à la moyenne des capitaux propres, résultat compris ?", f: "résultat net ÷ moyenne sur deux ans des (capitaux propres avant résultat + résultat net)", lire: "100 DT apportés ou laissés par les actionnaires ont rapporté {v} DT dans l'année." },
  },
  p: {
    pourcent: "Le calcul est bon. Il reste à multiplier par 100 pour répondre en pourcentage.", signe: "Le nombre est bon, mais le signe est inversé.", inverse: "Vous avez divisé dans l'autre sens.",
    rapport: "Vous avez divisé une année par l'autre. Pour obtenir l'évolution, retirez 100.", arrivee: "Vous avez divisé par l'année d'arrivée. Une évolution se compare toujours au point de départ.",
    emises: "Vous avez pris les primes émises. Il faut les primes acquises : la part qui couvre vraiment l'année.", total: "Vous avez pris les primes de toute la compagnie, vie comprise. Il faut celles de la non-vie.",
    sansFrais: "C'est le S/P. Le ratio combiné ajoute les frais.", sansSinistres: "C'est le taux de frais. Le ratio combiné ajoute les sinistres.",
    cloture: "Vous avez divisé par les placements de fin d'année. Ils ont grossi pendant l'année : prenez la moyenne des deux dates.", ouverture: "Vous avez divisé par les placements de début d'année. Prenez la moyenne des deux dates.",
    sansResultat: "Vous êtes tout près. Le résultat de chaque année fait partie des capitaux propres : ajoutez-le avant la moyenne.", capitauxCloture: "Vous avez pris les capitaux propres d'une seule date, sans le résultat. Ajoutez le résultat, puis faites la moyenne des deux années.", capitauxResultat: "Vous avez pris une seule année. Faites la moyenne des deux.",
  },
};
const ar: EtudeDict = {
  titre: "دراسة موجهة لشركة",
  intro: "اختر شركة. هذه حساباتها الحقيقية كما نشرتها. احسب نسبها واحدة بعد أخرى: إذا أخطأت في السطر، يدلك التصحيح عليه.",
  compagnie: "الشركة", annee: "السنة المالية", comptes: "حساباتها المنشورة", poste: "سطر الحساب", mdt: "المبالغ بملايين الدنانير", source: "الوثيقة", page: "الصفحة {p}",
  etape: "المرحلة {i} من {n}", etapes: "مراحل الدراسة", reussie: "ناجحة", reponse: "إجابتك بالنسبة المائوية", verifier: "تحقّق", invalide: "اكتب عددا، مثلا 72,4.",
  juste: "صحيح.", faux: "ليس بعد.", cherche: "أعد قراءة السؤال وابحث عن الأسطر الصحيحة في الجدول، أو افتح التصحيح.", voir: "عرض التصحيح", cacher: "إخفاء التصحيح",
  formule: "القاعدة", calcul: "الحساب", resultat: "النتيجة", lecture: "ماذا يعني ذلك",
  mediane: "الوسيط لدى {n} شركة هو {m}: النصف فوقه والنصف تحته.", mieux: "في هذه النسبة، توجد {nom} في النصف الأفضل.", moins: "في هذه النسبة، توجد {nom} في النصف الأقل ملاءمة.", suivante: "المرحلة التالية", chapitre: "قراءة فصل الكتاب الكبير (بالفرنسية)",
  score: "المراحل الناجحة: {s} من {n}", bilan: "قراءة شاملة", bilanIntro: "نسبة واحدة لا تقول شيئا يذكر. أما مجتمعة فهي تروي السنة.", ratio: "النسبة", med: "الوسيط", absent: "نسب متروكة لأن أحد المبالغ غير منشور: {x}.", aucune: "لم تنشر أي شركة أرقاما كافية.",
  e: {
    croissance: { nom: "نمو الأقساط", q: "بكم في المائة تغيرت الأقساط المصدرة خلال سنة؟", f: "(أقساط السنة المصدرة − أقساط السنة السابقة) ÷ أقساط السنة السابقة", lire: "مقابل كل 100 د.ت بيعت في السنة السابقة، بلغ التغير {v} د.ت." },
    "sp_brut.nv": { nom: "نسبة الحوادث لغير الحياة", q: "في غير الحياة، ما هي حصة الحوادث من الأقساط المكتسبة؟", f: "عبء حوادث غير الحياة ÷ الأقساط المكتسبة لغير الحياة", lire: "من كل 100 د.ت من الأقساط المكتسبة، ذهبت {v} د.ت إلى الحوادث." },
    "frais.nv": { nom: "نسبة المصاريف لغير الحياة", q: "في غير الحياة، ما هي حصة المصاريف من الأقساط المكتسبة؟", f: "أعباء الاقتناء والتصرف ÷ الأقساط المكتسبة لغير الحياة", lire: "من كل 100 د.ت من الأقساط المكتسبة، دفعت {v} د.ت للعمولات والأجور والتصرف." },
    "combine.nv": { nom: "النسبة المجمعة لغير الحياة", q: "في غير الحياة، كم تمثل الحوادث والمصاريف معا؟", f: "(عبء الحوادث + أعباء الاقتناء والتصرف) ÷ الأقساط المكتسبة", lire: "مقابل 100 د.ت من الأقساط المكتسبة، أنفقت الشركة {v} د.ت قبل إعادة التأمين. فوق 100، يخسر نشاط التأمين قبل احتساب التوظيفات." },
    "cession.nv": { nom: "نسبة الإسناد لغير الحياة", q: "في غير الحياة، ما هي حصة معيدي التأمين من الأقساط المكتسبة؟", f: "الأقساط المسندة لمعيدي التأمين ÷ الأقساط المكتسبة لغير الحياة", lire: "من كل 100 د.ت من الأقساط المكتسبة، دفعت {v} د.ت لمعيدي التأمين. النسبة المرتفعة ليست جيدة ولا سيئة: هي رهينة الأخطار المؤمنة." },
    rendement_plac: { nom: "مردود التوظيفات", q: "كم أعطت التوظيفات مقارنة بمعدلها على السنتين؟", f: "نتيجة التوظيفات ÷ معدل التوظيفات (بداية السنة ونهايتها)", lire: "كل 100 د.ت موظفة تركت {v} د.ت." },
    ror: { nom: "الهامش الصافي", q: "ما هي حصة النتيجة الصافية من الأقساط المكتسبة (الحياة وغير الحياة)؟", f: "النتيجة الصافية ÷ الأقساط المكتسبة", lire: "من كل 100 د.ت من الأقساط المكتسبة، تبقى {v} د.ت في النهاية بعد التوظيفات والضريبة." },
    roe: { nom: "مردودية الأموال الذاتية (ROE)", q: "كم تعطي النتيجة الصافية للمساهمين مقارنة بمعدل الأموال الذاتية بما فيها النتيجة؟", f: "النتيجة الصافية ÷ معدل سنتين لـ (الأموال الذاتية قبل النتيجة + النتيجة الصافية)", lire: "كل 100 د.ت قدمها المساهمون أو تركوها أعطت {v} د.ت خلال السنة." },
  },
  p: {
    pourcent: "الحساب صحيح. يبقى الضرب في 100 للإجابة بالنسبة المائوية.", signe: "العدد صحيح لكن العلامة معكوسة.", inverse: "قسمت في الاتجاه المعاكس.",
    rapport: "قسمت سنة على أخرى. للحصول على التطور، اطرح 100.", arrivee: "قسمت على سنة الوصول. التطور يقارن دائما بنقطة الانطلاق.",
    emises: "أخذت الأقساط المصدرة. المطلوب هو الأقساط المكتسبة: الجزء الذي يغطي السنة فعلا.", total: "أخذت أقساط كامل الشركة بما فيها الحياة. المطلوب أقساط غير الحياة.",
    sansFrais: "هذه نسبة الحوادث. النسبة المجمعة تضيف المصاريف.", sansSinistres: "هذه نسبة المصاريف. النسبة المجمعة تضيف الحوادث.",
    cloture: "قسمت على توظيفات نهاية السنة. لقد تغيرت خلال السنة: خذ معدل التاريخين.", ouverture: "قسمت على توظيفات بداية السنة. خذ معدل التاريخين.",
    sansResultat: "أنت قريب جدا. نتيجة كل سنة جزء من الأموال الذاتية: أضفها قبل حساب المعدل.", capitauxCloture: "أخذت الأموال الذاتية لتاريخ واحد ودون النتيجة. أضف النتيجة ثم احسب معدل السنتين.", capitauxResultat: "أخذت سنة واحدة. احسب معدل السنتين.",
  },
};
const en: EtudeDict = {
  titre: "Guided study of a company",
  intro: "Choose a company. These are its real accounts, as it published them. Work out its ratios one by one: if you pick the wrong line, the correction tells you which one.",
  compagnie: "Company", annee: "Financial year", comptes: "Its published accounts", poste: "Line of the accounts", mdt: "Amounts in millions of dinars", source: "Document", page: "page {p}",
  etape: "Step {i} of {n}", etapes: "Steps of the study", reussie: "done", reponse: "Your answer, in %", verifier: "Check", invalide: "Type a number, for example 72.4.",
  juste: "Correct.", faux: "Not yet.", cherche: "Read the question again and look for the right lines in the table, or open the correction.", voir: "See the correction", cacher: "Hide the correction",
  formule: "The formula", calcul: "The calculation", resultat: "The result", lecture: "What it means",
  mediane: "The median of {n} companies is {m}: half are above, half below.", mieux: "On this ratio, {nom} is in the more favourable half.", moins: "On this ratio, {nom} is in the less favourable half.", suivante: "Next step", chapitre: "Read the chapter of the Great Book (in French)",
  score: "Steps done: {s} of {n}", bilan: "The whole picture", bilanIntro: "One ratio on its own says very little. Together, they tell the story of the year.", ratio: "Ratio", med: "Median", absent: "Ratios left out because an amount is not published: {x}.", aucune: "No company has published enough figures.",
  e: {
    croissance: { nom: "Premium growth", q: "By what percentage did written premiums change in one year?", f: "(this year's written premiums − last year's written premiums) ÷ last year's written premiums", lire: "For every TND 100 sold the year before, the change is TND {v}." },
    "sp_brut.nv": { nom: "Non-life loss ratio", q: "In non-life, what share of earned premiums did claims take?", f: "non-life claims ÷ non-life earned premiums", lire: "Out of TND 100 of earned premiums, TND {v} went to claims." },
    "frais.nv": { nom: "Non-life expense ratio", q: "In non-life, what share of earned premiums did expenses take?", f: "non-life acquisition and administrative expenses ÷ non-life earned premiums", lire: "Out of TND 100 of earned premiums, TND {v} paid for commissions, salaries and administration." },
    "combine.nv": { nom: "Non-life combined ratio", q: "In non-life, how much do claims and expenses add up to?", f: "(claims + acquisition and administrative expenses) ÷ earned premiums", lire: "For TND 100 of earned premiums, the company spent TND {v} before reinsurance. Above 100, the insurance business loses money before investments." },
    "cession.nv": { nom: "Non-life cession rate", q: "In non-life, what share of earned premiums went to reinsurers?", f: "premiums ceded to reinsurers ÷ non-life earned premiums", lire: "Out of TND 100 of earned premiums, TND {v} was paid to reinsurers. A high rate is neither good nor bad: it depends on the risks insured." },
    rendement_plac: { nom: "Investment return", q: "How much did investments earn, compared with their average over the two years?", f: "investment result ÷ average investments (start and end of year)", lire: "TND 100 invested left TND {v}." },
    ror: { nom: "Net margin", q: "What share of earned premiums (life and non-life) is left as net profit?", f: "net profit ÷ earned premiums", lire: "Out of TND 100 of earned premiums, TND {v} is left at the end, after investments and tax." },
    roe: { nom: "Return on equity (ROE)", q: "How much does net profit earn for shareholders, compared with average equity including profit?", f: "net profit ÷ two-year average of (equity before profit + net profit)", lire: "TND 100 brought in or left by shareholders earned TND {v} during the year." },
  },
  p: {
    pourcent: "The calculation is right. Multiply by 100 to answer as a percentage.", signe: "The number is right, but the sign is reversed.", inverse: "You divided the other way round.",
    rapport: "You divided one year by the other. To get the change, take away 100.", arrivee: "You divided by the final year. A change is always compared with the starting point.",
    emises: "You used written premiums. You need earned premiums: the part that really covers the year.", total: "You used the premiums of the whole company, life included. You need the non-life ones.",
    sansFrais: "That is the loss ratio. The combined ratio adds expenses.", sansSinistres: "That is the expense ratio. The combined ratio adds claims.",
    cloture: "You divided by year-end investments. They changed during the year: take the average of the two dates.", ouverture: "You divided by investments at the start of the year. Take the average of the two dates.",
    sansResultat: "Very close. Each year's profit is part of equity: add it before taking the average.", capitauxCloture: "You used equity at a single date, without the profit. Add the profit, then average the two years.", capitauxResultat: "You used a single year. Average the two.",
  },
};
export const getEtudeDict = (l: Locale): EtudeDict => ({ fr, ar, en })[l];
