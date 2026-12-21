import type { Locale } from "./format";
import { fill } from "./i18n-plus";
import type { Kind, Period } from "./publication-calendar";

const fr = {
  title: "Calendrier des publications",
  intro: "Quand paraîtront les prochains chiffres des assureurs, et en combien de temps chaque société publie les siens. Échéances fixées par la loi, dates de mise en ligne relevées au CMF.",
  period: { trimestre: "Indicateurs du {o} trimestre {y}", semestre: "États financiers du 1er semestre {y}", annuel: "États financiers annuels {y}" } as Record<Kind, string>,
  short: { trimestre: "T{q} {y}", semestre: "1er semestre {y}", annuel: "exercice {y}" } as Record<Kind, string>,
  next: {
    title: "Prochaines échéances légales", sub: "Dernier jour prévu par la loi pour déposer les documents au CMF.",
    scope: { trimestre: "Sociétés cotées", semestre: "Sociétés cotées", annuel: "Toutes les sociétés d'assurance" } as Record<Kind, string>,
    left: "dans {n} jours", today: "aujourd'hui", tomorrow: "demain", online: "Déjà en ligne : {n}",
    before: "Un an plus tôt ({p}) : {n} documents en ligne du {a} au {c}, la moitié au plus tard le {b}.",
    beforeShort: "Un an plus tôt ({p}) : {n} documents en ligne du {a} au {c}.", beforeSame: "Un an plus tôt ({p}) : {n} documents en ligne le {a}.",
    law: "Loi n° 94-117, article {a}",
    ics: "Ajouter à mon agenda (.ics)", icsNote: "Fichier gratuit, sans inscription, pour Google Agenda, Outlook ou Apple Calendrier.",
  },
  punct: {
    title: { trimestre: "Indicateurs trimestriels", semestre: "États financiers semestriels", annuel: "États financiers annuels" } as Record<Kind, string>,
    sub: "Jours entre la fin de la période et la mise en ligne au CMF. Périodes : {a} à {b}. Délai légal de dépôt : {d} jours.",
    subHalf: "Jours entre la fin du semestre et la mise en ligne au CMF. Périodes : {a} à {b}. Délai légal de dépôt : deux mois ({d} jours).",
    subAnnual: "Jours entre la clôture et la mise en ligne au CMF. Exercices {a} à {b}. Délai légal de dépôt : quatre mois ({d} jours).",
    company: "Société", median: "Délai médian (jours)", range: "Du plus court au plus long", docs: "Documents datés", onTime: "En ligne à l'échéance", last: "Dernière période ({p})",
    of: "{n} sur {t}", lastCell: "{d} ({n} jours)",
  },
  trend: {
    title: "Les états annuels paraissent-ils plus vite ?", sub: "Délai médian de mise en ligne, en jours, par exercice.",
    name: "Délai médian (jours)", n: "Sociétés", year: "Exercice",
    note: "Le nombre de sociétés change d'un exercice à l'autre (voir les données) : la comparaison est indicative.",
  },
  read: {
    title: "Comment lire ces délais",
    items: [
      "La loi fixe la date de dépôt au CMF. La date relevée ici est celle de la mise en ligne, qui peut suivre le dépôt de quelques jours, surtout après un week-end ou un jour férié. Un délai plus long que le délai légal ne prouve donc pas un retard de dépôt.",
      "Quand une société dépose plusieurs versions, la première mise en ligne compte.",
      "Les documents mis en ligne jusqu'en 2015 portent presque tous la date du 31 décembre : elle ne dit rien de la publication et n'est pas utilisée.",
      "« Non disponible » : aucun document daté n'a été trouvé au CMF pour la période.",
      "Rapports annuels du CGA et de la FTUSA : date de publication non disponible, ces organismes ne l'indiquent pas.",
    ],
  },
  icsDesc: "Dernier jour de dépôt au CMF (loi n° 94-117, article {a}). La mise en ligne peut suivre de quelques jours.",
};

