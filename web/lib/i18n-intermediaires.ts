// Section « Intermédiaires et experts » de la page Agents (FR/AR/EN).
import type { SiteLocale } from "./format";

const fr = {
  title: "Intermédiaires et experts : agents, courtiers, producteurs vie",
  intro: "Effectifs cités chaque année par le rapport annuel du Comité Général des Assurances. Le CGA ne publie pas de liste nominative des courtiers : seuls les nombres sont disponibles.",
  kpi: {
    total: "Intermédiaires en assurance",
    agents: "Agents généraux",
    courtiers: "Bureaux de courtage",
    producteurs: "Producteurs d'assurance vie",
    experts: "Experts inscrits",
    commissaires: "Commissaires d'avaries",
  },
  share: "Les agents représentent {pct} % des intermédiaires en {annee}.",
  chartAgents: "Agents et total des intermédiaires",
  chartOthers: "Courtiers et producteurs d'assurance vie",
  chartExperts: "Experts et commissaires d'avaries",
  table: "Tableau des effectifs par exercice",
  year: "Exercice",
  source: "Source",
  page: "rapport CGA {annee}, p. {page}",
  missing: "Exercices non disponibles (rapport non archivé ou texte illisible) : {list}.",
  expertsNote: "Le rapport écrit « près de » devant le nombre d'experts : c'est un ordre de grandeur publié par le CGA.",
  registers: "Les listes nominatives des experts, commissaires d'avaries et actuaires sont tenues par la FTUSA (articles 47 et 79 du code des assurances).",
  registersLink: "Registres sur le site de la FTUSA",
  exportLabel: "Exporter",
};

export type IntermediairesDict = typeof fr;

const ar: IntermediairesDict = {
  title: "الوسطاء والخبراء: الوكلاء والسماسرة ومنتجو تأمين الحياة",
  intro: "الأعداد التي يذكرها كل سنة التقرير السنوي للهيئة العامة للتأمين. لا تنشر الهيئة قائمة اسمية للسماسرة: الأعداد وحدها متوفرة.",
  kpi: {
    total: "وسطاء التأمين",
    agents: "الوكلاء العامون",
    courtiers: "مكاتب السمسرة",
    producteurs: "منتجو تأمين الحياة",
    experts: "الخبراء المرسمون",
    commissaires: "مندوبو العوارية",
  },
  share: "يمثل الوكلاء {pct} % من الوسطاء سنة {annee}.",
  chartAgents: "الوكلاء ومجموع الوسطاء",
  chartOthers: "السماسرة ومنتجو تأمين الحياة",
  chartExperts: "الخبراء ومندوبو العوارية",
  table: "جدول الأعداد حسب السنة",
  year: "السنة",
  source: "المصدر",
  page: "تقرير الهيئة {annee}، ص. {page}",
  missing: "سنوات غير متوفرة (تقرير غير مؤرشف أو نص غير مقروء): {list}.",
  expertsNote: "يكتب التقرير «قرابة» قبل عدد الخبراء: هو رقم تقريبي تنشره الهيئة.",
  registers: "القوائم الاسمية للخبراء ومندوبي العوارية والخبراء الاكتواريين تمسكها الجامعة التونسية لشركات التأمين (الفصلان 47 و79 من مجلة التأمين).",
  registersLink: "السجلات على موقع الجامعة",
  exportLabel: "تصدير",
};

const en: IntermediairesDict = {
  title: "Intermediaries and experts: agents, brokers, life producers",
  intro: "Numbers given every year in the annual report of the General Insurance Committee (CGA). The CGA publishes no list of brokers by name: only the numbers are available.",
  kpi: {
    total: "Insurance intermediaries",
    agents: "General agents",
    courtiers: "Brokerage firms",
    producteurs: "Life insurance producers",
    experts: "Registered loss adjusters",
    commissaires: "Marine claims surveyors",
  },
  share: "Agents make up {pct}% of intermediaries in {annee}.",
  chartAgents: "Agents and total intermediaries",
  chartOthers: "Brokers and life insurance producers",
  chartExperts: "Loss adjusters and marine claims surveyors",
  table: "Table of numbers by year",
  year: "Year",
  source: "Source",
  page: "CGA report {annee}, p. {page}",
  missing: "Years not available (report not archived or text unreadable): {list}.",
  expertsNote: "The report writes “nearly” before the number of loss adjusters: it is an order of magnitude published by the CGA.",
  registers: "The lists by name of loss adjusters, marine claims surveyors and actuaries are kept by the FTUSA (articles 47 and 79 of the Insurance Code).",
  registersLink: "Registers on the FTUSA website",
  exportLabel: "Export",
};

export function getIntermediairesDict(locale: SiteLocale): IntermediairesDict {
  return locale === "en" ? en : locale === "ar" ? ar : fr;
}
