// Textes de la page « Vidéo du mois », en français et en arabe (la vidéo elle-même est en français).
import type { Locale } from "./format";

const fr = {
  title: "Vidéo du mois",
  intro: "Le point du mois en une minute : chiffres du secteur, repères économiques, dernières publications et une page du site à découvrir. Fabriquée automatiquement le 1er de chaque mois à partir des données publiées sur le site, avec une voix de synthèse libre et une musique générée par le code.",
  none: "La première vidéo n'est pas encore disponible : elle sera publiée le 1er du mois prochain.",
  latest: "Dernière vidéo",
  archive: "Vidéos précédentes",
  duration: "Durée : {d} s",
  generated: "Fabriquée le {d}",
  download: "Télécharger la vidéo (MP4)",
  subtitles: "Sous-titres (VTT)",
  script: "Texte de la voix off",
  sources: "Sources des chiffres",
  how: "Comment est-elle fabriquée ?",
  howText: "Chaque 1er du mois, un robot GitHub Actions reconstruit le site sur les données du jour, calcule le scénario (rien n'est inventé : une scène sans donnée est retirée), capture de vraies pages du site, enregistre la voix avec Piper (modèle libre « tom »), dessine chaque image puis assemble le tout avec ffmpeg. Le fichier est aussi publié dans les versions GitHub du projet. Gratuit, sans service payant.",
  lang: "",
};
type Dict = typeof fr;
const ar: Dict = {
  title: "فيديو الشهر",
  intro: "حصيلة الشهر في دقيقة: أرقام القطاع ومؤشرات اقتصادية وآخر المنشورات وصفحة من الموقع للاكتشاف. يُنتج آليًا في اليوم الأول من كل شهر انطلاقًا من المعطيات المنشورة على الموقع، بصوت اصطناعي حرّ وموسيقى مولّدة بالبرمجة.",
  none: "أول فيديو غير متوفّر بعد: سيُنشر في اليوم الأول من الشهر القادم.",
  latest: "آخر فيديو",
  archive: "الفيديوهات السابقة",
  duration: "المدّة: {d} ثانية",
  generated: "أُنتج في {d}",
  download: "تنزيل الفيديو (MP4)",
  subtitles: "الترجمة النصّية (VTT)",
  script: "نصّ التعليق الصوتي",
  sources: "مصادر الأرقام",
  how: "كيف يُنتج؟",
  howText: "في اليوم الأول من كل شهر، يعيد روبوت GitHub Actions بناء الموقع على معطيات اليوم، ويحسب السيناريو (لا شيء مختلق: يُحذف كل مشهد بلا معطيات)، ويلتقط صفحات حقيقية من الموقع، ويسجّل الصوت ببرنامج Piper (نموذج حرّ)، ويرسم كل صورة ثم يجمعها ببرنامج ffmpeg. يُنشر الملف أيضًا في إصدارات المشروع على GitHub. مجاني ودون أي خدمة مدفوعة.",
  lang: "الفيديو باللغة الفرنسية، مع ترجمة نصّية فرنسية.",
};

export const getVideoDict = (locale: Locale): Dict => (locale === "ar" ? ar : fr);
