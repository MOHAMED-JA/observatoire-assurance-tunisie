import type { SiteLocale } from "./format";

export interface JourDict {
  titre: string; debut: string; serie: (n: number) => string; record: (n: number) => string; juste: string; faux: string; bonne: string; votre: string; vide: string;
  lire: (n: number) => string; semaine: string; demain: string; note: string;
}
const fr: JourDict = {
  titre: "Question du jour", debut: "Commencez votre série", serie: (n) => (n === 1 ? "1 jour" : `${n} jours de suite`), record: (n) => `(record : ${n})`,
  juste: "Bonne réponse.", faux: "Ce n'est pas la bonne réponse.", bonne: "Bonne réponse", votre: "Votre réponse", vide: "Pas de réponse",
  lire: (n) => `Lire l'explication, chapitre ${n}`, semaine: "Vos sept derniers jours", demain: "Revenez demain pour la prochaine question.", note: "Une question par jour, la même pour tous. Vos réponses restent sur cet appareil.",
};
const ar: JourDict = {
  titre: "سؤال اليوم", debut: "ابدأ سلسلتك", serie: (n) => (n === 1 ? "يوم واحد" : n === 2 ? "يومان متتاليان" : n <= 10 ? `${n} أيام متتالية` : `${n} يوما متتاليا`), record: (n) => `(أفضل سلسلة: ${n})`,
  juste: "إجابة صحيحة.", faux: "ليست الإجابة الصحيحة.", bonne: "الإجابة الصحيحة", votre: "إجابتك", vide: "دون إجابة",
  lire: (n) => `قراءة الشرح، الفصل ${n}`, semaine: "أيامك السبعة الأخيرة", demain: "عد غدا للسؤال القادم.", note: "سؤال واحد كل يوم بالفرنسية، وهو نفسه للجميع. تبقى إجاباتك على هذا الجهاز.",
};
const en: JourDict = {
  titre: "Question of the day", debut: "Start your streak", serie: (n) => (n === 1 ? "1 day" : `${n} days in a row`), record: (n) => `(best: ${n})`,
  juste: "Correct.", faux: "Not the right answer.", bonne: "Correct answer", votre: "Your answer", vide: "No answer",
  lire: (n) => `Read the explanation, chapter ${n}`, semaine: "Your last seven days", demain: "Come back tomorrow for the next question.", note: "One question a day, in French, the same for everyone. Your answers stay on this device.",
};
export const getJourDict = (l: SiteLocale): JourDict => ({ fr, ar, en })[l];
