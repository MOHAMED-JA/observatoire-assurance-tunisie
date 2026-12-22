// Textes FR/AR de la fiche d'une page par société (A4, imprimable et téléchargeable en PDF).
import type { Locale, SiteLocale } from "./format";

const fr = {
  title: "Fiche {nom}",
  kicker: "Fiche société",
  open: "Fiche d'une page (PDF)",
  back: "Retour à la page de la société",
  print: "Imprimer",
  download: "Télécharger le PDF",
  downloadNote: "PDF A4 d'une page, produit à chaque publication du site à partir des mêmes données.",
  asOf: "Données au {d}",
  listed: "Cotée en Bourse",
  notListed: "Non cotée",
  market: "Marché (primes émises, FTUSA)",
  primes: "Primes émises {y}",
  share: "Part de marché {y}",
  rank: "Rang {y}",
  rankValue: "{r} sur {n}",
  growth: "Évolution {a}–{b}",
  chart: "Primes émises par exercice (millions de dinars ; exercices publiés et contrôlés)",
  reinsurer: "Réassureur : il ne figure pas dans le classement des primes de la FTUSA.",
  noMarket: "Cette société ne figure pas dans le classement des primes de la FTUSA.",
  branches: "Chiffre d'affaires par branche {y} (FTUSA)",
  branchesNone: "Répartition par branche non publiée pour cette société.",
  others: "Autres branches",
  ratios: "Ratios clés {y} (états financiers déposés au CMF)",
  ratiosNone: "Aucun état financier de cette société n'a pu être lu : ratios non disponibles.",
  ratiosOld: "Dernier exercice lu : {y}.",
  col: { ratio: "Ratio", value: "Société", sector: "Secteur", target: "Repère", ok: "Atteint" },
  yes: "oui", no: "non",
  calc: "Ratios calculés par l'observatoire à partir des postes publiés (calcul non officiel). Secteur : assurance directe, au moins trois sociétés.",
  amounts: "Total du bilan {ta} · Capitaux propres {cp} · Résultat net {rn} (MDT)",
  stock: "Bourse de Tunis {y}",
  sources: "Sources",
  src: { ftusa: "FTUSA, rapport annuel {y}, p. {p}", ftusaMarket: "primes et parts", ftusaBranches: "branches", cmf: "CMF, états financiers {y}", bvmt: "Bourse de Tunis, fiche de la société" },
  footer: "Observatoire Assurance Tunisie : chiffres officiels publics, chaque valeur renvoie à son document. Page en ligne : {u}",
};

export type FicheDict = typeof fr;

const ar: FicheDict = {
  title: "بطاقة {nom}",
  kicker: "بطاقة الشركة",
  open: "بطاقة من صفحة واحدة (PDF)",
  back: "العودة إلى صفحة الشركة",
  print: "طباعة",
  download: "تنزيل ملف PDF",
  downloadNote: "ملف PDF بحجم A4 من صفحة واحدة، يُنتج عند كل نشر للموقع انطلاقًا من نفس المعطيات.",
  asOf: "المعطيات بتاريخ {d}",
  listed: "مدرجة في البورصة",
  notListed: "غير مدرجة",
  market: "السوق (الأقساط الصادرة، الجامعة التونسية لشركات التأمين)",
  primes: "الأقساط الصادرة {y}",
  share: "الحصة السوقية {y}",
  rank: "الترتيب {y}",
  rankValue: "{r} من {n}",
  growth: "التطور {a}–{b}",
  chart: "الأقساط الصادرة حسب السنة المالية (مليون دينار؛ السنوات المنشورة والمراقبة)",
  reinsurer: "شركة إعادة تأمين: غير واردة في ترتيب الأقساط للجامعة التونسية لشركات التأمين.",
  noMarket: "هذه الشركة غير واردة في ترتيب الأقساط للجامعة التونسية لشركات التأمين.",
  branches: "رقم المعاملات حسب الفرع {y} (الجامعة التونسية لشركات التأمين)",
  branchesNone: "التوزيع حسب الفرع غير منشور لهذه الشركة.",
  others: "فروع أخرى",
  ratios: "النسب الرئيسية {y} (القوائم المالية المودعة لدى هيئة السوق المالية)",
  ratiosNone: "لم يتسنّ قراءة أي قوائم مالية لهذه الشركة: النسب غير متوفرة.",
  ratiosOld: "آخر سنة مالية مقروءة: {y}.",
  col: { ratio: "النسبة", value: "الشركة", sector: "القطاع", target: "المرجع", ok: "محقق" },
  yes: "نعم", no: "لا",
  calc: "نسب يحسبها المرصد من البنود المنشورة (حساب غير رسمي). القطاع: التأمين المباشر، ثلاث شركات على الأقل.",
  amounts: "مجموع الموازنة {ta} · الأموال الذاتية {cp} · النتيجة الصافية {rn} (مليون دينار)",
  stock: "بورصة تونس {y}",
  sources: "المصادر",
  src: { ftusa: "الجامعة التونسية لشركات التأمين، التقرير السنوي {y}، ص. {p}", ftusaMarket: "الأقساط والحصص", ftusaBranches: "الفروع", cmf: "هيئة السوق المالية، القوائم المالية {y}", bvmt: "بورصة تونس، بطاقة الشركة" },
  footer: "مرصد التأمين في تونس: أرقام رسمية عمومية، كل قيمة مرتبطة بوثيقتها. الصفحة على الإنترنت: {u}",
};

export function getFicheDict(locale: Locale): FicheDict;
export function getFicheDict(locale: SiteLocale): Pick<FicheDict, "open">;
export function getFicheDict(locale: SiteLocale): Pick<FicheDict, "open"> {
  return locale === "en" ? { open: "One-page sheet (PDF)" } : locale === "ar" ? ar : fr;
}
