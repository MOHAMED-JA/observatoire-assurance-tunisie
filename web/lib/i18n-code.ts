// Textes de la page « Code des assurances : l'essentiel ».
import type { ProvisionTheme } from "./code-provisions";
import type { SiteLocale } from "./format";

const fr = {
  title: "Code des assurances : l'essentiel",
  intro: "Les articles les plus utiles aux assurés et aux professionnels, expliqués simplement. Chaque fiche cite le texte officiel et mène à l'article.",
  shareDescription: "Les articles essentiels du code des assurances tunisien expliqués simplement : délais, résiliation, indemnisation, auto, vie, takaful.",
  link: "Code des assurances : l'essentiel",
  linkSub: "Les articles à connaître, expliqués simplement, et tous les délais dans un tableau.",
  notice: "Ces explications résument le texte, elles ne le remplacent pas et ne sont pas un avis juridique. Seul le texte publié au Journal officiel fait foi.",
  versions: "Versions publiées par le CGA et utilisées ici : {fr} en français, {ar} en arabe. Un texte plus récent a pu modifier un article.",
  toc: "Thèmes",
  delays: "Les délais à connaître",
  delaysSub: "Tous les délais cités dans les fiches ci-dessous.",
  colWhat: "Situation", colDelay: "Délai", colArticle: "Article",
  article: "Article {n}",
  read: "Lire l'article {n}",
  pdf: "PDF officiel",
  full: "Lire tout le code",
  unavailable: "non disponible",
  lf2025: "Changement depuis le 1er janvier 2025 : la loi de finances 2025 a remplacé le Fonds de garantie des victimes par un compte du Trésor, « compte de garantie des victimes des accidents de la circulation », et abrogé les articles 172 et 174 à 176. L'article 173 reste applicable jusqu'à la publication du décret prévu par cette loi.",
  lf2025Link: "Lire l'article 18 de la loi de finances 2025 (en arabe)",
  related: "À lire aussi, hors du code",
  relatedOpen: "Ouvrir le texte",
  themes: {
    souscrire: "Souscrire un contrat", payer: "Payer, modifier, résilier", sinistre: "Déclarer un sinistre", indemnite: "Être indemnisé",
    litige: "En cas de litige", vie: "Assurance vie et assurance de groupe", auto: "Assurance automobile", construction: "Construction",
    acteurs: "Intermédiaires, sociétés et contrôle", takaful: "Assurance takaful",
  } as Record<ProvisionTheme, string>,
};

const ar: typeof fr = {
  title: "مجلة التأمين: الأساسي",
  intro: "أكثر الفصول فائدة للمؤمَّن لهم وللمهنيين، مشروحة ببساطة. كل بطاقة تنقل مقتطفا من النص الرسمي وتحيل إلى الفصل.",
  shareDescription: "الفصول الأساسية من مجلة التأمين التونسية مشروحة ببساطة: الآجال، الفسخ، التعويض، السيارات، الحياة، التكافل.",
  link: "مجلة التأمين: الأساسي",
  linkSub: "الفصول التي يجب معرفتها، مشروحة ببساطة، وكل الآجال في جدول.",
  notice: "هذه الشروح تلخص النص ولا تعوّضه، وليست استشارة قانونية. والنص المنشور بالرائد الرسمي هو وحده المعتمد.",
  versions: "النسختان المنشورتان من الهيئة العامة للتأمين والمستعملتان هنا: {fr} بالفرنسية و{ar} بالعربية. وقد يكون نص أحدث نقّح أحد الفصول.",
  toc: "المحاور",
  delays: "الآجال التي يجب معرفتها",
  delaysSub: "كل الآجال المذكورة في البطاقات أدناه.",
  colWhat: "الحالة", colDelay: "الأجل", colArticle: "الفصل",
  article: "الفصل {n}",
  read: "قراءة الفصل {n}",
  pdf: "ملف PDF الرسمي",
  full: "قراءة المجلة كاملة",
  unavailable: "غير متوفر",
  lf2025: "تغيير منذ 1 جانفي 2025: عوّض قانون المالية لسنة 2025 صندوق ضمان ضحايا حوادث المرور بحساب في الخزينة يسمى «حساب ضمان ضحايا حوادث المرور»، وألغى الفصول 172 ومن 174 إلى 176. ويبقى الفصل 173 ساري المفعول إلى حين صدور الأمر المنصوص عليه بهذا القانون.",
  lf2025Link: "قراءة الفصل 18 من قانون المالية لسنة 2025",
  related: "للمزيد، خارج المجلة",
  relatedOpen: "فتح النص",
  themes: {
    souscrire: "اكتتاب العقد", payer: "الدفع والتغيير والفسخ", sinistre: "التصريح بحادث", indemnite: "الحصول على التعويض",
    litige: "عند النزاع", vie: "التأمين على الحياة والتأمين الجماعي", auto: "تأمين السيارات", construction: "البناء",
    acteurs: "الوسطاء والمؤسسات والرقابة", takaful: "التأمين التكافلي",
  },
};

const en: typeof fr = {
  title: "Insurance code: the essentials",
  intro: "The articles most useful to policyholders and professionals, explained simply. Each card quotes the official text and links to the article.",
  shareDescription: "The essential articles of the Tunisian insurance code explained simply: time limits, termination, compensation, motor, life, takaful.",
  link: "Insurance code: the essentials",
  linkSub: "The articles to know, explained simply, and all the time limits in one table.",
  notice: "These explanations sum up the text; they do not replace it and are not legal advice. They are not an official translation. Only the text published in the Official Gazette is authentic.",
  versions: "Versions published by the CGA and used here: {fr} in French, {ar} in Arabic. A more recent text may have amended an article.",
  toc: "Topics",
  delays: "Time limits to know",
  delaysSub: "All the time limits quoted in the cards below.",
  colWhat: "Situation", colDelay: "Time limit", colArticle: "Article",
  article: "Article {n}",
  read: "Read article {n}",
  pdf: "Official PDF",
  full: "Read the whole code",
  unavailable: "not available",
  lf2025: "Change since 1 January 2025: the 2025 finance law replaced the Victims' Guarantee Fund with a Treasury account, the “guarantee account for victims of road accidents”, and repealed articles 172 and 174 to 176. Article 173 still applies until the decree provided for by that law is published.",
  lf2025Link: "Read article 18 of the 2025 finance law (in Arabic)",
  related: "Also worth reading, outside the code",
  relatedOpen: "Open the text",
  themes: {
    souscrire: "Taking out a contract", payer: "Paying, changing, terminating", sinistre: "Reporting a loss", indemnite: "Being compensated",
    litige: "In case of dispute", vie: "Life and group insurance", auto: "Motor insurance", construction: "Construction",
    acteurs: "Intermediaries, companies and supervision", takaful: "Takaful insurance",
  },
};

export function getCodeDict(locale: SiteLocale): typeof fr {
  return locale === "en" ? en : locale === "ar" ? ar : fr;
}
