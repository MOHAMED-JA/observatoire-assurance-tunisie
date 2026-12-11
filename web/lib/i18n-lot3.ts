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
};

const ar: typeof fr = {
  mt: {
    badge: "ترجمة آلية",
    banner: "ترجمة آلية: لا يتوفّر في الموقع النص الكامل لهذه الوثيقة إلا باللغة {src} (قد توجد نسخة رسمية باللغة الأخرى في ملف PDF، انظر أعلاه). أُنتجت هذه النسخة بنموذج مفتوح ({model}) وقد تتضمن أخطاء؛ ولا يُعتدّ إلا بالنص الرسمي. الأرقام منقولة كما هي من النص الرسمي.",
    kept: "تعذّرت ترجمة {n} مقطع(ا) من أصل {t} دون خطر الخطأ في الأرقام: بقيت بلغتها الأصلية بين ⟦ ⟧.",
    official: "قراءة النص الرسمي",
    langs: { fr: "الفرنسية", ar: "العربية" },
  },
};

export function getLot3Dict(locale: Locale) {
  return locale === "ar" ? ar : fr;
}
