import type { SiteLocale } from "./format";

export interface MotsDict { titre: string; aide: string; lire: string; fermer: string; souligner: string }
const D: Record<SiteLocale, MotsDict> = {
  fr: { titre: "Les mots de cette page ({n})", aide: "Ces mots sont soulignés en pointillé dans la page. Touchez-les pour lire leur sens.", lire: "Lire l'explication complète : {s}", fermer: "Fermer la définition", souligner: "Souligner les mots expliqués" },
  ar: { titre: "مصطلحات هذه الصفحة ({n})", aide: "هذه المصطلحات مسطّرة بنقاط في الصفحة. المسها لقراءة معناها.", lire: "الشرح الكامل، بالفرنسية: {s}", fermer: "إغلاق التعريف", souligner: "تسطير المصطلحات المشروحة" },
  en: { titre: "Terms on this page ({n})", aide: "These terms have a dotted underline on the page. Tap them to read what they mean.", lire: "Full explanation, in French: {s}", fermer: "Close the definition", souligner: "Underline explained terms" },
};
export const getMotsDict = (l: SiteLocale): MotsDict => D[l];
