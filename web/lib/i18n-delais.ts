import type { EcheanceId, SituationId } from "./delais";
import type { SiteLocale } from "./format";

export interface DelaisDict {
  titre: string; intro: string; quoi: string; reste: string; aujourdhui: string; passe: string; article: string; agenda: string; ouvres: string; avis: string;
  situations: Record<SituationId, [nom: string, date: string]>;
  echeances: Record<EcheanceId, [titre: string, detail: string]>;
}
const fr: DelaisDict = {
  titre: "Calculez votre délai", intro: "Choisissez votre situation et une date. La dernière limite s'affiche, avec l'article de loi.", quoi: "Votre situation",
  reste: "Il reste {n} jours", aujourdhui: "C'est aujourd'hui", passe: "Passé depuis {n} jours", article: "Article {n}", agenda: "Ajouter à mon agenda",
  ouvres: "Les samedis et dimanches ne sont pas comptés. Les jours fériés le sont : la vraie limite peut donc être un peu plus tard, jamais plus tôt.",
  avis: "Votre contrat peut allonger certains délais. Un délai peut aussi être suspendu ou repartir de zéro. En cas de doute, agissez avant la date affichée et demandez l'avis d'un juriste.",
  situations: {
    sinistre: ["J'ai un sinistre", "Jour où vous avez appris le sinistre"], vol: ["On m'a volé quelque chose", "Jour où vous avez découvert le vol"], betail: ["J'ai perdu du bétail", "Jour où vous l'avez su"],
    blesse: ["J'ai été blessé dans un accident de la route", "Jour où vous avez connu votre dommage ou son auteur"], nonAssure: ["Le responsable de mon accident est inconnu ou non assuré", "Jour où vous l'avez appris"],
    pv: ["J'ai reçu le procès-verbal d'enquête de mon accident", "Jour où vous l'avez reçu"], reclamation: ["J'ai envoyé ma réclamation amiable à l'assureur", "Date de la réclamation"], transaction: ["J'ai signé l'accord amiable avec l'assureur", "Date du procès-verbal de transaction"],
    impaye: ["Une prime est restée impayée", "Date d'envoi de la mise en demeure"], resilier: ["Je veux résilier mon contrat à l'échéance", "Date de l'échéance annuelle"], changement: ["Mon risque a changé (travaux, nouvel usage…)", "Jour où vous l'avez su"], vente: ["J'ai vendu mon véhicule", "Date de la vente"],
  },
  echeances: {
    declarer: ["Déclarer le sinistre", "Cinq jours ouvrés au plus. Écrivez, et gardez une preuve."], declarerVol: ["Déclarer le vol à l'assureur", "Deux jours ouvrés au plus. Portez aussi plainte tout de suite."], declarerBetail: ["Déclarer la perte", "Vingt-quatre heures au plus."],
    agir: ["Agir contre l'assureur", "Deux ans. Une lettre recommandée avec accusé de réception, ou la désignation d'un expert, fait repartir le délai de zéro (article 15)."], agirRoute: ["Agir en justice", "Trois ans pour toute action née d'un accident de la circulation."],
    saisir: ["Demander la garantie des victimes", "Trois ans, par lettre recommandée ou tout moyen écrit. Ensuite, le droit est perdu."], reclamer: ["Envoyer la réclamation amiable", "Un mois au plus, par lettre recommandée ou tout moyen écrit."], offre: ["Recevoir l'offre de l'assureur", "Six mois au plus. Le délai est suspendu tant que le dossier est incomplet."],
    payer: ["Recevoir le paiement", "Trente jours au plus. Ensuite, des intérêts majorés courent."], suspension: ["La garantie est suspendue", "Vingt jours après l'envoi de la lettre. Payer avant cette date évite la suspension."], resiliation: ["L'assureur peut résilier", "Dix jours après la suspension, si la prime reste impayée."],
    prevenir: ["Prévenir l'assureur, au plus tard", "Deux mois au moins avant l'échéance : lettre recommandée, huissier, ou déclaration à ses bureaux contre récépissé. Ne vaut pas pour l'assurance vie."], signaler: ["Signaler le changement", "Huit jours, par lettre recommandée."],
    suspendu: ["Le contrat est suspendu", "Dix jours après la vente. Informez l'assureur de la date par lettre recommandée."], fini: ["Le contrat prend fin", "Deux mois après la vente, sauf accord entre l'assureur et l'acheteur."],
  },
};
const ar: DelaisDict = {
  titre: "احسب أجلك", intro: "اختر وضعيتك وتاريخا. يظهر آخر أجل مع الفصل القانوني.", quoi: "وضعيتك",
  reste: "الأيام المتبقية: {n}", aujourdhui: "الأجل اليوم", passe: "انقضى الأجل منذ (بالأيام): {n}", article: "الفصل {n}", agenda: "إضافة إلى رزنامتي",
  ouvres: "لا تُحتسب أيام السبت والأحد. أما أيام العطل فتُحتسب: لذلك قد يكون الأجل الحقيقي أبعد قليلا، ولا يكون أقرب أبدا.",
  avis: "يمكن للعقد أن يمدّد بعض الآجال، كما يمكن أن يُعلّق الأجل أو يبدأ من جديد. عند الشك، تصرّف قبل التاريخ المعروض واستشر رجل قانون.",
  situations: {
    sinistre: ["وقع لي حادث", "يوم علمك بالحادث"], vol: ["تعرّضت لسرقة", "يوم اكتشاف السرقة"], betail: ["نفقت ماشيتي", "يوم علمك بذلك"],
    blesse: ["أُصبت في حادث مرور", "يوم علمك بالضرر أو بالمتسبب فيه"], nonAssure: ["المسؤول عن الحادث مجهول أو غير مؤمَّن", "يوم علمك بذلك"],
    pv: ["تسلّمت محضر البحث في حادثي", "يوم التسلّم"], reclamation: ["أرسلت مطلب التسوية الودية إلى المؤمِّن", "تاريخ المطلب"], transaction: ["أمضيت الاتفاق الودي مع المؤمِّن", "تاريخ محضر الصلح"],
    impaye: ["بقي قسط دون دفع", "تاريخ إرسال الإنذار"], resilier: ["أريد فسخ العقد عند حلول أجله", "تاريخ الأجل السنوي"], changement: ["تغيّر الخطر (أشغال، استعمال جديد…)", "يوم علمك بذلك"], vente: ["بعت سيارتي", "تاريخ البيع"],
  },
  echeances: {
    declarer: ["التصريح بالحادث", "خمسة أيام عمل على الأكثر. اكتب واحتفظ بدليل."], declarerVol: ["التصريح بالسرقة للمؤمِّن", "يوما عمل على الأكثر. قدّم شكاية فورا أيضا."], declarerBetail: ["التصريح بالخسارة", "أربع وعشرون ساعة على الأكثر."],
    agir: ["مقاضاة المؤمِّن", "سنتان. رسالة مضمونة الوصول مع الإعلام بالبلوغ، أو تعيين خبير، تجعل الأجل يبدأ من جديد (الفصل 15)."], agirRoute: ["التقاضي", "ثلاث سنوات لكل دعوى ناتجة عن حادث مرور."],
    saisir: ["طلب ضمان ضحايا الحوادث", "ثلاث سنوات، برسالة مضمونة الوصول أو بأي وسيلة كتابية. بعدها يسقط الحق."], reclamer: ["إرسال مطلب التسوية الودية", "شهر على الأكثر، برسالة مضمونة الوصول أو بأي وسيلة كتابية."], offre: ["تلقّي عرض المؤمِّن", "ستة أشهر على الأكثر. يُعلّق الأجل ما دام الملف غير مكتمل."],
    payer: ["تلقّي التعويض", "ثلاثون يوما على الأكثر. بعدها تسري فوائد مرفّعة."], suspension: ["يُعلّق الضمان", "بعد عشرين يوما من إرسال الرسالة. الدفع قبل هذا التاريخ يمنع التعليق."], resiliation: ["يمكن للمؤمِّن الفسخ", "بعد عشرة أيام من التعليق إذا بقي القسط دون دفع."],
    prevenir: ["آخر أجل لإعلام المؤمِّن", "شهران على الأقل قبل الأجل: رسالة مضمونة الوصول أو عدل منفذ أو تصريح بمكاتبه مقابل وصل. لا ينطبق على التأمين على الحياة."], signaler: ["الإعلام بالتغيير", "ثمانية أيام، برسالة مضمونة الوصول."],
    suspendu: ["يُعلّق العقد", "بعد عشرة أيام من البيع. أعلم المؤمِّن بالتاريخ برسالة مضمونة الوصول."], fini: ["ينتهي العقد", "بعد شهرين من البيع، ما لم يتفق المؤمِّن والمشتري."],
  },
};
const en: DelaisDict = {
  titre: "Work out your deadline", intro: "Choose your situation and a date. The last day appears, with the legal article.", quoi: "Your situation",
  reste: "Days left: {n}", aujourdhui: "It is today", passe: "Days since it passed: {n}", article: "Article {n}", agenda: "Add to my calendar",
  ouvres: "Saturdays and Sundays are not counted. Public holidays are: the real deadline may therefore be slightly later, never earlier.",
  avis: "Your policy may extend some deadlines. A deadline can also be suspended or start again. If in doubt, act before the date shown and ask a lawyer.",
  situations: {
    sinistre: ["I have a claim", "Day you learned of the loss"], vol: ["Something was stolen from me", "Day you discovered the theft"], betail: ["I lost livestock", "Day you learned of it"],
    blesse: ["I was injured in a road accident", "Day you knew of the injury or who caused it"], nonAssure: ["The person at fault is unknown or uninsured", "Day you learned this"],
    pv: ["I received the police report on my accident", "Day you received it"], reclamation: ["I sent my out-of-court claim to the insurer", "Date of the claim"], transaction: ["I signed the settlement with the insurer", "Date of the settlement record"],
    impaye: ["A premium was not paid", "Date the formal notice was sent"], resilier: ["I want to cancel my policy at its anniversary", "Annual expiry date"], changement: ["My risk has changed (building work, new use…)", "Day you learned of it"], vente: ["I sold my vehicle", "Date of the sale"],
  },
  echeances: {
    declarer: ["Report the loss", "Five working days at most. Write, and keep proof."], declarerVol: ["Report the theft to the insurer", "Two working days at most. File a police complaint straight away too."], declarerBetail: ["Report the loss", "Twenty-four hours at most."],
    agir: ["Take action against the insurer", "Two years. A registered letter with acknowledgement of receipt, or the appointment of an expert, restarts the period (article 15)."], agirRoute: ["Go to court", "Three years for any action arising from a road accident."],
    saisir: ["Claim from the victims' guarantee scheme", "Three years, by registered letter or any written means. After that the right is lost."], reclamer: ["Send the out-of-court claim", "One month at most, by registered letter or any written means."], offre: ["Receive the insurer's offer", "Six months at most. The period is suspended while the file is incomplete."],
    payer: ["Receive the payment", "Thirty days at most. After that, increased interest runs."], suspension: ["Cover is suspended", "Twenty days after the letter is sent. Paying before this date avoids the suspension."], resiliation: ["The insurer may cancel", "Ten days after the suspension, if the premium is still unpaid."],
    prevenir: ["Notify the insurer by", "At least two months before expiry: registered letter, bailiff, or a statement at its offices against a receipt. Does not apply to life insurance."], signaler: ["Report the change", "Eight days, by registered letter."],
    suspendu: ["The policy is suspended", "Ten days after the sale. Tell the insurer the date by registered letter."], fini: ["The policy ends", "Two months after the sale, unless the insurer and the buyer agree otherwise."],
  },
};
export const getDelaisDict = (l: SiteLocale): DelaisDict => ({ fr, ar, en })[l];
