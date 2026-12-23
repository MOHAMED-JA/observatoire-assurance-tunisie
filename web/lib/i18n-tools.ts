import type { SiteLocale } from "./format";

export interface ToolsDict {
  open: string; focus: string; focusNone: string; focusOn: string; focusClear: string; focusHint: string;
  note: string; notePoint: string; noteText: string; noteAdd: string; noteHint: string; noteDelete: string; noteFull: string; noteOff: string; noteLocal: string;
  draw: string; drawTitle: string; drawIntro: string; drawSeries: string; drawReveal: string; drawAgain: string; close: string; drawPoint: string;
  drawGapPct: string; drawGapPts: string; drawGapAbs: string; yours: string; published: string; shown: string; drawDisclaimer: string;
}
const DICT: Record<SiteLocale, ToolsDict> = {
  fr: {
    open: "Outils", focus: "Mettre en couleur", focusNone: "Tout afficher", focusOn: "En couleur : {n}", focusClear: "Retirer la mise en couleur de {n}",
    focusHint: "Le choix s'applique à tous les graphiques de la page où ce nom apparaît.",
    note: "Écrire une note", notePoint: "Point visé", noteText: "Votre note", noteAdd: "Poser la note", noteHint: "Touchez un point du graphique ou choisissez-le dans la liste.",
    noteDelete: "Supprimer la note : {n}", noteFull: "{n} notes au maximum par graphique.", noteOff: "Votre navigateur refuse l'enregistrement : la note disparaîtra en quittant la page.",
    noteLocal: "Vos notes restent sur cet appareil. Elles figurent sur l'image PNG.",
    draw: "Dessinez la suite", drawTitle: "Dessinez la suite", drawIntro: "La fin de la courbe est cachée. Faites glisser les ronds, puis comparez avec les chiffres publiés.",
    drawSeries: "Courbe", drawReveal: "Voir les vrais chiffres", drawAgain: "Recommencer", close: "Fermer", drawPoint: "Votre valeur pour {x}",
    drawGapPct: "Écart moyen avec les chiffres publiés : {v}", drawGapPts: "Écart moyen avec les chiffres publiés : {v} points", drawGapAbs: "Écart moyen avec les chiffres publiés : {v}",
    yours: "Votre tracé", published: "Publié", shown: "Déjà connu", drawDisclaimer: "Votre tracé n'est ni enregistré ni envoyé.",
  },
  ar: {
    open: "أدوات", focus: "تلوين عنصر", focusNone: "عرض الكل", focusOn: "ملوَّن: {n}", focusClear: "إزالة تلوين {n}",
    focusHint: "ينطبق الاختيار على كل الرسوم البيانية في الصفحة التي يظهر فيها هذا الاسم.",
    note: "كتابة ملاحظة", notePoint: "النقطة المقصودة", noteText: "ملاحظتك", noteAdd: "وضع الملاحظة", noteHint: "المس نقطة على الرسم أو اخترها من القائمة.",
    noteDelete: "حذف الملاحظة: {n}", noteFull: "{n} ملاحظات كحد أقصى لكل رسم.", noteOff: "يرفض متصفحك الحفظ: ستختفي الملاحظة عند مغادرة الصفحة.",
    noteLocal: "تبقى ملاحظاتك على هذا الجهاز، وتظهر في صورة PNG.",
    draw: "ارسم البقية", drawTitle: "ارسم البقية", drawIntro: "نهاية المنحنى مخفية. اسحب الدوائر ثم قارن بالأرقام المنشورة.",
    drawSeries: "المنحنى", drawReveal: "عرض الأرقام الحقيقية", drawAgain: "إعادة المحاولة", close: "إغلاق", drawPoint: "قيمتك لسنة {x}",
    drawGapPct: "متوسط الفارق مع الأرقام المنشورة: {v}", drawGapPts: "متوسط الفارق مع الأرقام المنشورة: {v} نقطة", drawGapAbs: "متوسط الفارق مع الأرقام المنشورة: {v}",
    yours: "رسمك", published: "المنشور", shown: "معروف مسبقًا", drawDisclaimer: "رسمك لا يُحفظ ولا يُرسل.",
  },
  en: {
    open: "Tools", focus: "Highlight", focusNone: "Show all", focusOn: "Highlighted: {n}", focusClear: "Stop highlighting {n}",
    focusHint: "The choice applies to every chart on the page where this name appears.",
    note: "Write a note", notePoint: "Point", noteText: "Your note", noteAdd: "Add the note", noteHint: "Tap a point on the chart or pick it from the list.",
    noteDelete: "Delete the note: {n}", noteFull: "{n} notes at most per chart.", noteOff: "Your browser refuses storage: the note will disappear when you leave the page.",
    noteLocal: "Your notes stay on this device. They appear on the PNG image.",
    draw: "Draw the rest", drawTitle: "Draw the rest", drawIntro: "The end of the line is hidden. Drag the circles, then compare with the published figures.",
    drawSeries: "Line", drawReveal: "Show the real figures", drawAgain: "Start again", close: "Close", drawPoint: "Your value for {x}",
    drawGapPct: "Average gap with the published figures: {v}", drawGapPts: "Average gap with the published figures: {v} points", drawGapAbs: "Average gap with the published figures: {v}",
    yours: "Your line", published: "Published", shown: "Already known", drawDisclaimer: "Your line is neither saved nor sent.",
  },
};
export const getToolsDict = (l: SiteLocale) => DICT[l];
