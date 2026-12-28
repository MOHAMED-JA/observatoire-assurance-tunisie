import type { SiteLocale } from "./format";

export interface CoursDict {
  titre: string; intro: string; francais: string; pdf: string; pdfDetail: string;
  chercher: string; exemple: string; essayer: string; resultats: string; unResultat: string; proches: string; aucun: string; suite: string; pagePdf: string; echec: string; chapitre: string; effacer: string;
  plan: string; tous: string; avant: string; apres: string; edition: string;
  questions: string; questionsIntro: string; questionsLien: string; questionsChercher: string; questionsExemple: string; questionsTrouvees: string; questionsAucune: string; questionsVoirChapitres: string; reponses: string; toutesQuestions: string;
}
const fr: CoursDict = {
  titre: "Le Grand Livre de l'Assurance", intro: "Tout le métier, avec les textes et les chiffres de la Tunisie. Du premier contrat aux comptes de la compagnie. Pour les étudiants et les nouveaux professionnels, avec des exemples chiffrés, des simulateurs, des exercices corrigés et un examen final.",
  chercher: "Chercher un mot dans le Grand Livre", exemple: "Par exemple : prime TTC, arriérés, franchise", essayer: "Souvent cherché", resultats: "{n} sections trouvées", unResultat: "1 section trouvée",
  proches: "Aucune section ne contient tous ces mots. Voici les plus proches.", aucun: "Aucun résultat. Essayez un seul mot, ou un mot plus court.", suite: "Afficher plus de résultats", pagePdf: "PDF, page {p}", echec: "La recherche n'a pas pu se charger. Vérifiez la connexion et réessayez.", chapitre: "Chapitre {n}", effacer: "Effacer la recherche",
  francais: "", pdf: "Télécharger le Grand Livre en PDF", pdfDetail: "{p} pages, {m} Mo", plan: "Commencer le chapitre 1", tous: "Tous les chapitres", avant: "Chapitre précédent", apres: "Chapitre suivant",
  edition: "Données arrêtées au {d}. Licence CC BY 4.0.",
  questions: "Questions-réponses", questionsIntro: "{n} questions que l'on se pose vraiment, avec une réponse courte. Le lien mène à la page du livre qui l'explique.", questionsLien: "{n} questions-réponses", questionsChercher: "Posez votre question", questionsExemple: "Exemple : voiture volée", questionsTrouvees: "Réponses trouvées : {n}", questionsAucune: "Aucune question ne correspond. Essayez un mot plus simple, ou cherchez dans tout le livre.", questionsVoirChapitres: "Chercher dans tout le livre", reponses: "Réponses directes", toutesQuestions: "Toutes les questions-réponses",
};
const ar: CoursDict = {
  titre: "الكتاب الكبير للتأمين", intro: "المهنة كاملة، بالنصوص والأرقام التونسية. من أول عقد إلى حسابات الشركة. للطلبة والمهنيين الجدد، مع أمثلة رقمية ومحاكيات وتمارين مصحّحة وامتحان نهائي.",
  chercher: "ابحث عن كلمة في الكتاب", exemple: "مثلا: القسط الصافي، prime TTC، franchise", essayer: "الأكثر بحثا", resultats: "عدد الأقسام المطابقة: {n}", unResultat: "قسم واحد مطابق",
  proches: "لا يوجد قسم يتضمن كل هذه الكلمات. إليك الأقرب.", aucun: "لا توجد نتائج. جرّب كلمة واحدة أو كلمة أقصر.", suite: "عرض المزيد من النتائج", pagePdf: "PDF، الصفحة {p}", echec: "تعذّر تحميل البحث. تحقّق من الاتصال ثم أعد المحاولة.", chapitre: "الفصل {n}", effacer: "مسح البحث",
  francais: "هذا الكتاب مكتوب بالفرنسية، مع ترجمة المصطلحات التقنية إلى العربية والإنجليزية.", pdf: "تحميل الكتاب بصيغة PDF", pdfDetail: "{p} صفحة، {m} ميغابايت", plan: "بدء الفصل الأول", tous: "كل الفصول", avant: "الفصل السابق", apres: "الفصل التالي",
  edition: "المعطيات محيّنة إلى {d}. رخصة CC BY 4.0.",
  questions: "أسئلة وأجوبة", questionsIntro: "{n} سؤالا نطرحها فعلا، مع جواب قصير. يقودك الرابط إلى صفحة الكتاب التي تشرحه.", questionsLien: "{n} سؤالا وجوابا", questionsChercher: "اطرح سؤالك بالفرنسية", questionsExemple: "مثلا: voiture volée", questionsTrouvees: "عدد الأجوبة: {n}", questionsAucune: "لا يوجد سؤال مطابق. جرّب كلمة أبسط، أو ابحث في الكتاب كله.", questionsVoirChapitres: "البحث في الكتاب كله", reponses: "أجوبة مباشرة", toutesQuestions: "كل الأسئلة والأجوبة",
};
const en: CoursDict = {
  titre: "The Great Book of Insurance", intro: "The whole profession, with the texts and figures of Tunisia. From the first policy to the company's accounts. For students and new professionals, with worked examples, simulators, exercises with answers and a final exam.",
  chercher: "Search the Great Book", exemple: "For example: net premium, arriérés, deductible", essayer: "Often searched", resultats: "{n} sections found", unResultat: "1 section found",
  proches: "No section contains all these words. Here are the closest ones.", aucun: "No results. Try a single word, or a shorter one.", suite: "Show more results", pagePdf: "PDF, page {p}", echec: "Search could not load. Check your connection and try again.", chapitre: "Chapter {n}", effacer: "Clear the search",
  francais: "This book is written in French; technical terms are translated into Arabic and English.", pdf: "Download the Great Book as a PDF", pdfDetail: "{p} pages, {m} MB", plan: "Start chapter 1", tous: "All chapters", avant: "Previous chapter", apres: "Next chapter",
  edition: "Data as of {d}. CC BY 4.0 licence.",
  questions: "Questions and answers", questionsIntro: "{n} questions people really ask, each with a short answer. The link opens the page of the book that explains it.", questionsLien: "{n} questions and answers", questionsChercher: "Ask your question in French", questionsExemple: "For example: voiture volée", questionsTrouvees: "Answers found: {n}", questionsAucune: "No question matches. Try a simpler word, or search the whole book.", questionsVoirChapitres: "Search the whole book", reponses: "Direct answers", toutesQuestions: "All questions and answers",
};
export const getCoursDict = (l: SiteLocale): CoursDict => ({ fr, ar, en })[l];
