import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { CartesRevision } from "@/components/cours/cartes";
import { QuestionsCours } from "@/components/cours/questions";
import { lireChapitre } from "@/content/cours/edition";
import { NB_QUESTIONS, THEMES } from "@/content/cours/questions";
import { typo } from "@/lib/cours/typo";
import { numberFormat, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { ogImage, shareMeta, SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ locale: Locale }> };
const chemin = `${PATHS.learn}cours/questions/`;
const intro = (locale: Locale) => getCoursDict(locale).questionsIntro.replace("{n}", numberFormat(locale, {}).format(NB_QUESTIONS));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = getCoursDict(locale), site = getDict(locale).site, titre = `${t.questions} : ${t.titre}`;
  // questions en français dans les trois langues du menu : une seule adresse de référence, comme les chapitres
  return { title: titre, ...shareMeta(locale, `${titre} · ${site}`, intro(locale), chemin, site, ogImage("learn", locale)), alternates: { canonical: `${SITE_URL}/fr/${chemin}` } };
}

export default async function QuestionsPage({ params }: Props) {
  const { locale } = await params;
  const t = getCoursDict(locale);
  const themes = THEMES.map(({ id, titre, questions }) => ({
    id, titre: typo(titre),
    questions: questions.map((x) => {
      const ch = lireChapitre(x.c), s = ch.sections.find((y) => y.id === x.s)!;
      return { q: typo(x.q), r: typo(x.r), n: ch.numero, ch: typo(ch.titre), sn: s.n, t: typo(s.titre.replace(/\[\[([^\]|]+\|)?([^\]]+)\]\]/g, "$2")), lien: `${x.c}/#${x.s}` };
    }),
  }));
  return (
    <>
      <Link href={`/${locale}/${PATHS.learn}`} className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium text-accent no-print"><ArrowLeft size={18} aria-hidden className="rtl:rotate-180" />{t.titre}</Link>
      <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">{t.questions}</h1>
      <p className="mb-6 mt-2 max-w-[70ch] text-base leading-relaxed">{intro(locale)}{t.francais && <> {t.francais}</>}</p>
      <CartesRevision themes={themes} locale={locale} />
      <QuestionsCours themes={themes} locale={locale} />
    </>
  );
}
