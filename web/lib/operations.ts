/** Grandes opérations des compagnies, suivies étape par étape d'après leurs communiqués officiels. Une étape n'est « faite »
 *  que si une source publiée l'établit (`fait`) ; une période passée sans annonce est dite « à confirmer », jamais « faite ». */
import type { SiteLocale } from "./format";

type Tx = Record<SiteLocale, string>;
/** `de` et `a` : jours (AAAA-MM-JJ), ou mois (AAAA-MM) quand la compagnie n'annonce qu'un mois. */
export interface Etape { id: string; de: string; a?: string; fait?: boolean; titre: Tx; detail: Tx }
export interface Operation { id: string; societes: number[]; titre: Tx; resume: Tx; chiffres: { label: Tx; valeur: Tx }[]; etapes: Etape[]; source: { nom: Tx; url: string; date: string } }
export type Statut = "fait" | "enCours" | "prevu" | "aConfirmer";

export const OPERATIONS: Operation[] = [{
  id: "star-alyssa-vie", societes: [5],
  titre: { fr: "STAR : transfert du portefeuille vie à Alyssa Vie", ar: "ستار: تحويل محفظة التأمين على الحياة إلى Alyssa Vie", en: "STAR: transfer of the life portfolio to Alyssa Vie" },
  resume: {
    fr: "La STAR sépare l'assurance vie de l'assurance non-vie. Ses contrats vie et capitalisation passent à Alyssa Vie, une filiale qu'elle détient à 99,9996 %. La garantie décès des contrats groupe maladie reste à la STAR.",
    ar: "تفصل ستار التأمين على الحياة عن بقية فروع التأمين. تنتقل عقود التأمين على الحياة والرسملة إلى Alyssa Vie، وهي شركة فرعية تملك ستار 99,9996 % من رأس مالها. ويبقى ضمان الوفاة المدرج في عقود التأمين الجماعي على المرض لدى ستار.",
    en: "STAR is separating life insurance from non-life insurance. Its life and savings contracts move to Alyssa Vie, a subsidiary in which it holds 99.9996%. The death cover included in group health contracts stays with STAR.",
  },
  chiffres: [
    { label: { fr: "Provisions techniques vie au 30/06/2026", ar: "المدخرات الفنية للتأمين على الحياة في 30/06/2026", en: "Life technical provisions at 30/06/2026" }, valeur: { fr: "182 030 758 DT, soit 16,8 % du total", ar: "182 030 758 د.ت، أي 16,8 % من المجموع", en: "TND 182,030,758, or 16.8% of the total" } },
    { label: { fr: "Résultat technique vie au 30/06/2026", ar: "النتيجة الفنية للتأمين على الحياة في 30/06/2026", en: "Life technical result at 30/06/2026" }, valeur: { fr: "9 487 904 DT", ar: "9 487 904 د.ت", en: "TND 9,487,904" } },
    { label: { fr: "Capital d'Alyssa Vie", ar: "رأس مال Alyssa Vie", en: "Alyssa Vie's share capital" }, valeur: { fr: "15 000 000 DT", ar: "15 000 000 د.ت", en: "TND 15,000,000" } },
  ],
  etapes: [
    { id: "conseil", de: "2026-12-01", fait: true, titre: { fr: "Le conseil d'administration de la STAR autorise l'opération", ar: "مجلس إدارة ستار يرخص في العملية", en: "STAR's board of directors authorises the operation" }, detail: { fr: "Opération approuvée lors de la réunion du 1er décembre 2026.", ar: "تمت الموافقة في اجتماع 1 ديسمبر 2026.", en: "Approved at the meeting of 1 December 2026." } },
    { id: "jort", de: "2026-12-15", fait: true, titre: { fr: "Avis publié au Journal officiel (JORT n° 153)", ar: "نشر الإعلان بالرائد الرسمي (عدد 153)", en: "Notice published in the Official Gazette (JORT No. 153)" }, detail: { fr: "La publication ouvre le délai de trois mois de l'article 64 du code des assurances.", ar: "يفتح النشر أجل الثلاثة أشهر المنصوص عليه بالفصل 64 من مجلة التأمين.", en: "Publication opens the three-month period set by Article 64 of the Insurance Code." } },
    { id: "cmf", de: "2026-12-30", fait: true, titre: { fr: "Communiqué de presse publié par le CMF", ar: "بلاغ صحفي منشور لدى هيئة السوق المالية", en: "Press release published by the CMF" }, detail: { fr: "La STAR informe ses actionnaires et le public, et donne le calendrier indicatif.", ar: "تعلم ستار مساهميها والعموم وتقدم الرزنامة التقديرية.", en: "STAR informs its shareholders and the public, and gives an indicative timetable." } },
    { id: "assures", de: "2026-12-15", a: "2027-03-15", titre: { fr: "Information des assurés", ar: "إعلام المؤمن لهم", en: "Informing policyholders" }, detail: { fr: "Formalités d'information prévues par l'article 64 du code des assurances.", ar: "إجراءات الإعلام المنصوص عليها بالفصل 64 من مجلة التأمين.", en: "Information formalities required by Article 64 of the Insurance Code." } },
    { id: "convention", de: "2027-03", titre: { fr: "Approbation de la convention de transfert", ar: "المصادقة على اتفاقية التحويل", en: "Approval of the transfer agreement" }, detail: { fr: "Par les organes de gouvernance de la STAR et d'Alyssa Vie, sur rapports spéciaux de leurs commissaires aux comptes.", ar: "من قبل هياكل الحوكمة في ستار وAlyssa Vie، بناء على تقارير خاصة لمراقبي الحسابات.", en: "By the governing bodies of STAR and Alyssa Vie, based on special reports by their statutory auditors." } },
    { id: "dossier", de: "2027-03", a: "2027-04", titre: { fr: "Dépôt du dossier au Comité général des assurances (CGA)", ar: "إيداع الملف لدى الهيئة العامة للتأمين", en: "Filing with the General Insurance Committee (CGA)" }, detail: { fr: "Soumission officielle de la demande d'approbation du transfert.", ar: "تقديم طلب الموافقة على التحويل رسميا.", en: "Official submission of the request to approve the transfer." } },
    { id: "ministre", de: "2027-04", a: "2027-05", titre: { fr: "Approbation du ministre chargé des finances et transfert effectif", ar: "موافقة الوزير المكلف بالمالية والتحويل الفعلي", en: "Approval by the Minister of Finance and actual transfer" }, detail: { fr: "Le portefeuille vie passe alors à Alyssa Vie.", ar: "تنتقل عندها محفظة التأمين على الحياة إلى Alyssa Vie.", en: "The life portfolio then moves to Alyssa Vie." } },
  ],
  source: { nom: { fr: "Communiqué de la STAR publié par le CMF", ar: "بلاغ ستار المنشور لدى هيئة السوق المالية", en: "STAR press release published by the CMF" }, url: "https://www.cmf.tn/sites/default/files/pdfs/emetteurs/communiques/star_communique_de_presse_30.12.2026.pdf", date: "2026-12-30" },
}];

