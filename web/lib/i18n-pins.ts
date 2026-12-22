// Textes FR/AR du tableau de bord personnel (épingles gardées sur l'appareil).
import type { Locale, SiteLocale } from "./format";

const fr = {
  title: "Mon tableau de bord",
  intro: "Vos sociétés et vos vues préférées réunies sur une page. Épinglez une société depuis sa page, ou n'importe quelle vue du site (avec ses filtres) grâce au bouton « Épingler cette vue ». Tout reste sur cet appareil : rien n'est envoyé ni enregistré ailleurs.",
  pinView: "Épingler cette vue",
  pinnedView: "Vue épinglée",
  pinCompany: "Épingler la société",
  pinnedCompany: "Société épinglée",
  full: "Limite de {n} épingles atteinte : retirez-en une depuis « Mon tableau de bord ».",
  storageOff: "Le navigateur refuse l'enregistrement local (navigation privée stricte ?) : les épingles ne peuvent pas être gardées.",
  open: "Ouvrir mon tableau de bord",
  emptyTitle: "Aucune épingle pour l'instant",
  emptyBody: "Ajoutez une société ci-dessous, ou ouvrez une page du site (marché, analyse, comparateur…) et cliquez sur « Épingler cette vue » à côté de « Partager cette vue ».",
  add: "Ajouter une société",
  addPlaceholder: "Choisir une société…",
  companies: "Sociétés ({n})",
  views: "Vues ({n})",
  remove: "Retirer",
  up: "Monter",
  down: "Descendre",
  openPage: "Page",
  openSheet: "Fiche PDF",
  pinnedOn: "Épinglée le {d}",
  primes: "Primes émises {y}",
  share: "Part {y}",
  rank: "Rang {y}",
  growth: "Évolution sur un an",
  roe: "ROE {y}",
  combined: "Ratio combiné {y}",
  trend: "Primes émises, {a}–{b} (MDT)",
  sources: "Primes : FTUSA. Ratios : calcul de l'observatoire sur les états financiers déposés au CMF.",
  manage: "Gérer",
  export: "Exporter (fichier)",
  import: "Importer",
  imported: "{n} épingle(s) ajoutée(s).",
  importError: "Fichier illisible : choisissez un fichier exporté depuis ce tableau de bord.",
  clear: "Tout retirer",
  clearConfirm: "Retirer toutes les épingles de cet appareil ?",
  count: "{n} sur {max} épingles",
  local: "Gardé seulement sur cet appareil et ce navigateur. Pour retrouver vos épingles ailleurs, exportez-les puis importez le fichier.",
  na: "non disponible",
};

export type PinsDict = typeof fr;

const ar: PinsDict = {
  title: "لوحتي الشخصية",
  intro: "شركاتك وعروضك المفضلة مجمّعة في صفحة واحدة. ثبّت شركة من صفحتها، أو أي عرض في الموقع (مع مرشحاته) بزر «تثبيت هذا العرض». كل شيء يبقى على هذا الجهاز: لا يُرسل ولا يُحفظ أي شيء في مكان آخر.",
  pinView: "تثبيت هذا العرض",
  pinnedView: "عرض مثبّت",
  pinCompany: "تثبيت الشركة",
  pinnedCompany: "شركة مثبّتة",
  full: "تم بلوغ الحد الأقصى ({n} عنصرًا مثبّتًا): أزل عنصرًا من «لوحتي الشخصية».",
  storageOff: "المتصفح يرفض الحفظ المحلي (تصفح خاص صارم؟): لا يمكن الاحتفاظ بالعناصر المثبّتة.",
  open: "فتح لوحتي الشخصية",
  emptyTitle: "لا توجد عناصر مثبّتة بعد",
  emptyBody: "أضف شركة أدناه، أو افتح صفحة من الموقع (السوق، التحليل، المقارنة…) واضغط على «تثبيت هذا العرض» بجانب «مشاركة هذا العرض».",
  add: "إضافة شركة",
  addPlaceholder: "اختر شركة…",
  companies: "الشركات ({n})",
  views: "العروض ({n})",
  remove: "إزالة",
  up: "إلى الأعلى",
  down: "إلى الأسفل",
  openPage: "الصفحة",
  openSheet: "بطاقة PDF",
  pinnedOn: "ثُبّت في {d}",
  primes: "الأقساط الصادرة {y}",
  share: "الحصة {y}",
  rank: "الترتيب {y}",
  growth: "التطور على سنة",
  roe: "مردودية الأموال الذاتية {y}",
  combined: "النسبة المجمعة {y}",
  trend: "الأقساط الصادرة، {a}–{b} (مليون دينار)",
  sources: "الأقساط: الجامعة التونسية لشركات التأمين. النسب: حساب المرصد على القوائم المالية المودعة لدى هيئة السوق المالية.",
  manage: "إدارة",
  export: "تصدير (ملف)",
  import: "استيراد",
  imported: "تمت إضافة {n} عنصر(عناصر).",
  importError: "ملف غير مقروء: اختر ملفًا مصدّرًا من هذه اللوحة.",
  clear: "إزالة الكل",
  clearConfirm: "إزالة كل العناصر المثبّتة من هذا الجهاز؟",
  count: "{n} من {max} عنصرًا مثبّتًا",
  local: "يُحفظ فقط على هذا الجهاز وهذا المتصفح. لاسترجاع عناصرك على جهاز آخر، صدّرها ثم استورد الملف.",
  na: "غير متوفر",
};

/** Boutons « Épingler », présents aussi sur les pages en anglais (le tableau de bord lui-même est en français et en arabe). */
export type PinButtonsDict = Pick<PinsDict, "pinView" | "pinnedView" | "pinCompany" | "pinnedCompany" | "full" | "storageOff">;
const en: PinButtonsDict = {
  pinView: "Pin this view",
  pinnedView: "View pinned",
  pinCompany: "Pin this company",
  pinnedCompany: "Company pinned",
  full: "Limit of {n} pins reached: remove one from “My dashboard”.",
  storageOff: "The browser refuses local storage (strict private browsing?): pins cannot be kept.",
};

export function getPinsDict(locale: Locale): PinsDict;
export function getPinsDict(locale: SiteLocale): PinButtonsDict;
export function getPinsDict(locale: SiteLocale): PinButtonsDict {
  return locale === "en" ? en : locale === "ar" ? ar : fr;
}
