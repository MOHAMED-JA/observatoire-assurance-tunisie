import type { SiteLocale } from "./format";
import type { PressFilter } from "./press";

export interface PressDict {
  title: string; intro: string; filter: string; filters: Record<PressFilter, string>;
  headline: string; isNew: string; notice: string; read: string; newTab: string; empty: string; all: string; credit: string; photo: string; by: string; readDoc: string; original: string; org: Record<string, string>;
}
const DICT: Record<SiteLocale, PressDict> = {
  fr: {
    title: "Actualités du secteur",
    intro: "Les nouvelles publiées par la Fédération tunisienne des sociétés d'assurances (FTUSA) et le Comité général des assurances (CGA), relevées deux fois par jour sur leurs sites, les communiqués des compagnies publiés par le Conseil du marché financier (CMF), et les distinctions et publications des compagnies, courtiers et cabinets.",
    filter: "Afficher", filters: { tout: "Tout", ftusa: "FTUSA", cga: "CGA", societes: "Compagnies, courtiers et cabinets", avis: "Avis et consultations" },
    headline: "À la une", isNew: "Nouveau", notice: "Avis", read: "Lire l'article sur {s}", newTab: "(nouvel onglet)", empty: "Aucune actualité pour ce choix.",
    all: "Toutes les actualités",
    photo: "Photo de la cérémonie : {s}",
    by: "Auteur : ", readDoc: "Lire le document complet (PDF, {n} pages)", original: "Document original de l'éditeur",
    credit: "Titres, extraits et photos : FTUSA, CGA, compagnies, courtiers et cabinets cités, qui en gardent les droits. L'article complet se lit sur leur site ; un document n'est publié ici en entier qu'avec l'autorisation de son auteur.",
    org: { FTUSA: "FTUSA", CGA: "CGA" },
  },
  ar: {
    title: "أخبار القطاع",
    intro: "الأخبار التي تنشرها الجامعة التونسية لشركات التأمين والهيئة العامة للتأمين، تُجمع من موقعيهما مرتين في اليوم، وبلاغات الشركات المنشورة لدى هيئة السوق المالية، مع جوائز الشركات والوسطاء ومكاتب الاستشارة ومنشوراتهم.",
    filter: "عرض", filters: { tout: "الكل", ftusa: "الجامعة", cga: "الهيئة العامة للتأمين", societes: "الشركات والوسطاء والمكاتب", avis: "إعلانات واستشارات" },
    headline: "الخبر الأبرز", isNew: "جديد", notice: "إعلان", read: "اقرأ المقال على {s}", newTab: "(علامة تبويب جديدة)", empty: "لا توجد أخبار لهذا الاختيار.",
    all: "كل الأخبار",
    photo: "صورة الحفل: {s}",
    by: "المؤلف: ", readDoc: "اقرأ الوثيقة كاملة (PDF، {n} صفحات)", original: "الوثيقة الأصلية لدى الناشر",
    credit: "العناوين والمقتطفات والصور: الجامعة التونسية لشركات التأمين والهيئة العامة للتأمين والشركات والوسطاء والمكاتب المذكورون، وتبقى حقوقها محفوظة لهم. يُقرأ المقال كاملًا على مواقعهم، ولا تُنشر هنا وثيقة كاملة إلا بإذن من مؤلفها.",
    org: { FTUSA: "الجامعة التونسية لشركات التأمين", CGA: "الهيئة العامة للتأمين" },
  },
  en: {
    title: "Sector news",
    intro: "News published by the Tunisian Federation of Insurance Companies (FTUSA) and the General Insurance Committee (CGA), collected twice a day from their websites, announcements by insurers published by the Financial Market Council (CMF), plus awards and publications from insurers, brokers and consultancies. Titles stay in the language they were published in.",
    filter: "Show", filters: { tout: "All", ftusa: "FTUSA", cga: "CGA", societes: "Insurers, brokers and consultancies", avis: "Notices and tenders" },
    headline: "Top story", isNew: "New", notice: "Notice", read: "Read the article on {s}", newTab: "(new tab)", empty: "No news for this choice.",
    all: "All news",
    photo: "Photo of the ceremony: {s}",
    by: "Author: ", readDoc: "Read the full document (PDF, {n} pages)", original: "Publisher's original document",
    credit: "Titles, excerpts and photos: FTUSA, CGA and the insurers, brokers and consultancies named, who keep all rights. The full article is on their website; a document is published here in full only with its author's permission.",
    org: { FTUSA: "FTUSA", CGA: "CGA" },
  },
};
export const getPressDict = (locale: SiteLocale) => DICT[locale];
