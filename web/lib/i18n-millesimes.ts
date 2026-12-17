// Textes de la page « Données à une date » (N6), en français et en arabe.
import type { Locale } from "./format";

const fr = {
  title: "Données à une date",
  intro: "Retrouvez les chiffres tels qu'ils étaient publiés à un jour donné. Quand un document plus récent corrige une valeur (le CMF republie par exemple les trimestres de l'année précédente), l'ancienne version reste consultable ici avec son document.",
  date: "Telle que publiée le",
  societe: "Société",
  indicateur: "Indicateur",
  periode: "Période",
  aDate: "Publiée au {d}",
  aujourdhui: "Valeur actuelle",
  ecart: "Écart",
  document: "Document",
  pasEncore: "pas encore publiée",
  corrigee: "corrigée le {d}",
  versions: "{n} versions",
  historique: "Toutes les versions",
  enMDT: "Montants en millions de dinars (MDT).",
  aucune: "Aucune valeur publiée pour cette société et cet indicateur.",
  resume: "{r} corrections retrouvées sur {s} séries, publiées entre le {a} et le {b}.",
  dernieres: "Dernières corrections",
  dernieresIntro: "Valeurs déjà publiées qu'un document plus récent a modifiées.",
  avantApres: "{avant} → {apres}",
  le: "le {d}",
  chargement: "Chargement des versions…",
  erreur: "Les versions n'ont pas pu être chargées. Réessayez plus tard.",
  methode: "Méthode",
  methodeTexte: "La valeur « publiée au » jour choisi est la dernière version dont la date officielle de publication (celle du document) est antérieure ou égale à ce jour. Une valeur reprise sans changement par le document suivant ne compte pas comme une nouvelle version. Fichier complet : {f}.",
  page: "page {p}",
  toutVoir: "Afficher les {n} périodes",
};

type Dict = typeof fr;

const ar: Dict = {
  title: "المعطيات في تاريخ معيّن",
  intro: "اطّلع على الأرقام كما كانت منشورة في يوم معيّن. عندما تصحّح وثيقة أحدث قيمة ما (تعيد هيئة السوق المالية مثلا نشر ثلاثيات السنة السابقة)، تبقى النسخة القديمة متاحة هنا مع وثيقتها.",
  date: "كما نُشرت في",
  societe: "الشركة",
  indicateur: "المؤشر",
  periode: "الفترة",
  aDate: "المنشورة في {d}",
  aujourdhui: "القيمة الحالية",
  ecart: "الفارق",
  document: "الوثيقة",
  pasEncore: "لم تُنشر بعد",
  corrigee: "صُحّحت في {d}",
  versions: "{n} نسخ",
  historique: "كل النسخ",
  enMDT: "المبالغ بملايين الدنانير.",
  aucune: "لا توجد قيمة منشورة لهذه الشركة وهذا المؤشر.",
  resume: "{r} تصحيحا في {s} سلسلة، منشورة بين {a} و{b}.",
  dernieres: "آخر التصحيحات",
  dernieresIntro: "قيم سبق نشرها ثم عدّلتها وثيقة أحدث.",
  avantApres: "{avant} ← {apres}",
  le: "في {d}",
  chargement: "جارٍ تحميل النسخ…",
  erreur: "تعذّر تحميل النسخ. أعد المحاولة لاحقا.",
  methode: "المنهجية",
  methodeTexte: "القيمة « المنشورة في » اليوم المختار هي آخر نسخة يكون تاريخ نشرها الرسمي (تاريخ الوثيقة) سابقا لهذا اليوم أو مساويا له. القيمة التي تعيدها الوثيقة الموالية دون تغيير لا تُعدّ نسخة جديدة. الملف الكامل: {f}.",
  page: "صفحة {p}",
  toutVoir: "عرض كل الفترات ({n})",
};

export function getMillesimesDict(locale: Locale): Dict {
  return locale === "ar" ? ar : fr;
}
