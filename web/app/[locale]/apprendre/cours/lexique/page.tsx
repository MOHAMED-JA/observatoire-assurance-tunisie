import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LexiqueCours } from "@/components/cours/lexique";
import { termesDuLivre, textesDuLivre } from "@/content/cours/lexique";
import { numberFormat, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { ogImage, shareMeta, SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ locale: Locale }> };
const chemin = `${PATHS.learn}cours/lexique/`;
const TERMES = termesDuLivre(), TEXTES = textesDuLivre(), NB_ARTICLES = TEXTES.reduce((n, t) => n + t.articles.length, 0);
const intro = (locale: Locale) => { const f = numberFormat(locale, {}).format; return getCoursDict(locale).lexiqueIntro.replace("{m}", f(TERMES.length)).replace("{a}", f(NB_ARTICLES)).replace("{t}", f(TEXTES.length)); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = getCoursDict(locale), site = getDict(locale).site, titre = `${t.lexique} : ${t.titre}`;
  return { title: titre, ...shareMeta(locale, `${titre} · ${site}`, intro(locale), chemin, site, ogImage("learn", locale)), alternates: { canonical: `${SITE_URL}/fr/${chemin}` } };
}

export default async function LexiquePage({ params }: Props) {
  const { locale } = await params;
  const t = getCoursDict(locale);
  return (
    <>
      <Link href={`/${locale}/${PATHS.learn}`} className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium text-accent no-print"><ArrowLeft size={18} aria-hidden className="rtl:rotate-180" />{t.titre}</Link>
      <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">{t.lexique}</h1>
      <p className="mb-6 mt-2 max-w-[70ch] text-base leading-relaxed">{intro(locale)}{t.francais && <> {t.francais}</>}</p>
      <LexiqueCours termes={TERMES} textes={TEXTES} locale={locale} />
    </>
  );
}
