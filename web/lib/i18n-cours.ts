import type { SiteLocale } from "./format";

export interface CoursDict {
  titre: string; intro: string; francais: string; pdf: string; pdfDetail: string;
  chercher: string; exemple: string; essayer: string; resultats: string; unResultat: string; proches: string; aucun: string; suite: string; pagePdf: string; echec: string; chapitre: string; effacer: string;
  plan: string; tous: string; avant: string; apres: string; edition: string;
}
const fr: CoursDict = {
  titre: "Cours d'assurance", intro: "Du premier contrat aux comptes de la compagnie. Pour les étudiants et les nouveaux professionnels, avec des exemples chiffrés, des simulateurs, des exercices corrigés et les textes tunisiens.",
  chercher: "Chercher un mot dans le cours", exemple: "Par exemple : prime TTC, arriérés, franchise", essayer: "Souvent cherché", resultats: "{n} sections trouvées", unResultat: "1 section trouvée",
  proches: "Aucune section ne contient tous ces mots. Voici les plus proches.", aucun: "Aucun résultat. Essayez un seul mot, ou un mot plus court.", suite: "Afficher plus de résultats", pagePdf: "PDF, page {p}", echec: "La recherche n'a pas pu se charger. Vérifiez la connexion et réessayez.", chapitre: "Chapitre {n}", effacer: "Effacer la recherche",
  francais: "", pdf: "Télécharger le cours en PDF", pdfDetail: "{p} pages, {m} Mo", plan: "Commencer le chapitre 1", tous: "Tous les chapitres", avant: "Chapitre précédent", apres: "Chapitre suivant",
  edition: "Données arrêtées au {d}. Licence CC BY 4.0.",
};
const ar: CoursDict = {
  titre: "دروس في التأمين", intro: "من أول عقد إلى حسابات الشركة. للطلبة والمهنيين الجدد، مع أمثلة رقمية ومحاكيات وتمارين مصحّحة والنصوص التونسية.",
  chercher: "ابحث عن كلمة في الدروس", exemple: "مثلا: القسط الصافي، prime TTC، franchise", essayer: "الأكثر بحثا", resultats: "عدد الأقسام المطابقة: {n}", unResultat: "قسم واحد مطابق",
  proches: "لا يوجد قسم يتضمن كل هذه الكلمات. إليك الأقرب.", aucun: "لا توجد نتائج. جرّب كلمة واحدة أو كلمة أقصر.", suite: "عرض المزيد من النتائج", pagePdf: "PDF، الصفحة {p}", echec: "تعذّر تحميل البحث. تحقّق من الاتصال ثم أعد المحاولة.", chapitre: "الفصل {n}", effacer: "مسح البحث",
  francais: "هذه الدروس مكتوبة بالفرنسية، مع ترجمة المصطلحات التقنية إلى العربية والإنجليزية.", pdf: "تحميل الدروس بصيغة PDF", pdfDetail: "{p} صفحة، {m} ميغابايت", plan: "بدء الفصل الأول", tous: "كل الفصول", avant: "الفصل السابق", apres: "الفصل التالي",
  edition: "المعطيات محيّنة إلى {d}. رخصة CC BY 4.0.",
};
const en: CoursDict = {
  titre: "Insurance course", intro: "From the first policy to the company's accounts. For students and new professionals, with worked examples, simulators, exercises with answers and the Tunisian texts.",
  chercher: "Search the course", exemple: "For example: net premium, arriérés, deductible", essayer: "Often searched", resultats: "{n} sections found", unResultat: "1 section found",
  proches: "No section contains all these words. Here are the closest ones.", aucun: "No results. Try a single word, or a shorter one.", suite: "Show more results", pagePdf: "PDF, page {p}", echec: "Search could not load. Check your connection and try again.", chapitre: "Chapter {n}", effacer: "Clear the search",
  francais: "This course is written in French; technical terms are translated into Arabic and English.", pdf: "Download the course as a PDF", pdfDetail: "{p} pages, {m} MB", plan: "Start chapter 1", tous: "All chapters", avant: "Previous chapter", apres: "Next chapter",
  edition: "Data as of {d}. CC BY 4.0 licence.",
};
export const getCoursDict = (l: SiteLocale): CoursDict => ({ fr, ar, en })[l];
