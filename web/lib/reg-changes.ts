// Changements faits à un texte depuis la copie que publie la source : libellés FR, AR et EN.
import { fmtDayLong, type SiteLocale } from "./format";
import type { RegChange } from "./types";

const fr = {
  badge: { modifie: "Modifié depuis", abroge: "Abrogé" },
  title: { modifie: "Ce texte a changé depuis", abroge: "Ce texte n'est plus en vigueur" },
  intro: {
    modifie: "La copie ci-dessous est antérieure aux changements suivants, relevés dans le code des assurances publié par le CGA :",
    abroge: "Il reste ici pour connaître l'ancienne règle.",
  },
  all: "Dans tout le texte",
  article: "Article {n}", first: "premier",
  nature: { remplace: "remplacé", modifie: "modifié", complete: "complété", ajoute: "ajouté", abroge: "Abrogé" },
  by: "{what} par {act}", byArticle: "l'article {n} {act}",
  only: { fr: "manque dans la copie en français", ar: "manque dans la copie en arabe" },
  read: "Lire la version à jour", readRepeal: "Lire le texte qui l'abroge",
  acts: { arrete: "l'arrêté", decret: "le décret", decret_gouvernemental: "le décret gouvernemental", loi: "la loi", decision: "la décision" } as Record<string, string>,
  ofActs: { arrete: "de l'arrêté", decision: "de la décision" } as Record<string, string>,
  number: " n° {n}", date: " du {d}",
};

const ar: typeof fr = {
  badge: { modifie: "نُقّح لاحقا", abroge: "ملغى" },
  title: { modifie: "تغيّر هذا النص لاحقا", abroge: "لم يعد هذا النص ساري المفعول" },
  intro: {
    modifie: "النسخة المنشورة أدناه سابقة للتغييرات التالية، كما وردت في مجلة التأمين التي تنشرها الهيئة العامة للتأمين:",
    abroge: "بقي هنا للاطلاع على القاعدة القديمة.",
  },
  all: "في كامل النص",
  article: "الفصل {n}", first: "الأول",
  nature: { remplace: "عُوّض", modifie: "نُقّح", complete: "تُمّم", ajoute: "أُضيف", abroge: "أُلغي" },
  by: "{what} {act}", byArticle: "بالفصل {n} {act}",
  only: { fr: "ينقص في النسخة الفرنسية", ar: "ينقص في النسخة العربية" },
  read: "قراءة النص المحيّن", readRepeal: "قراءة النص الذي ألغاه",
  acts: { arrete: "بالقرار", decret: "بالأمر", decret_gouvernemental: "بالأمر الحكومي", loi: "بالقانون", decision: "بالمقرر" },
  ofActs: { arrete: "من القرار", decision: "من المقرر" },
  number: " عدد {n} لسنة {y}", date: " المؤرخ في {d}",
};

const en: typeof fr = {
  badge: { modifie: "Amended since", abroge: "Repealed" },
  title: { modifie: "This text has changed since", abroge: "This text is no longer in force" },
  intro: {
    modifie: "The copy below predates the following changes, taken from the insurance code published by the CGA:",
    abroge: "It is kept here to show the former rule.",
  },
  all: "Throughout the text",
  article: "Article {n}", first: "1",
  nature: { remplace: "replaced", modifie: "amended", complete: "supplemented", ajoute: "added", abroge: "Repealed" },
  by: "{what} by {act}", byArticle: "article {n} {act}",
  only: { fr: "missing from the French copy", ar: "missing from the Arabic copy" },
  read: "Read the up-to-date version", readRepeal: "Read the text that repeals it",
  acts: { arrete: "the order", decret: "decree", decret_gouvernemental: "government decree", loi: "law", decision: "the decision" },
  ofActs: { arrete: "of the order", decision: "of the decision" },
  number: " No. {n}", date: " of {d}",
};

export const getRegChanges = (locale: SiteLocale) => ({ fr, ar, en })[locale];

const fill = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

function act(a: RegChange["acte"], names: Record<string, string>, locale: SiteLocale): string {
  const t = getRegChanges(locale), [y = "", n = ""] = (a.numero ?? "").split("-");
  const num = a.numero ? fill(t.number, locale === "ar" ? { n, y } : { n: a.numero }) : "";
  return `${names[a.type] ?? ""}${num}${a.date ? fill(t.date, { d: fmtDayLong(a.date, locale) }) : ""}`;
}

function article(n: string, locale: SiteLocale): string {
  const t = getRegChanges(locale);
  return fill(t.article, { n: n === "1" ? t.first : locale === "ar" ? n.replace(" bis", " مكرر") : n });
}

/** « Article 5 : remplacé par l'arrêté du 5 janvier 2009 » : article touché, puis changement et précision éventuelle.
 *  `copies` : langues dans lesquelles la source publie le texte ; dit laquelle est en retard si l'autre est à jour. */
export function changeLine(c: RegChange, locale: SiteLocale, copies: ("fr" | "ar")[]): { what: string; how: string } {
  const t = getRegChanges(locale);
  if (c.nature === "abroge") {
    // l'article cité est alors celui du texte qui abroge
    const by = c.article ? fill(t.byArticle, { n: c.article, act: act(c.acte, t.ofActs, locale) }) : act(c.acte, t.acts, locale);
    return { what: "", how: fill(t.by, { what: t.nature.abroge, act: by }) };
  }
  const late = copies.filter((l) => c.langues.includes(l));
  const notes = [c.precision?.[locale], late.length === 1 && copies.length === 2 ? t.only[late[0]!] : undefined].filter(Boolean);
  const comma = locale === "ar" ? "؛ " : locale === "fr" ? " ; " : "; ";
  return {
    what: c.article ? [article(c.article, locale), c.du?.[locale]].filter(Boolean).join(" ") : t.all,
    how: fill(t.by, { what: t.nature[c.nature], act: act(c.acte, t.acts, locale) }) + (notes.length ? ` (${notes.join(comma)})` : ""),
  };
}
