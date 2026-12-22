// Textes de la page « Code des assurances : l'essentiel ».
import type { ProvisionTheme } from "./code-provisions";
import type { Locale } from "./format";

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

export function getCodeDict(locale: Locale): typeof fr {
  return locale === "ar" ? ar : fr;
}
