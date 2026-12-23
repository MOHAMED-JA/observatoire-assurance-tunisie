import type { SiteLocale } from "./format";

const fr = {
  open: "Dossier de réunion (PDF)", kicker: "Dossier de réunion", title: "Dossier de réunion {nom}", note: "PDF A4 de trois pages, produit à chaque publication du site à partir des mêmes données.",
  key: "L'essentiel", peers: "Face aux compagnies les plus proches", peersIntro: "Classement FTUSA {y} par primes émises : {nom} et les compagnies qui l'entourent.",
  peersNone: "Cette compagnie ne figure pas dans le classement des primes de la FTUSA : pas de comparaison par la taille.",
  col: { company: "Compagnie", rank: "Rang", primes: "Primes (MDT)", share: "Part", growth: "Évolution" },
  ratios: "Ratios des mêmes compagnies", ratiosIntro: "Dernier exercice lu de chaque compagnie (états financiers déposés au CMF). En gras : la meilleure valeur de la ligne au sens du repère.", year: "Exercice",
  sector: "Secteur", target: "Repère", watch: "Points à surveiller", strong: "Points forts",
  watchNone: "Aucun ratio ne réunit deux signes défavorables.", strongNone: "Aucun ratio ne réunit deux signes favorables.", none: "Aucun état financier de cette compagnie n'a pu être lu : non disponible.",
  tOk: "repère {c} atteint", tKo: "repère {c} non atteint", up: "{d} sur un an", sec: "secteur {v}",
  rule: "Règle : un ratio est retenu si au moins deux signes sur trois vont dans le même sens (repère du cours, évolution sur un an, écart au secteur). Ce tri automatique n'est pas un avis sur la compagnie.",
  notes: "Notes", page: "Page {n} sur 3", sources: "Sources",
};
export type DossierDict = typeof fr;
const ar: DossierDict = {
  open: "ملف الاجتماع (PDF)", kicker: "ملف الاجتماع", title: "ملف الاجتماع {nom}", note: "ملف PDF بحجم A4 من ثلاث صفحات، يُنتج عند كل نشر للموقع انطلاقًا من نفس المعطيات.",
  key: "الأساسي", peers: "مقارنة بأقرب الشركات", peersIntro: "ترتيب الجامعة التونسية لشركات التأمين {y} حسب الأقساط الصادرة: {nom} والشركات القريبة منها.",
  peersNone: "هذه الشركة غير واردة في ترتيب الأقساط للجامعة التونسية لشركات التأمين: لا مقارنة حسب الحجم.",
  col: { company: "الشركة", rank: "الترتيب", primes: "الأقساط (م.د)", share: "الحصة", growth: "التطور" },
  ratios: "نسب الشركات نفسها", ratiosIntro: "آخر سنة مالية مقروءة لكل شركة (القوائم المالية المودعة لدى هيئة السوق المالية). بالخط الغليظ: أفضل قيمة في السطر حسب المرجع.", year: "السنة المالية",
  sector: "القطاع", target: "المرجع", watch: "نقاط للمتابعة", strong: "نقاط القوة",
  watchNone: "لا توجد نسبة تجمع علامتين غير مواتيتين.", strongNone: "لا توجد نسبة تجمع علامتين مواتيتين.", none: "لم يتسنّ قراءة أي قوائم مالية لهذه الشركة: غير متوفر.",
  tOk: "المرجع {c} محقق", tKo: "المرجع {c} غير محقق", up: "{d} خلال سنة", sec: "القطاع {v}",
  rule: "القاعدة: تُختار النسبة إذا اتجهت علامتان على الأقل من ثلاث في نفس الاتجاه (المرجع، التطور خلال سنة، الفارق مع القطاع). هذا الفرز الآلي ليس رأيًا في الشركة.",
  notes: "ملاحظات", page: "صفحة {n} من 3", sources: "المصادر",
};
const en: DossierDict = {
  open: "Meeting pack (PDF)", kicker: "Meeting pack", title: "{nom}: meeting pack", note: "Three-page A4 PDF, produced each time the site is published from the same data.",
  key: "Key points", peers: "Against the closest companies", peersIntro: "FTUSA ranking {y} by written premiums: {nom} and the companies around it.",
  peersNone: "This company is not in the FTUSA premium ranking: no comparison by size.",
  col: { company: "Company", rank: "Rank", primes: "Premiums (m TND)", share: "Share", growth: "Change" },
  ratios: "Ratios of the same companies", ratiosIntro: "Latest year read for each company (financial statements filed with the CMF). In bold: the best value of the row according to the benchmark.", year: "Year",
  sector: "Sector", target: "Benchmark", watch: "Points to watch", strong: "Strong points",
  watchNone: "No ratio shows two unfavourable signs.", strongNone: "No ratio shows two favourable signs.", none: "No financial statement of this company could be read: not available.",
  tOk: "benchmark {c} met", tKo: "benchmark {c} not met", up: "{d} over one year", sec: "sector {v}",
  rule: "Rule: a ratio is kept if at least two signs out of three point the same way (benchmark, one-year change, gap with the sector). This automatic sorting is not an opinion on the company.",
  notes: "Notes", page: "Page {n} of 3", sources: "Sources",
};
export const getDossierDict = (l: SiteLocale): DossierDict => (l === "en" ? en : l === "ar" ? ar : fr);
