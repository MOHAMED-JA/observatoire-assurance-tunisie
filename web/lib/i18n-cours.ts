import type { SiteLocale } from "./format";

export interface CoursDict {
  titre: string; intro: string; francais: string; pdf: string; pdfDetail: string;
  plan: string; tous: string; avant: string; apres: string; edition: string;
}
const fr: CoursDict = {
  titre: "Cours d'assurance", intro: "Du premier contrat aux comptes de la compagnie. Pour les étudiants et les nouveaux professionnels, avec des exemples chiffrés, des simulateurs, des exercices corrigés et les textes tunisiens.",
  francais: "", pdf: "Télécharger le cours en PDF", pdfDetail: "{p} pages, {m} Mo", plan: "Commencer le chapitre 1", tous: "Tous les chapitres", avant: "Chapitre précédent", apres: "Chapitre suivant",
  edition: "Données arrêtées au {d}. Licence CC BY 4.0.",
};
const ar: CoursDict = {
  titre: "دروس في التأمين", intro: "من أول عقد إلى حسابات الشركة. للطلبة والمهنيين الجدد، مع أمثلة رقمية ومحاكيات وتمارين مصحّحة والنصوص التونسية.",
  francais: "هذه الدروس مكتوبة بالفرنسية، مع ترجمة المصطلحات التقنية إلى العربية والإنجليزية.", pdf: "تحميل الدروس بصيغة PDF", pdfDetail: "{p} صفحة، {m} ميغابايت", plan: "بدء الفصل الأول", tous: "كل الفصول", avant: "الفصل السابق", apres: "الفصل التالي",
  edition: "المعطيات محيّنة إلى {d}. رخصة CC BY 4.0.",
};
const en: CoursDict = {
  titre: "Insurance course", intro: "From the first policy to the company's accounts. For students and new professionals, with worked examples, simulators, exercises with answers and the Tunisian texts.",
  francais: "This course is written in French; technical terms are translated into Arabic and English.", pdf: "Download the course as a PDF", pdfDetail: "{p} pages, {m} MB", plan: "Start chapter 1", tous: "All chapters", avant: "Previous chapter", apres: "Next chapter",
  edition: "Data as of {d}. CC BY 4.0 licence.",
};
export const getCoursDict = (l: SiteLocale): CoursDict => ({ fr, ar, en })[l];