const ar: typeof fr = {
  title: "رزنامة النشر",
  intro: "متى تصدر الأرقام القادمة لشركات التأمين، وكم تستغرق كل شركة لنشر أرقامها. الآجال محددة بالقانون، وتواريخ النشر على الإنترنت مأخوذة من موقع هيئة السوق المالية.",
  period: { trimestre: "مؤشرات الثلاثي {q} من سنة {y}", semestre: "القوائم المالية للسداسي الأول {y}", annuel: "القوائم المالية السنوية {y}" },
  short: { trimestre: "الثلاثي {q} من {y}", semestre: "السداسي الأول {y}", annuel: "سنة {y}" },
  next: {
    title: "الآجال القانونية القادمة", sub: "آخر يوم يحدده القانون لإيداع الوثائق لدى هيئة السوق المالية.",
    scope: { trimestre: "الشركات المدرجة", semestre: "الشركات المدرجة", annuel: "كل شركات التأمين" },
    left: "الأيام المتبقية: {n}", today: "اليوم", tomorrow: "غدًا", online: "منشور بالفعل: {n}",
    before: "قبل سنة ({p}): عدد الوثائق المنشورة {n}، من {a} إلى {c}، ونصفها في أجل أقصاه {b}.",
    beforeShort: "قبل سنة ({p}): عدد الوثائق المنشورة {n}، من {a} إلى {c}.", beforeSame: "قبل سنة ({p}): عدد الوثائق المنشورة {n}، كلها يوم {a}.",
    law: "القانون عدد 94-117، الفصل {a}",
    ics: "إضافة إلى رزنامتي (.ics)", icsNote: "ملف مجاني دون تسجيل، يعمل مع رزنامة Google وOutlook وApple.",
  },
  punct: {
    title: { trimestre: "المؤشرات الثلاثية", semestre: "القوائم المالية السداسية", annuel: "القوائم المالية السنوية" },
    sub: "عدد الأيام بين نهاية الفترة والنشر على موقع هيئة السوق المالية. الفترات: من {a} إلى {b}. الأجل القانوني للإيداع بالأيام: {d}.",
    subHalf: "عدد الأيام بين نهاية السداسي والنشر على موقع هيئة السوق المالية. الفترات: من {a} إلى {b}. الأجل القانوني للإيداع: شهران ({d} يومًا).",
    subAnnual: "عدد الأيام بين ختم السنة والنشر على موقع هيئة السوق المالية. السنوات المالية من {a} إلى {b}. الأجل القانوني للإيداع: أربعة أشهر ({d} يومًا).",
    company: "الشركة", median: "الأجل الوسيط (بالأيام)", range: "من الأقصر إلى الأطول", docs: "الوثائق المؤرخة", onTime: "منشورة عند حلول الأجل", last: "آخر فترة ({p})",
    of: "{n} من {t}", lastCell: "{d} (بالأيام: {n})",
  },
  trend: {
    title: "هل تصدر القوائم السنوية بسرعة أكبر؟", sub: "الأجل الوسيط للنشر على الإنترنت، بالأيام، حسب السنة المالية.",
    name: "الأجل الوسيط (بالأيام)", n: "عدد الشركات", year: "السنة المالية",
    note: "يتغيّر عدد الشركات من سنة إلى أخرى (انظر البيانات): المقارنة للاستئناس فقط.",
  },
  read: {
    title: "كيف تُقرأ هذه الآجال",
    items: [
      "يحدد القانون تاريخ الإيداع لدى هيئة السوق المالية. أما التاريخ المعتمد هنا فهو تاريخ النشر على الإنترنت، وقد يأتي بعد الإيداع ببضعة أيام، خاصة بعد عطلة. لذلك لا يثبت تجاوز الأجل القانوني وجود تأخير في الإيداع.",
      "إذا أودعت الشركة عدة نسخ، يُعتمد تاريخ أول نشر.",
      "تحمل الوثائق المنشورة إلى غاية 2015 كلها تقريبًا تاريخ 31 ديسمبر، وهو لا يدل على تاريخ النشر ولذلك لم يُستعمل.",
      "«غير متوفر»: لم توجد وثيقة مؤرخة لدى هيئة السوق المالية لهذه الفترة.",
      "التقارير السنوية للهيئة العامة للتأمين وللجامعة التونسية لشركات التأمين: تاريخ النشر غير متوفر، فالجهتان لا تذكرانه.",
    ],
  },
  icsDesc: "آخر يوم للإيداع لدى هيئة السوق المالية (القانون عدد 94-117، الفصل {a}). قد يأتي النشر على الإنترنت بعد بضعة أيام.",
};

export const getCalendrierDict = (l: Locale) => (l === "ar" ? ar : fr);

/** « 21 bis » en français, « 21 مكرر » en arabe. */
export const articleLabel = (article: string, l: Locale) => (l === "ar" ? article.replace("bis", "مكرر") : article);

export function periodLabel(p: Period, l: Locale, form: "period" | "short" = "period"): string {
  return fill(getCalendrierDict(l)[form][p.kind], { q: p.trimestre ?? "", o: p.trimestre === 1 ? "1er" : `${p.trimestre}e`, y: p.annee });
}
