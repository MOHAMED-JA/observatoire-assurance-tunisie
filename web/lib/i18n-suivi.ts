import type { SiteLocale } from "./format";

/** Suivi personnel du Grand Livre : reprise de lecture et cartes de révision. */
export interface SuiviDict {
  suivi: string; reprendre: string; chapitre: string; lus: string; lu: string; marquer: string; appareil: string;
  cartes: string; cartesIntro: string; aRevoir: string; aucune: string; retenues: string; theme: string; tous: string; commencer: string; reponse: string; rate: string; su: string; reste: string; fin: string; finDetail: string; encore: string; arreter: string; rienDePlus: string; effacer: string; confirmer: string; section: string; premiere: string;
}
const fr: SuiviDict = {
  suivi: "Votre lecture", reprendre: "Reprendre ma lecture", chapitre: "Chapitre {n}", lus: "Chapitres lus : {n} sur {t}", lu: "Chapitre lu", marquer: "Marquer ce chapitre comme lu", appareil: "Votre avancée reste sur cet appareil.",
  cartes: "Cartes de révision", cartesIntro: "Une question, vous répondez de tête, puis vous vérifiez. Une carte ratée revient tout de suite. Une carte sue revient après 1, 3, 7, 16, puis 35 jours.", aRevoir: "À revoir aujourd'hui : {n}", aucune: "Aucune carte à revoir aujourd'hui", retenues: "Retenues : {n} sur {t}", theme: "Thème", tous: "Tout le livre", commencer: "Commencer une séance", reponse: "Voir la réponse", rate: "À revoir", su: "Je savais", reste: "Cartes restantes : {n}", fin: "Séance terminée", finDetail: "Sues du premier coup : {n} sur {t}.", encore: "Une autre séance", arreter: "Arrêter", rienDePlus: "Vous avez tout vu dans ce thème. Revenez demain, ou choisissez un autre thème.", effacer: "Effacer mes cartes", confirmer: "Oui, tout effacer", section: "Relire la section {n}", premiere: "Nouvelle carte",
};
const ar: SuiviDict = {
  suivi: "قراءتك", reprendre: "متابعة القراءة", chapitre: "الفصل {n}", lus: "الفصول المقروءة: {n} من {t}", lu: "تمت قراءة الفصل", marquer: "وضع علامة مقروء على هذا الفصل", appareil: "يبقى تقدّمك محفوظا على هذا الجهاز.",
  cartes: "بطاقات المراجعة", cartesIntro: "سؤال تجيب عنه من الذاكرة ثم تتحقق. البطاقة التي أخطأت فيها تعود فورا. والبطاقة التي عرفتها تعود بعد 1 ثم 3 ثم 7 ثم 16 ثم 35 يوما.", aRevoir: "للمراجعة اليوم: {n}", aucune: "لا توجد بطاقات للمراجعة اليوم", retenues: "المحفوظة: {n} من {t}", theme: "الموضوع", tous: "الكتاب كله", commencer: "بدء حصة", reponse: "إظهار الجواب", rate: "للمراجعة", su: "كنت أعرف", reste: "البطاقات المتبقية: {n}", fin: "انتهت الحصة", finDetail: "المعروفة من أول مرة: {n} من {t}.", encore: "حصة أخرى", arreter: "إيقاف", rienDePlus: "اطلعت على كل بطاقات هذا الموضوع. عد غدا أو اختر موضوعا آخر.", effacer: "مسح بطاقاتي", confirmer: "نعم، مسح الكل", section: "إعادة قراءة القسم {n}", premiere: "بطاقة جديدة",
};
const en: SuiviDict = {
  suivi: "Your reading", reprendre: "Resume reading", chapitre: "Chapter {n}", lus: "Chapters read: {n} of {t}", lu: "Chapter read", marquer: "Mark this chapter as read", appareil: "Your progress stays on this device.",
  cartes: "Flashcards", cartesIntro: "Read the question, answer from memory, then check. A missed card comes back straight away. A known card comes back after 1, 3, 7, 16, then 35 days.", aRevoir: "Due today: {n}", aucune: "No cards due today", retenues: "Learned: {n} of {t}", theme: "Topic", tous: "The whole book", commencer: "Start a session", reponse: "Show the answer", rate: "Review again", su: "I knew it", reste: "Cards left: {n}", fin: "Session finished", finDetail: "Known at first try: {n} of {t}.", encore: "Another session", arreter: "Stop", rienDePlus: "You have seen every card in this topic. Come back tomorrow, or choose another topic.", effacer: "Clear my cards", confirmer: "Yes, clear everything", section: "Read section {n} again", premiere: "New card",
};
export const getSuiviDict = (l: SiteLocale): SuiviDict => ({ fr, ar, en })[l];
