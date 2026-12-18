// Textes de la page « Machine à remonter le temps », en français et en arabe.
import type { Locale } from "./format";
import type { TmId } from "./time-machine";

const fr = {
  title: "La machine à remonter le temps",
  intro: "Un seul curseur fait avancer toutes les courbes du secteur, de {a} à {b}. Les textes réglementaires de chaque année s'allument au passage. Seules les valeurs publiées sont tracées : une année absente coupe la courbe.",
  year: "Année",
  play: "Voyager dans le temps",
  pause: "Mettre en pause",
  prev: "Année précédente",
  next: "Année suivante",
  labels: {
    primes: "Primes émises du secteur", penetration: "Pénétration (primes / PIB)", habitant: "Primes par habitant",
    cr3: "Part des 3 premières compagnies", hhi: "Indice de concentration (HHI)", societes: "Compagnies dans le classement",
  } satisfies Record<TmId, string>,
  units: { primes: "MDT", penetration: "%", habitant: "DT", cr3: "%", hhi: "", societes: "" } satisfies Record<TmId, string>,
  yoy: "sur un an",
  noYoy: "variation non calculable",
  leader: "Premier du marché",
  share: "part",
  texts: "Textes réglementaires",
  textsYear: "Textes de {y}",
  textsNone: "Aucun texte daté de {y} dans la rubrique Réglementation.",
  textsTotal: "{n} textes de {a} à {y}",
  textsNote: "Textes de la rubrique Réglementation (lois de finances, lois, décrets, arrêtés, règlements, décisions, avis et circulaires), placés sur l'année de leur date. Une coïncidence de dates ne prouve pas qu'un texte a fait varier les chiffres.",
  table: "Voir le tableau de l'année",
  tableCaption: "Le secteur en {y}",
  indicator: "Indicateur",
  value: "Valeur",
  calc: "Les variations sur un an, la part des 3 premières et le HHI sont calculés par l'observatoire à partir des valeurs publiées.",
  chart: "{l} de {a} à {y}",
  types: { lf: "Loi de finances", loi: "Loi", decret: "Décret", arrete: "Arrêté", reglement: "Règlement", decision: "Décision", circulaire: "Circulaire", avis: "Avis" } as Record<string, string>,
};

const ar: typeof fr = {
  title: "آلة السفر عبر الزمن",
  intro: "مؤشّر واحد يحرّك كل منحنيات القطاع من {a} إلى {b}. تضيء النصوص الترتيبية لكل سنة عند المرور بها. لا تُرسم إلا القيم المنشورة: السنة الغائبة تقطع المنحنى.",
  year: "السنة",
  play: "السفر عبر الزمن",
  pause: "إيقاف مؤقت",
  prev: "السنة السابقة",
  next: "السنة الموالية",
  labels: {
    primes: "الأقساط الصادرة للقطاع", penetration: "نسبة النفاذ (الأقساط / الناتج)", habitant: "الأقساط للفرد",
    cr3: "حصة الشركات الثلاث الأولى", hhi: "مؤشر التركّز (HHI)", societes: "الشركات في الترتيب",
  },
  units: { primes: "م د", penetration: "%", habitant: "د", cr3: "%", hhi: "", societes: "" },
  yoy: "على سنة",
  noYoy: "التغيّر غير قابل للحساب",
  leader: "الأول في السوق",
  share: "الحصة",
  texts: "النصوص الترتيبية",
  textsYear: "نصوص {y}",
  textsNone: "لا يوجد نص مؤرخ في {y} في قسم التشريع.",
  textsTotal: "{n} نصا من {a} إلى {y}",
  textsNote: "نصوص قسم التشريع (قوانين المالية والقوانين والأوامر والقرارات والتراتيب والآراء والمناشير) موضوعة على سنة تاريخها. تزامن التواريخ لا يثبت أن نصا غيّر الأرقام.",
  table: "عرض جدول السنة",
  tableCaption: "القطاع في {y}",
  indicator: "المؤشر",
  value: "القيمة",
  calc: "التغيّرات على سنة وحصة الثلاث الأولى ومؤشر HHI محسوبة من طرف المرصد انطلاقا من القيم المنشورة.",
  chart: "{l} من {a} إلى {y}",
  types: { lf: "قانون المالية", loi: "قانون", decret: "أمر", arrete: "قرار", reglement: "ترتيب", decision: "قرار", circulaire: "منشور", avis: "رأي" },
};

export const getTempsDict = (locale: Locale) => (locale === "ar" ? ar : fr);
