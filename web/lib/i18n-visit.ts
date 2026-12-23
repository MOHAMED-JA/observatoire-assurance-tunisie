import type { SiteLocale } from "./format";

export interface VisitDict {
  since: string; publications: [string, string]; corrections: [string, string]; actualites: [string, string]; rate: string;
  crossed: string; above: string; below: string; more: string;
  title: string; intro: string; subject: string; sector: string; rates: string; indicator: string; direction: string; dirAbove: string; dirBelow: string;
  limit: string; add: string; now: string; empty: string; stateCrossed: string; stateOk: string; stateNa: string; remove: string; full: string; bad: string; off: string; local: string;
  companyCta: string; loading: string; failed: string; rule: string;
}
const DICT: Record<SiteLocale, VisitDict> = {
  fr: {
    since: "Depuis votre visite du {d}", publications: ["{n} publication", "{n} publications"], corrections: ["{n} chiffre corrigé", "{n} chiffres corrigés"],
    actualites: ["{n} actualité", "{n} actualités"], rate: "{t} : {v} (avant {a})",
    crossed: "Seuil franchi : {i}, {v}", above: "au-dessus de {l}", below: "au-dessous de {l}", more: "{n} autres seuils franchis",
    title: "Mes seuils", intro: "Fixez une limite sur un chiffre. Si une nouvelle publication la franchit, l'accueil vous le signale à votre visite suivante.",
    subject: "Compagnie ou taux", sector: "Ensemble du secteur", rates: "Taux et cours", indicator: "Indicateur", direction: "Me prévenir si la valeur passe",
    dirAbove: "au-dessus de", dirBelow: "au-dessous de", limit: "Limite ({u})", add: "Fixer ce seuil", now: "Dernière valeur publiée : {v} ({w})",
    empty: "Aucun seuil pour l'instant.", stateCrossed: "Franchi", stateOk: "Non franchi", stateNa: "Valeur non disponible", remove: "Supprimer le seuil : {n}",
    full: "{n} seuils au maximum.", bad: "Écrivez un nombre, par exemple 100 ou 7,5.", off: "Votre navigateur refuse l'enregistrement : le seuil disparaîtra en quittant la page.",
    local: "Vos seuils restent sur cet appareil. Le site ne vous envoie ni courriel ni notification.",
    companyCta: "Fixer un seuil", loading: "Chargement des derniers chiffres…", failed: "Les derniers chiffres n'ont pas pu être chargés. Rechargez la page.", rule: "{i} {dir} {l}",
  },
  ar: {
    since: "منذ زيارتك يوم {d}", publications: ["{n} منشور", "{n} منشورات"], corrections: ["{n} رقم مصحَّح", "{n} أرقام مصحَّحة"],
    actualites: ["{n} خبر", "{n} أخبار"], rate: "{t}: {v} (سابقًا {a})",
    crossed: "تم تجاوز حدّ: {i}، {v}", above: "فوق {l}", below: "تحت {l}", more: "{n} حدود أخرى متجاوَزة",
    title: "حدودي", intro: "حدّد عتبة لرقم ما. إذا تجاوزها منشور جديد، تُعلمك الصفحة الرئيسية بذلك في زيارتك التالية.",
    subject: "شركة أو نسبة", sector: "مجموع القطاع", rates: "النسب وأسعار الصرف", indicator: "المؤشر", direction: "أعلمني إذا أصبحت القيمة",
    dirAbove: "فوق", dirBelow: "تحت", limit: "الحدّ ({u})", add: "حفظ هذا الحدّ", now: "آخر قيمة منشورة: {v} ({w})",
    empty: "لا توجد حدود بعد.", stateCrossed: "تم تجاوزه", stateOk: "لم يُتجاوز", stateNa: "القيمة غير متوفرة", remove: "حذف الحدّ: {n}",
    full: "{n} حدًّا كحد أقصى.", bad: "اكتب رقمًا، مثل 100 أو 7,5.", off: "يرفض متصفحك الحفظ: سيختفي الحدّ عند مغادرة الصفحة.",
    local: "تبقى حدودك على هذا الجهاز. لا يرسل الموقع بريدًا ولا إشعارات.",
    companyCta: "تحديد حدّ", loading: "جارٍ تحميل آخر الأرقام…", failed: "تعذّر تحميل آخر الأرقام. أعد تحميل الصفحة.", rule: "{i} {dir} {l}",
  },
  en: {
    since: "Since your visit on {d}", publications: ["{n} publication", "{n} publications"], corrections: ["{n} corrected figure", "{n} corrected figures"],
    actualites: ["{n} news item", "{n} news items"], rate: "{t}: {v} (was {a})",
    crossed: "Threshold crossed: {i}, {v}", above: "above {l}", below: "below {l}", more: "{n} more thresholds crossed",
    title: "My thresholds", intro: "Set a limit on a figure. If a new publication crosses it, the home page tells you on your next visit.",
    subject: "Company or rate", sector: "Whole sector", rates: "Rates and exchange rates", indicator: "Indicator", direction: "Tell me if the value goes",
    dirAbove: "above", dirBelow: "below", limit: "Limit ({u})", add: "Set this threshold", now: "Latest published value: {v} ({w})",
    empty: "No threshold yet.", stateCrossed: "Crossed", stateOk: "Not crossed", stateNa: "Value not available", remove: "Delete the threshold: {n}",
    full: "{n} thresholds at most.", bad: "Type a number, for example 100 or 7.5.", off: "Your browser refuses storage: the threshold will disappear when you leave the page.",
    local: "Your thresholds stay on this device. The site sends no email or notification.",
    companyCta: "Set a threshold", loading: "Loading the latest figures…", failed: "The latest figures could not be loaded. Reload the page.", rule: "{i} {dir} {l}",
  },
};
export const getVisitDict = (l: SiteLocale) => DICT[l];
