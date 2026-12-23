import type { SiteLocale } from "./format";
import type { PressFilter } from "./press";

export interface PressDict {
  title: string; intro: string; filter: string; filters: Record<PressFilter, string>;
  headline: string; isNew: string; notice: string; read: string; newTab: string; empty: string; all: string; credit: string; org: Record<string, string>;
}
const DICT: Record<SiteLocale, PressDict> = {
  fr: {
    title: "Actualités du secteur",
    intro: "Les nouvelles publiées par la Fédération tunisienne des sociétés d'assurances (FTUSA) et le Comité général des assurances (CGA), relevées deux fois par jour sur leurs sites.",
    filter: "Afficher", filters: { tout: "Tout", ftusa: "FTUSA", cga: "CGA", avis: "Avis et consultations" },
    headline: "À la une", isNew: "Nouveau", notice: "Avis", read: "Lire l'article sur {s}", newTab: "(nouvel onglet)", empty: "Aucune actualité pour ce choix.",
    all: "Toutes les actualités",
    credit: "Titres, extraits et photos : FTUSA et CGA, qui en gardent les droits. L'article complet se lit sur leur site.",
    org: { FTUSA: "FTUSA", CGA: "CGA" },
  },
  ar: {
    title: "أخبار القطاع",
    intro: "الأخبار التي تنشرها الجامعة التونسية لشركات التأمين والهيئة العامة للتأمين، تُجمع من موقعيهما مرتين في اليوم.",
    filter: "عرض", filters: { tout: "الكل", ftusa: "الجامعة", cga: "الهيئة العامة للتأمين", avis: "إعلانات واستشارات" },
    headline: "الخبر الأبرز", isNew: "جديد", notice: "إعلان", read: "اقرأ المقال على {s}", newTab: "(علامة تبويب جديدة)", empty: "لا توجد أخبار لهذا الاختيار.",
    all: "كل الأخبار",
    credit: "العناوين والمقتطفات والصور: الجامعة التونسية لشركات التأمين والهيئة العامة للتأمين، وتبقى حقوقها محفوظة لهما. يُقرأ المقال كاملًا على موقعيهما.",
    org: { FTUSA: "الجامعة التونسية لشركات التأمين", CGA: "الهيئة العامة للتأمين" },
  },
  en: {
    title: "Sector news",
    intro: "News published by the Tunisian Federation of Insurance Companies (FTUSA) and the General Insurance Committee (CGA), collected twice a day from their websites. Titles stay in the language they were published in.",
    filter: "Show", filters: { tout: "All", ftusa: "FTUSA", cga: "CGA", avis: "Notices and tenders" },
    headline: "Top story", isNew: "New", notice: "Notice", read: "Read the article on {s}", newTab: "(new tab)", empty: "No news for this choice.",
    all: "All news",
    credit: "Titles, excerpts and photos: FTUSA and CGA, who keep all rights. The full article is on their website.",
    org: { FTUSA: "FTUSA", CGA: "CGA" },
  },
};
export const getPressDict = (locale: SiteLocale) => DICT[locale];
