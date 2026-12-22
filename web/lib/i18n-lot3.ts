// Textes FR/AR du lot 3 : traduction automatique, recherche vocale et lecture audio, résumés automatiques.
import type { SiteLocale } from "./format";

const fr = {
  mt: {
    badge: "traduction automatique",
    banner: "Traduction automatique : le site n'a le texte intégral de ce document qu'en {src} (une version officielle dans l'autre langue peut exister en PDF, voir plus haut). Cette version a été produite par un modèle libre ({model}) et peut contenir des erreurs ; seul le texte officiel fait foi. Les nombres sont recopiés à l'identique du texte officiel.",
    kept: "{n} passage(s) sur {t} n'ont pas pu être traduits sans risque d'erreur sur les nombres : ils restent dans la langue d'origine, entre ⟦ ⟧.",
    official: "Lire le texte officiel",
    langs: { fr: "français", ar: "arabe", en: "anglais" },
  },
  voice: {
    dictate: "Dicter",
    stop: "Arrêter la dictée",
    listening: "À l'écoute… parlez maintenant",
    privacy: "Dictée assurée par votre navigateur : Chrome et Edge envoient le son à leur service de reconnaissance vocale. Rien n'est envoyé à l'observatoire.",
    denied: "Micro refusé : autorisez-le dans les réglages du navigateur.",
    failed: "La dictée n'a pas fonctionné ({e}). Saisissez la question au clavier.",
  },
  sum: {
    title: "Résumé par le sens",
    hint: "Phrases recopiées telles quelles du document, choisies par un petit modèle libre ({model}) : celles qui résument le mieux l'ensemble (pour les rapports, l'activité du secteur). Rien n'est reformulé ; l'extraction du PDF peut couper ou mêler des phrases.",
    page: "p. {p}",
    toneTitle: "Tonalité des rapports annuels",
    toneHint: "Chaque phrase lisible est classée positive, neutre ou négative par un modèle libre ({model}) ; l'indice va de −100 (tout négatif) à +100 (tout positif). Estimation automatique et indicative, non officielle : un rapport factuel reste proche de 0.",
    tone: "Tonalité : {i}",
    toneClass: { pos: "plutôt positive", neu: "neutre", neg: "plutôt négative" } as Record<string, string>,
    toneCounts: "{n} phrases : {p} positives, {g} négatives",
    examplesPos: "Phrases les plus positives",
    examplesNeg: "Phrases les plus négatives",
    regTitle: "Résumé automatique",
    regHint: "Quatre phrases recopiées du texte, choisies par un modèle libre ({model}) parce qu'elles en résument le mieux l'ensemble. Ce n'est pas un résumé officiel : lisez le texte.",
    goTo: "aller au passage",
    series: { cga: "Rapports du CGA", ftusa: "Rapports de la FTUSA" },
    year: "Exercice", index: "Indice",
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
    langs: { fr: "الفرنسية", ar: "العربية", en: "الإنجليزية" },
  },
  voice: {
    dictate: "إملاء صوتي",
    stop: "إيقاف الإملاء",
    listening: "جارٍ الاستماع… تحدّث الآن",
    privacy: "يتولّى متصفحك الإملاء الصوتي: يرسل Chrome وEdge الصوت إلى خدمة التعرّف على الكلام الخاصة بهما. لا يُرسل أي شيء إلى المرصد.",
    denied: "تم رفض الميكروفون: اسمح به في إعدادات المتصفح.",
    failed: "تعذّر الإملاء ({e}). اكتب السؤال بلوحة المفاتيح.",
  },
  sum: {
    title: "ملخّص حسب المعنى",
    hint: "جمل منقولة كما هي من الوثيقة، اختارها نموذج مفتوح صغير ({model}): الجمل التي تلخّص المجموع أفضل تلخيص (وبالنسبة إلى التقارير: نشاط القطاع). لا شيء أُعيدت صياغته؛ وقد يقطع استخراج ملف PDF بعض الجمل أو يخلطها.",
    page: "ص. {p}",
    toneTitle: "نبرة التقارير السنوية",
    toneHint: "يصنّف نموذج مفتوح ({model}) كل جملة مقروءة إلى إيجابية أو محايدة أو سلبية؛ ويتراوح المؤشر من −100 (سلبي كليًا) إلى +100 (إيجابي كليًا). تقدير آلي وإرشادي وغير رسمي: يبقى التقرير الوصفي قريبًا من 0.",
    tone: "النبرة: {i}",
    toneClass: { pos: "إيجابية نسبيًا", neu: "محايدة", neg: "سلبية نسبيًا" } as Record<string, string>,
    toneCounts: "{n} جملة: {p} إيجابية، {g} سلبية",
    examplesPos: "الجمل الأكثر إيجابية",
    examplesNeg: "الجمل الأكثر سلبية",
    regTitle: "ملخّص آلي",
    regHint: "أربع جمل منقولة من النص، اختارها نموذج مفتوح ({model}) لأنها تلخّص مجموعه أفضل تلخيص. ليس ملخّصًا رسميًا: اقرأ النص.",
    goTo: "الانتقال إلى المقطع",
    series: { cga: "تقارير الهيئة العامة للتأمين", ftusa: "تقارير الجامعة التونسية لشركات التأمين" },
    year: "السنة المحاسبية", index: "المؤشر",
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

const en: typeof fr = {
  mt: {
    badge: "machine translation",
    banner: "Machine translation: the site only has the full text of this document in {src} (an official version in the other language may exist as a PDF, see above). This version was produced by a free model ({model}) and may contain errors; only the official text is authentic. Numbers are copied exactly from the official text.",
    kept: "{n} passage(s) out of {t} could not be translated without risk of error on the numbers: they stay in the original language, between ⟦ ⟧.",
    official: "Read the official text",
    langs: { fr: "French", ar: "Arabic", en: "English" },
  },
  sum: {
    title: "Summary by meaning",
    hint: "Sentences copied word for word from the document, in its language, chosen by a small free model ({model}): those that best sum up the whole (for the reports, the activity of the sector). Nothing is reworded; PDF extraction may cut or mix sentences.",
    page: "p. {p}",
    toneTitle: "Tone of the annual reports",
    toneHint: "Each readable sentence is classed as positive, neutral or negative by a free model ({model}); the index runs from −100 (all negative) to +100 (all positive). Automatic, indicative and unofficial estimate: a factual report stays close to 0.",
    tone: "Tone: {i}",
    toneClass: { pos: "rather positive", neu: "neutral", neg: "rather negative" },
    toneCounts: "{n} sentences: {p} positive, {g} negative",
    examplesPos: "Most positive sentences",
    examplesNeg: "Most negative sentences",
    regTitle: "Automatic summary",
    regHint: "Four sentences copied from the text, chosen by a free model ({model}) because they best sum it up. This is not an official summary: read the text.",
    goTo: "go to the passage",
    series: { cga: "CGA reports", ftusa: "FTUSA reports" },
    year: "Year", index: "Index",
  },
  voice: {
    dictate: "Dictate",
    stop: "Stop dictation",
    listening: "Listening… speak now",
    privacy: "Dictation is provided by your browser: Chrome and Edge send the sound to their speech recognition service. Nothing is sent to the observatory.",
    denied: "Microphone refused: allow it in the browser settings.",
    failed: "Dictation did not work ({e}). Please type instead.",
  },
  listen: {
    play: "Listen",
    pause: "Pause",
    resume: "Resume",
    stop: "Stop reading",
    noVoice: "No {lang} voice is installed on this device: the default voice is used.",
    note: "Read by your device's speech synthesis, without sending any data.",
  },
};

export function getLot3Dict(locale: SiteLocale): typeof fr {
  return locale === "en" ? en : locale === "ar" ? ar : fr;
}
