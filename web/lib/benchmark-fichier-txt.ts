import { label, type Benchmark } from "./benchmark";
import { indicateurDe, type Cause } from "./benchmark-fichier";
import { FORMULES_TXT, type Axe } from "./benchmark-formules";
import { colon, type SiteLocale } from "./format";
import { nomPoste } from "./benchmark-preuve";

export interface FichierDict {
  title: string; sub: string; privacy: string; drop: string; hint: string; tooBig: string; nothing: string; unreadable: string; clear: string;
  nEqual: string; nExplained: string; nCheck: string; nAbsent: string; definitions: string; nGaps: string; apply: string;
  show: string; views: { gaps: string; check: string; all: string }; noGap: string; more: string; export: string; deduced: string; ignored: string;
  cell: string; company: string; year: string; indicator: string; file: string; observatory: string; gap: string; cause: string; proof: string;
  pt: string; mdt: string; na: string; equal: string; absent: string;
  causes: { formule: string; base: string; annee: string; cession: string; signe: string; perimetre: string; compagnie: string; unite: string; fin: string; arrondi: string; inconnu: string };
}
export const FICHIER_TXT: Record<SiteLocale, FichierDict> = {
  fr: {
    title: "Comparer mon fichier Excel", sub: "Les écarts avec l'observatoire, et leur cause probable",
    privacy: "Le fichier est lu sur votre appareil. Rien n'est envoyé ni gardé.", drop: "Déposez votre benchmark (.xlsx ou .csv)",
    hint: "Chaque nombre est reconnu par les titres de sa ligne et de sa colonne : compagnie, exercice, indicateur.",
    tooBig: "Le fichier dépasse 5 Mo. Gardez seulement les feuilles du benchmark.", nothing: "Aucun indicateur reconnu. Vérifiez que les lignes ou les colonnes portent le nom de l'indicateur (S/P, ROE, primes acquises…).",
    unreadable: "Ce fichier n'a pas pu être lu. Enregistrez-le au format .xlsx ou .csv.", clear: "Retirer le fichier",
    nEqual: "Identiques, à l'arrondi près", nExplained: "Écarts expliqués", nCheck: "Écarts à vérifier", nAbsent: "Absents de l'observatoire",
    definitions: "Définitions que votre fichier semble suivre", nGaps: "explique {n} écart(s)", apply: "Utiliser cette définition",
    show: "Afficher", views: { gaps: "Tous les écarts", check: "À vérifier", all: "Toutes les valeurs" }, noGap: "Aucun écart dans cette liste.", more: "Afficher la suite ({n})", export: "Exporter ce tableau",
    deduced: "* Exercice non écrit près du nombre : le plus récent du fichier est retenu.", ignored: "{n} nombres non comparés (compagnie, exercice ou indicateur non suivi ici). Par exemple :",
    cell: "Cellule", company: "Compagnie", year: "Exercice", indicator: "Indicateur", file: "Votre fichier", observatory: "Observatoire", gap: "Écart", cause: "Cause probable", proof: "Voir la preuve du calcul",
    pt: "pt", mdt: "MDT", na: "non disponible", equal: "Identique", absent: "Non disponible à l'observatoire",
    causes: { formule: "Autre définition. {x}", base: "Autre poste pris : {x}", annee: "C'est la valeur de {x}", cession: "Avant et après réassurance inversés", signe: "Signe inversé", perimetre: "Autre périmètre : valeur de {x}", compagnie: "C'est la valeur de {x}",
      unite: "Unité différente (facteur {x})", fin: "Autre définition : {x}", arrondi: "Arrondi", inconnu: "À vérifier avec la preuve du calcul" },
  },
  ar: {
    title: "مقارنة ملف Excel الخاص بي", sub: "الفوارق مع المرصد وسببها المحتمل",
    privacy: "يُقرأ الملف على جهازك. لا يُرسل ولا يُحفظ أي شيء.", drop: "ضع ملف المقارنة هنا (.xlsx أو .csv)",
    hint: "يُتعرّف على كل رقم من عنوان سطره وعموده: الشركة والسنة والمؤشر.",
    tooBig: "يتجاوز الملف 5 ميغابايت. احتفظ بأوراق المقارنة فقط.", nothing: "لم يُتعرّف على أي مؤشر. تأكد من أن الأسطر أو الأعمدة تحمل اسم المؤشر.",
    unreadable: "تعذّرت قراءة هذا الملف. احفظه بصيغة .xlsx أو .csv.", clear: "إزالة الملف",
    nEqual: "متطابقة مع مراعاة التقريب", nExplained: "فوارق مفسَّرة", nCheck: "فوارق للتثبت", nAbsent: "غائبة عن المرصد",
    definitions: "التعريفات التي يبدو أن ملفك يتبعها", nGaps: "يفسّر {n} من الفوارق", apply: "استعمال هذا التعريف",
    show: "عرض", views: { gaps: "كل الفوارق", check: "للتثبت", all: "كل القيم" }, noGap: "لا فوارق في هذه القائمة.", more: "عرض البقية ({n})", export: "تصدير هذا الجدول",
    deduced: "* السنة غير مكتوبة قرب الرقم: تُعتمد أحدث سنة في الملف.", ignored: "أرقام لم تُقارن (شركة أو سنة أو مؤشر غير متابع هنا): {n}. مثلا:",
    cell: "الخلية", company: "الشركة", year: "السنة", indicator: "المؤشر", file: "ملفك", observatory: "المرصد", gap: "الفارق", cause: "السبب المحتمل", proof: "عرض إثبات الحساب",
    pt: "نقطة", mdt: "م.د", na: "غير متوفر", equal: "متطابق", absent: "غير متوفر لدى المرصد",
    causes: { formule: "تعريف آخر. {x}", base: "بند آخر: {x}", annee: "هذه قيمة {x}", cession: "خلط بين ما قبل إعادة التأمين وما بعدها", signe: "إشارة معكوسة", perimetre: "نطاق آخر: قيمة {x}", compagnie: "هذه قيمة {x}",
      unite: "وحدة مختلفة (معامل {x})", fin: "تعريف آخر: {x}", arrondi: "تقريب", inconnu: "للتثبت بإثبات الحساب" },
  },
  en: {
    title: "Compare my Excel file", sub: "Gaps with the observatory and their likely cause",
    privacy: "The file is read on your device. Nothing is sent or kept.", drop: "Drop your benchmark here (.xlsx or .csv)",
    hint: "Each number is recognised from its row and column headings: company, year, indicator.",
    tooBig: "The file is over 5 MB. Keep only the benchmark sheets.", nothing: "No indicator recognised. Check that rows or columns carry the indicator name (loss ratio, ROE, earned premiums…).",
    unreadable: "This file could not be read. Save it as .xlsx or .csv.", clear: "Remove the file",
    nEqual: "Identical, within rounding", nExplained: "Explained gaps", nCheck: "Gaps to check", nAbsent: "Missing from the observatory",
    definitions: "Definitions your file seems to follow", nGaps: "explains {n} gap(s)", apply: "Use this definition",
    show: "Show", views: { gaps: "All gaps", check: "To check", all: "All values" }, noGap: "No gap in this list.", more: "Show more ({n})", export: "Export this table",
    deduced: "* Year not written near the number: the latest year in the file is used.", ignored: "{n} numbers not compared (company, year or indicator not covered here). For example:",
    cell: "Cell", company: "Company", year: "Year", indicator: "Indicator", file: "Your file", observatory: "Observatory", gap: "Gap", cause: "Likely cause", proof: "See the proof of the calculation",
    pt: "pt", mdt: "m TND", na: "not available", equal: "Identical", absent: "Not available at the observatory",
    causes: { formule: "Another definition. {x}", base: "Another item used: {x}", annee: "This is the value for {x}", cession: "Before and after reinsurance swapped", signe: "Sign reversed", perimetre: "Another scope: value of {x}", compagnie: "This is the value of {x}",
      unite: "Different unit (factor {x})", fin: "Another definition: {x}", arrondi: "Rounding", inconnu: "To check with the proof of the calculation" },
  },
};

export function causeTexte(c: Cause, { b, locale, nom }: { b: Benchmark; locale: SiteLocale; nom: (id: string) => string }): string {
  const t = FICHIER_TXT[locale].causes, ax = FORMULES_TXT[locale].axes;
  const x = c.type === "formule" ? Object.entries(c.choix).map(([a, v]) => `${ax[a as Axe].label}${colon(locale)} ${ax[a as Axe].options[v]}`).join(", ")
    : c.type === "base" ? (b.indicateurs.some((i) => i.code === c.code) ? label(indicateurDe(b, c.code)!, locale) : c.code.split(/(?=-)|\+/).map((k, i) => `${i ? (k[0] === "-" ? " − " : " + ") : ""}${nomPoste(b, k.replace("-", ""), locale)}`).join(""))
    : c.type === "annee" ? String(c.annee) : c.type === "perimetre" || c.type === "compagnie" ? nom(c.entite)
    : c.type === "unite" ? String(c.facteur) : c.type === "fin" ? label(c.ind, locale) : "";
  return t[c.type].replace("{x}", x);
}