/** Statut d'une étape au jour `today` (AAAA-MM-JJ). Un mois seul commence le 1er et finit avec lui. */
export function statut(e: Etape, today: string): Statut {
  if (e.fait) return "fait";
  const day = (x: string) => today.slice(0, x.length);
  if (day(e.de) < e.de) return "prevu";
  const end = e.a ?? e.de;
  return day(end) > end ? "aConfirmer" : "enCours";
}

export const OPERATIONS_TXT: Record<SiteLocale, { tab: string; statut: Record<Statut, string>; avance: string; note: string; fiche: string; range: string; newTab: string }> = {
  fr: { tab: "Opérations", statut: { fait: "Fait", enCours: "En cours", prevu: "Prévu", aConfirmer: "À confirmer" }, avance: "{n} étapes faites sur {t}", fiche: "Chiffres de {s}", range: "{a} – {b}", newTab: "(nouvel onglet)", note: "Les dates à venir sont le calendrier indicatif de la compagnie. Une étape n'est marquée « Fait » que lorsqu'un document publié l'établit ; une période dépassée sans annonce est marquée « À confirmer »." },
  ar: { tab: "العمليات", statut: { fait: "أُنجز", enCours: "جارٍ", prevu: "مبرمج", aConfirmer: "في انتظار التأكيد" }, avance: "أُنجزت {n} مراحل من {t}", fiche: "أرقام {s}", range: "{a} – {b}", newTab: "(علامة تبويب جديدة)", note: "التواريخ القادمة هي الرزنامة التقديرية للشركة. لا توسم مرحلة بعبارة «أُنجز» إلا إذا أثبتتها وثيقة منشورة، وتوسم الفترة المنقضية دون إعلان بعبارة «في انتظار التأكيد»." },
  en: { tab: "Operations", statut: { fait: "Done", enCours: "In progress", prevu: "Planned", aConfirmer: "To be confirmed" }, avance: "{n} of {t} steps done", fiche: "{s} figures", range: "{a} – {b}", newTab: "(new tab)", note: "Future dates are the company's indicative timetable. A step is marked “Done” only when a published document proves it; a period that has passed without an announcement is marked “To be confirmed”." },
};
