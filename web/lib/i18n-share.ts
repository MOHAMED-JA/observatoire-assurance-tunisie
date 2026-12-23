import type { SiteLocale } from "./format";

export interface ShareDict {
  close: string; qr: string; qrTitle: string; qrIntro: string; qrAlt: string; qrDownload: string; qrLong: string;
  card: string; cardOf: string; cardIntro: string; cardAlt: string; cardShare: string; cardDownload: string; failed: string; source: string;
}
const DICT: Record<SiteLocale, ShareDict> = {
  fr: {
    close: "Fermer", qr: "QR code de cette vue", qrTitle: "QR code de cette vue", qrIntro: "À scanner avec un téléphone, ou à coller dans un document : il ouvre cette page avec les choix affichés.",
    qrAlt: "QR code menant à {u}", qrDownload: "Télécharger l'image", qrLong: "Cette adresse est trop longue pour un QR code.",
    card: "Carte à partager", cardOf: "Carte à partager : {n}", cardIntro: "Une image avec le chiffre, sa date et sa source.", cardAlt: "Carte : {n}, {v}. Source : {s}.",
    cardShare: "Partager l'image", cardDownload: "Télécharger l'image", failed: "L'image n'a pas pu être créée par ce navigateur.", source: "Source : {s}",
  },
  ar: {
    close: "إغلاق", qr: "رمز QR لهذا العرض", qrTitle: "رمز QR لهذا العرض", qrIntro: "امسحه بالهاتف أو ألصقه في وثيقة: يفتح هذه الصفحة بالاختيارات المعروضة.",
    qrAlt: "رمز QR يؤدي إلى {u}", qrDownload: "تنزيل الصورة", qrLong: "هذا العنوان أطول من أن يُكتب في رمز QR.",
    card: "بطاقة للمشاركة", cardOf: "بطاقة للمشاركة: {n}", cardIntro: "صورة تضم الرقم وتاريخه ومصدره.", cardAlt: "بطاقة: {n}، {v}. المصدر: {s}.",
    cardShare: "مشاركة الصورة", cardDownload: "تنزيل الصورة", failed: "تعذّر على هذا المتصفح إنشاء الصورة.", source: "المصدر: {s}",
  },
  en: {
    close: "Close", qr: "QR code for this view", qrTitle: "QR code for this view", qrIntro: "Scan it with a phone or paste it into a document: it opens this page with the choices shown.",
    qrAlt: "QR code leading to {u}", qrDownload: "Download the image", qrLong: "This address is too long for a QR code.",
    card: "Card to share", cardOf: "Card to share: {n}", cardIntro: "An image with the figure, its date and its source.", cardAlt: "Card: {n}, {v}. Source: {s}.",
    cardShare: "Share the image", cardDownload: "Download the image", failed: "This browser could not create the image.", source: "Source: {s}",
  },
};
export const getShareDict = (l: SiteLocale) => DICT[l];
