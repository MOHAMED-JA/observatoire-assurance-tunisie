import type { SiteLocale } from "./format";

const fr = {
  nom: "Note de réunion", bouton: "Note de réunion (Word)", titre: "Préparer une réunion", intro: "Choisissez une compagnie ou une branche. Vous recevez une note de deux pages au plus, à modifier dans Word : phrases, chiffres, sources et place pour vos notes.",
  choisir: "Compagnie ou branche", compagnies: "Compagnies", branches: "Branches", telecharger: "Télécharger la note", erreur: "La note n'a pas pu être créée. Vérifiez votre connexion, puis réessayez.",
  tete: "Note de réunion préparée le {date} avec l'Observatoire Assurance Tunisie. Document à compléter librement.",
  essentiel: "L'essentiel", nd: "Non disponible.", primes: "Primes émises", comptes: "Résultat et fonds propres", annee: "Année", primesCol: "Primes", evolution: "Évolution", part: "Part de marché", partBranche: "Part dans les affaires directes", rang: "Rang",
  net: "Résultat net", fonds: "Capitaux propres", roe: "ROE", compagnie: "Compagnie", premieres: "Premières compagnies en {y}", page: "page",
  questions: "Questions à poser", libre: "…", notes: "Notes et décisions", sources: "Sources",
  calculs: "Les évolutions, les parts et les ratios sont calculés par l'observatoire à partir des documents cités. Cette note ne contient aucun avis sur les compagnies.",
  bTaille: "En {y}, la branche a encaissé **{v} {u}** de primes, soit **{p} %** des affaires directes.", bEvo: "Ses primes ont évolué de **{v} %** en {y}, contre {m} % pour l'ensemble du marché.",
  bLong: "De {f} à {y}, elles sont passées de {a} {u} à leur niveau actuel : **{v} %** par an en moyenne.", bTrois: "En {y}, {n} compagnies vendent cette branche. Les trois premières réunissent **{p} %** des primes : {l}.",
  bRegle: "En {y}, les indemnisations réglées ont représenté **{v} %** des primes nettes. Elles portent aussi sur des sinistres d'années antérieures.",
  qPlus: "En {y}, les primes évoluent de {a} %, contre {b} % pour le marché. D'où vient cette avance : prix, nombre de contrats, nouveaux clients ?",
  qMoins: "En {y}, les primes évoluent de {a} %, contre {b} % pour le marché. Est-ce un choix de sélection, ou une perte de clients ?",
  qCombine: "Le ratio combiné non-vie de {y} est de {a} %, contre {b} % pour le marché. Quelle part vient des sinistres, et quelle part des frais ?",
  qBranche: "En {y}, {a} % des primes viennent de la branche « {b} ». Quel est le plan pour les autres branches ?", qGagne: "{c} a gagné {v} point de part de marché en {y}. Qu'est-ce qui l'explique ?",
};
type Dict = typeof fr;
const ar: Dict = {
  nom: "مذكرة اجتماع", bouton: "مذكرة اجتماع (Word)", titre: "التحضير لاجتماع", intro: "اختر شركة أو فرعا. تحصل على مذكرة من صفحتين على الأكثر قابلة للتعديل في Word: جمل وأرقام ومصادر ومكان لملاحظاتك.",
  choisir: "شركة أو فرع", compagnies: "الشركات", branches: "الفروع", telecharger: "تنزيل المذكرة", erreur: "تعذّر إنشاء المذكرة. تحقق من الاتصال ثم أعد المحاولة.",
  tete: "مذكرة اجتماع أُعدّت يوم {date} بواسطة مرصد التأمين في تونس. وثيقة قابلة للإكمال بحرية.",
  essentiel: "الأهم", nd: "غير متوفر.", primes: "الأقساط الصادرة", comptes: "النتيجة والأموال الذاتية", annee: "السنة", primesCol: "الأقساط", evolution: "التطور", part: "حصة السوق", partBranche: "الحصة من العمليات المباشرة", rang: "المرتبة",
  net: "النتيجة الصافية", fonds: "الأموال الذاتية", roe: "مردودية الأموال الذاتية", compagnie: "الشركة", premieres: "أولى الشركات سنة {y}", page: "صفحة",
  questions: "أسئلة للطرح", libre: "…", notes: "ملاحظات وقرارات", sources: "المصادر",
  calculs: "التطور والحصص والنسب من حساب المرصد انطلاقا من الوثائق المذكورة. لا تتضمن هذه المذكرة أي رأي في الشركات.",
  bTaille: "في سنة {y}، بلغت أقساط الفرع **{v} {u}**، أي **{p} %** من العمليات المباشرة.", bEvo: "تطورت أقساطه بنسبة **{v} %** سنة {y}، مقابل {m} % لكامل السوق.",
  bLong: "من {f} إلى {y}، مرّت الأقساط من {a} {u} إلى مستواها الحالي: **{v} %** سنويا في المتوسط.", bTrois: "في سنة {y}، عدد الشركات التي تبيع هذا الفرع: {n}. تجمع الثلاث الأولى **{p} %** من الأقساط: {l}.",
  bRegle: "في سنة {y}، مثّلت التعويضات المدفوعة **{v} %** من الأقساط الصافية. وتخص أيضا حوادث سنوات سابقة.",
  qPlus: "في سنة {y}، تطورت الأقساط بنسبة {a} % مقابل {b} % للسوق. ما مصدر هذا التقدم: الأسعار أم عدد العقود أم حرفاء جدد؟",
  qMoins: "في سنة {y}، تطورت الأقساط بنسبة {a} % مقابل {b} % للسوق. هل هو اختيار في انتقاء المخاطر أم فقدان حرفاء؟",
  qCombine: "النسبة المجمعة لغير الحياة سنة {y} هي {a} % مقابل {b} % للسوق. ما نصيب الحوادث وما نصيب المصاريف؟",
  qBranche: "في سنة {y}، يأتي {a} % من الأقساط من فرع «{b}». ما الخطة بالنسبة إلى الفروع الأخرى؟", qGagne: "كسبت {c} {v} نقطة من حصة السوق سنة {y}. ما تفسير ذلك؟",
};
const en: Dict = {
  nom: "Meeting note", bouton: "Meeting note (Word)", titre: "Prepare a meeting", intro: "Choose a company or a line of business. You get a note of two pages at most, to edit in Word: sentences, figures, sources and room for your notes.",
  choisir: "Company or line", compagnies: "Companies", branches: "Lines of business", telecharger: "Download the note", erreur: "The note could not be created. Check your connection, then try again.",
  tete: "Meeting note prepared on {date} with the Tunisia Insurance Observatory. Edit it freely.",
  essentiel: "Key points", nd: "Not available.", primes: "Written premiums", comptes: "Net result and equity", annee: "Year", primesCol: "Premiums", evolution: "Change", part: "Market share", partBranche: "Share of direct business", rang: "Rank",
  net: "Net result", fonds: "Equity", roe: "ROE", compagnie: "Company", premieres: "Largest companies in {y}", page: "page",
  questions: "Questions to ask", libre: "…", notes: "Notes and decisions", sources: "Sources",
  calculs: "Changes, shares and ratios are calculated by the observatory from the documents cited. This note contains no opinion on the companies.",
  bTaille: "In {y}, the line wrote **{v} {u}** of premiums, or **{p}%** of direct business.", bEvo: "Its premiums changed by **{v}%** in {y}, against {m}% for the whole market.",
  bLong: "From {f} to {y}, they went from {a} {u} to their current level: **{v}%** a year on average.", bTrois: "In {y}, {n} companies sell this line. The three largest hold **{p}%** of premiums: {l}.",
  bRegle: "In {y}, claims paid came to **{v}%** of net premiums. They also relate to claims from earlier years.",
  qPlus: "In {y}, premiums changed by {a}%, against {b}% for the market. Where does this lead come from: prices, number of policies, new customers?",
  qMoins: "In {y}, premiums changed by {a}%, against {b}% for the market. Is it a choice of risk selection, or a loss of customers?",
  qCombine: "The {y} non-life combined ratio is {a}%, against {b}% for the market. How much comes from claims, and how much from expenses?",
  qBranche: "In {y}, {a}% of premiums came from the “{b}” line. What is the plan for the other lines?", qGagne: "{c} gained {v} points of market share in {y}. What explains it?",
};
export const getNoteDict = (l: SiteLocale): Dict => (l === "ar" ? ar : l === "en" ? en : fr);
