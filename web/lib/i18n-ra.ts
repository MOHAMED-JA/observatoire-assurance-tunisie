// Textes de la page « Réalité augmentée », en français et en arabe.
import type { Locale } from "./format";

const fr = {
  title: "Le marché sur votre bureau",
  intro: "Une maquette 3D du marché de l'assurance : une barre par compagnie, de hauteur proportionnelle à sa part des primes (classement de la FTUSA). Faites-la tourner ici, ou posez-la sur votre bureau avec la caméra du téléphone.",
  year: "Année",
  ar: "Poser sur mon bureau",
  loading: "Chargement de la maquette 3D…",
  how: "Comment faire",
  steps: [
    "Ouvrez cette page sur votre téléphone (même adresse).",
    "Touchez « Poser sur mon bureau », puis autorisez la caméra.",
    "Balayez lentement une surface plane : la maquette s'y pose. Pincez pour l'agrandir, faites glisser pour la tourner.",
  ],
  devices: "Android : avec les services Google Play pour la réalité augmentée (ARCore). iPhone et iPad : Coup d'œil (Quick Look) d'iOS, sans les étiquettes des compagnies. Ordinateur : la maquette se manipule à la souris, sans caméra.",
  noAr: "Cet appareil ne propose pas la réalité augmentée : faites tourner la maquette à la souris ou au doigt, ou ouvrez cette page sur un téléphone.",
  alt: "Maquette 3D des parts de marché {y} : {n} compagnies, la plus grande part est celle de {top} ({p} %).",
  legend: "Hauteur : part des primes de l'année ({y}). Couleur : couleur du logo de la compagnie. Les 6 premières sont étiquetées dans la vue 3D.",
  table: "Voir les parts de l'année",
  tableCaption: "Parts de marché {y} (FTUSA)",
  rank: "Rang", company: "Compagnie", share: "Part des primes",
  download: "Télécharger la maquette (GLB)",
  total: "Primes du secteur",
  zoomIn: "Zoomer",
  zoomOut: "Dézoomer",
  reset: "Recentrer la vue",
  zoomHint: "Zoom : boutons + et −, molette de la souris ou pincement à deux doigts. Faites glisser pour tourner.",
};
type Dict = typeof fr;
const ar: Dict = {
  title: "السوق على مكتبك",
  intro: "مجسّم ثلاثي الأبعاد لسوق التأمين: عمود لكل شركة، ارتفاعه متناسب مع حصّتها من الأقساط (ترتيب الجامعة التونسية لشركات التأمين). أدِره هنا، أو ضعه على مكتبك بكاميرا الهاتف.",
  year: "السنة",
  ar: "ضعه على مكتبي",
  loading: "جارٍ تحميل المجسّم…",
  how: "طريقة الاستعمال",
  steps: [
    "افتح هذه الصفحة على هاتفك (العنوان نفسه).",
    "المس « ضعه على مكتبي » ثم اسمح باستعمال الكاميرا.",
    "مرّر الهاتف ببطء فوق سطح مستوٍ: يستقرّ عليه المجسّم. باعد أصابعك لتكبيره واسحب لتدويره.",
  ],
  devices: "أندرويد: مع خدمات Google Play للواقع المعزّز (ARCore). آيفون وآيباد: خاصية Quick Look في iOS، دون أسماء الشركات. الحاسوب: يُدار المجسّم بالفأرة دون كاميرا.",
  noAr: "لا يوفّر هذا الجهاز الواقع المعزّز: أدِر المجسّم بالفأرة أو بالإصبع، أو افتح الصفحة على هاتف.",
  alt: "مجسّم ثلاثي الأبعاد لحصص السوق {y}: {n} شركة، وأكبر حصّة لشركة {top} ({p} %).",
  legend: "الارتفاع: حصّة الأقساط في السنة ({y}). اللون: لون شعار الشركة. الشركات الست الأولى مُسمّاة في العرض الثلاثي الأبعاد.",
  table: "عرض حصص السنة",
  tableCaption: "حصص السوق {y} (الجامعة التونسية لشركات التأمين)",
  rank: "الترتيب", company: "الشركة", share: "حصّة الأقساط",
  download: "تنزيل المجسّم (GLB)",
  total: "أقساط القطاع",
  zoomIn: "تكبير",
  zoomOut: "تصغير",
  reset: "إعادة ضبط العرض",
  zoomHint: "التكبير: زرّا + و−، أو عجلة الفأرة، أو تقريب الإصبعين وتبعيدهما. اسحب لتدوير المجسّم.",
};

export const getRaDict = (locale: Locale): Dict => (locale === "ar" ? ar : fr);
