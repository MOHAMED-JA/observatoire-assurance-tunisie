import type { SiteLocale } from "./format";

export interface PhotoDict { open: string; lang: string; langs: { fr: string; ar: string; en: string }; hint: string; reading: string; done: string; doubts: string; empty: string; failed: string; alt: string; remove: string; choose: string }
const DICT: Record<SiteLocale, PhotoDict> = {
  fr: {
    open: "Photo d'un document", lang: "Langue du document", langs: { fr: "Français", ar: "Arabe", en: "Anglais" }, choose: "Prendre ou choisir une photo",
    hint: "Photographiez un article ou un tableau, bien à plat et bien éclairé. La photo est lue sur votre appareil et n'est jamais envoyée. La première lecture télécharge un outil de 5 à 7 Mo.",
    reading: "Lecture de la photo : {p} %", done: "Texte lu et placé ci-dessus. Comparez-le à la photo, surtout les virgules des nombres, et corrigez-le, puis touchez « {b} ».",
    doubts: "Chiffres mal lus, à relire en premier : {l}.", empty: "Aucun texte n'a été reconnu. Essayez une photo plus nette, prise de plus près.",
    failed: "La photo n'a pas pu être lue. Vérifiez votre connexion et le format de l'image (JPEG ou PNG), puis réessayez.", alt: "Votre photo", remove: "Retirer la photo",
  },
  ar: {
    open: "صورة وثيقة", lang: "لغة الوثيقة", langs: { fr: "الفرنسية", ar: "العربية", en: "الإنجليزية" }, choose: "التقاط صورة أو اختيارها",
    hint: "صوّر مقالًا أو جدولًا بشكل مستوٍ وبإضاءة جيدة. تُقرأ الصورة على جهازك ولا تُرسل أبدًا. القراءة الأولى تنزّل أداة حجمها من 5 إلى 7 ميغابايت.",
    reading: "قراءة الصورة: {p} %", done: "تمت قراءة النص ووضعه أعلاه. قارنه بالصورة، خاصة فواصل الأرقام، وصحّحه، ثم المس «{b}».",
    doubts: "أرقام قراءتها غير مؤكدة، راجعها أولًا: {l}.", empty: "لم يُتعرَّف على أي نص. جرّب صورة أوضح ومن مسافة أقرب.",
    failed: "تعذّرت قراءة الصورة. تحقق من الاتصال ومن صيغة الصورة (JPEG أو PNG) ثم أعد المحاولة.", alt: "صورتك", remove: "إزالة الصورة",
  },
  en: {
    open: "Photo of a document", lang: "Document language", langs: { fr: "French", ar: "Arabic", en: "English" }, choose: "Take or choose a photo",
    hint: "Photograph an article or a table, flat and well lit. The photo is read on your device and never sent. The first reading downloads a 5 to 7 MB tool.",
    reading: "Reading the photo: {p}%", done: "Text read and placed above. Compare it with the photo, decimal marks above all, and correct it, then press “{b}”.",
    doubts: "Figures read with doubt, check them first: {l}.", empty: "No text was recognised. Try a sharper photo taken closer.",
    failed: "The photo could not be read. Check your connection and the image format (JPEG or PNG), then try again.", alt: "Your photo", remove: "Remove the photo",
  },
};
export const getPhotoDict = (l: SiteLocale) => DICT[l];
