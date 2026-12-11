// Textes FR/AR du lot 3 : traduction automatique, recherche vocale et lecture audio, résumés automatiques.
import type { Locale } from "./format";

const fr = {
  mt: {
    badge: "traduction automatique",
    banner: "Traduction automatique : le site n'a le texte intégral de ce document qu'en {src} (une version officielle dans l'autre langue peut exister en PDF, voir plus haut). Cette version a été produite par un modèle libre ({model}) et peut contenir des erreurs ; seul le texte officiel fait foi. Les nombres sont recopiés à l'identique du texte officiel.",
    kept: "{n} passage(s) sur {t} n'ont pas pu être traduits sans risque d'erreur sur les nombres : ils restent dans la langue d'origine, entre ⟦ ⟧.",
    official: "Lire le texte officiel",
    langs: { fr: "français", ar: "arabe" },
  },
  voice: {
    dictate: "Dicter",
    stop: "Arrêter la dictée",
    listening: "À l'écoute… parlez maintenant",
    privacy: "Dictée assurée par votre navigateur : Chrome et Edge envoient le son à leur service de reconnaissance vocale. Rien n'est envoyé à l'observatoire.",
    denied: "Micro refusé : autorisez-le dans les réglages du navigateur.",
    failed: "La dictée n'a pas fonctionné ({e}). Saisissez la question au clavier.",
  },
  listen: {
    play: "Écouter",
    pause: "Pause",
    resume: "Reprendre",
    stop: "Arrêter la lecture",
    noVoice: "Aucune voix {lang} n'est installée sur cet appareil : la lecture utilise la voix par défaut.",
    note: "Lecture par la synthèse vocale de votre appareil, sans envoi de données.",
  },
};

const ar: typeof fr = {
  mt: {
    badge: "ترجمة آلية",
    banner: "ترجمة آلية: لا يتوفّر في الموقع النص الكامل لهذه الوثيقة إلا باللغة {src} (قد توجد نسخة رسمية باللغة الأخرى في ملف PDF، انظر أعلاه). أُنتجت هذه النسخة بنموذج مفتوح ({model}) وقد تتضمن أخطاء؛ ولا يُعتدّ إلا بالنص الرسمي. الأرقام منقولة كما هي من النص الرسمي.",
    kept: "تعذّرت ترجمة {n} مقطع(ا) من أصل {t} دون خطر الخطأ في الأرقام: بقيت بلغتها الأصلية بين ⟦ ⟧.",
    official: "قراءة النص الرسمي",
    langs: { fr: "الفرنسية", ar: "العربية" },
  },
  voice: {
    dictate: "إملاء صوتي",
    stop: "إيقاف الإملاء",
    listening: "جارٍ الاستماع… تحدّث الآن",
    privacy: "يتولّى متصفحك الإملاء الصوتي: يرسل Chrome وEdge الصوت إلى خدمة التعرّف على الكلام الخاصة بهما. لا يُرسل أي شيء إلى المرصد.",
    denied: "تم رفض الميكروفون: اسمح به في إعدادات المتصفح.",
    failed: "تعذّر الإملاء ({e}). اكتب السؤال بلوحة المفاتيح.",
  },
  listen: {
    play: "استماع",
    pause: "إيقاف مؤقت",
    resume: "استئناف",
    stop: "إيقاف القراءة",
    noVoice: "لا يوجد صوت باللغة {lang} مثبّت على هذا الجهاز: تستعمل القراءة الصوت الافتراضي.",
    note: "قراءة بالتركيب الصوتي لجهازك، دون إرسال أي معطيات.",
  },
};

export function getLot3Dict(locale: Locale) {
  return locale === "ar" ? ar : fr;
}
