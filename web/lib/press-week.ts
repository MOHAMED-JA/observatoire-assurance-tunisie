/** « La semaine en bref » : nouvelles, avis, documents et textes datés des sept derniers jours, et le texte à partager. */
import { fmtDate, type SiteLocale } from "./format";
import { fill } from "./i18n-plus";
import { pressTitle, type PressItem } from "./press";
import type { ChangeEvent } from "./types";

export interface Ligne { nom: string; texte: string; lang: string; date: string; url: string }
export interface Semaine { de: string; a: string; nouvelles: Ligne[]; avis: Ligne[]; documents: Ligne[]; textes: Ligne[] }
export const JOURS = 7;
const MAX = 170;

/** Titre de l'éditeur ; un titre vide de sens (« Communiqué de presse : STAR ») est remplacé par le début du texte, tel quel. */
export function resume(n: Pick<PressItem, "titre" | "extrait">): string {
  if (!/^communiqué( de presse)?\b/i.test(n.titre) || !n.extrait) return n.titre;
  const x = n.extrait;
  return x.length <= MAX ? x : `${x.slice(0, MAX).replace(/\s+\S*$/, "")}…`;
}

export function semaine(today: string, locale: SiteLocale, src: {
  press: PressItem[]; events: ChangeEvent[]; textes: { titre: string; lang: string; date: string | null; url: string }[];
  nom: (n: PressItem) => string; societe: (id: number | null) => string; label: (e: ChangeEvent) => string;
}): Semaine {
  const de = new Date(Date.parse(today) - (JOURS - 1) * 86_400_000).toISOString().slice(0, 10);
  const dans = <T extends { date: string | null }>(x: T): x is T & { date: string } => x.date !== null && x.date >= de && x.date <= today;
  const ligne = (n: PressItem & { date: string }): Ligne => {
    const t = pressTitle(n, locale);
    return { nom: src.nom(n), texte: t.text === n.titre ? resume(n) : t.text, lang: t.lang, date: n.date, url: n.url };
  };
  const press = src.press.filter(dans);
  return {
    de, a: today,
    nouvelles: press.filter((n) => !n.avis).map(ligne),
    avis: press.filter((n) => n.avis).map(ligne),
    // les rapports de la FTUSA et du CGA sont déjà annoncés dans leurs nouvelles
    documents: src.events.filter((e) => e.type !== "rapport" && e.type !== "actualite").filter(dans).map((e) => ({ nom: src.societe(e.company_id), texte: src.label(e), lang: "", date: e.date, url: e.url })),
    textes: src.textes.filter(dans).map((x) => ({ nom: "", texte: x.titre, lang: x.lang, date: x.date, url: x.url })),
  };
}
export const total = (s: Semaine) => s.nouvelles.length + s.avis.length + s.documents.length + s.textes.length;

export interface WeekDict {
  title: string; count: string; count1: string; none: string; nouvelles: string; avis: string; documents: string; textes: string; share: string; help: string; linkedin: string; whatsapp: string; copy: string; copied: string; head: string; foot: string; tags: string;
}
export const WEEK_TXT: Record<SiteLocale, WeekDict> = {
  fr: { title: "La semaine en bref", count: "{n} publications du {a} au {b}", count1: "1 publication du {a} au {b}", none: "Aucune publication du {a} au {b}", nouvelles: "Nouvelles", avis: "Avis et consultations", documents: "Comptes et indicateurs publiés", textes: "Textes de loi", share: "Texte prêt à partager", help: "Choisissez le réseau, copiez, collez. Les titres sont ceux des éditeurs.", linkedin: "LinkedIn", whatsapp: "WhatsApp", copy: "Copier", copied: "Copié", head: "Assurance en Tunisie : la semaine du {a} au {b}", foot: "Tous les liens officiels sur l'Observatoire Assurance Tunisie :", tags: "#Assurance #Tunisie" },
  ar: { title: "الأسبوع باختصار", count: "عدد المنشورات من {a} إلى {b}: {n}", count1: "منشور واحد من {a} إلى {b}", none: "لا توجد منشورات من {a} إلى {b}", nouvelles: "أخبار", avis: "إعلانات واستشارات", documents: "حسابات ومؤشرات منشورة", textes: "نصوص قانونية", share: "نص جاهز للمشاركة", help: "اختر الشبكة ثم انسخ وألصق. العناوين كما نشرها أصحابها.", linkedin: "LinkedIn", whatsapp: "WhatsApp", copy: "نسخ", copied: "تم النسخ", head: "التأمين في تونس: الأسبوع من {a} إلى {b}", foot: "كل الروابط الرسمية على مرصد التأمين في تونس:", tags: "#تأمين #تونس" },
  en: { title: "The week in brief", count: "{n} publications from {a} to {b}", count1: "1 publication from {a} to {b}", none: "No publication from {a} to {b}", nouvelles: "News", avis: "Notices and tenders", documents: "Accounts and indicators published", textes: "Legal texts", share: "Text ready to share", help: "Choose the network, copy, paste. Titles are the publishers' own.", linkedin: "LinkedIn", whatsapp: "WhatsApp", copy: "Copy", copied: "Copied", head: "Insurance in Tunisia: the week from {a} to {b}", foot: "All official links on Observatoire Assurance Tunisie:", tags: "#Insurance #Tunisia" },
};
export const RUBRIQUES = ["nouvelles", "documents", "textes", "avis"] as const;

/** Texte à coller. WhatsApp met en gras ce qui est entre astérisques ; LinkedIn n'a pas de gras, mais des mots-dièse. */
export function texteSemaine(s: Semaine, locale: SiteLocale, reseau: "linkedin" | "whatsapp", lien: string): string {
  const t = WEEK_TXT[locale], d = (x: string) => fmtDate(x, locale) ?? x;
  const gras = (x: string) => (reseau === "whatsapp" ? `*${x}*` : x);
  // un titre français dans un texte arabe est isolé, sinon ses guillemets et parenthèses changent de côté
  const iso = (l: Ligne) => (locale === "ar" && l.lang === "fr" ? `\u2068${l.texte}\u2069` : l.texte);
  const out = [gras(fill(t.head, { a: d(s.de), b: d(s.a) }))];
  for (const r of RUBRIQUES) {
    if (!s[r].length) continue;
    out.push("", gras(t[r]), ...s[r].map((l) => `• ${l.nom ? `${l.nom}${locale === "fr" ? " : " : ": "}` : ""}${iso(l)} (${d(l.date).slice(0, locale === "ar" ? undefined : 5)})`));
  }
  out.push("", t.foot, lien);
  if (reseau === "linkedin") out.push("", t.tags);
  return out.join("\n");
}
