import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { PressWall } from "@/components/press-wall";
import { PressWeek } from "@/components/press-week";
import { eventTitle } from "@/lib/changes";
import { getAnalysis, getBenchmark, getChanges, getCompanies, getMarket, getMeta, getPress, getReglementation } from "@/lib/data";
import type { Locale, SiteLocale } from "@/lib/format";
import { getPressDict } from "@/lib/i18n-press";
import { pressName } from "@/lib/press";
import { pressContext } from "@/lib/press-context";
import { semaine } from "@/lib/press-week";
import { docTitle, docTitleLang } from "@/lib/reglementation";
import { understand } from "@/lib/understand";
import { sectionMeta, SITE_URL } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getPressDict(locale);
  return sectionMeta(locale, "press", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getPressDict(locale), press = getPress();
  const companies = new Map(getCompanies().map((c) => [c.id, c]));
  const src = { market: getMarket(), analysis: getAnalysis(), benchmark: getBenchmark() };
  const societe = (id: number) => { const c = companies.get(id); return c ? { nom: c.nom, u: understand(c, src) } : null; };
  const week = semaine(getMeta().genere_le.slice(0, 10), locale, {
    press, events: getChanges().evenements, nom: (n) => pressName(n, t.org), societe: (id) => (id === null ? "" : companies.get(id)?.nom ?? ""),
    label: (e) => eventTitle(e, undefined, locale as Locale),
    textes: getReglementation().documents.map((x) => ({ titre: docTitle(x, locale as Locale), lang: docTitleLang(x, locale as Locale), date: x.date, url: `${SITE_URL}/${locale === "en" ? "fr" : locale}/reglementation/${x.slug}/` })),
  });
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <PressWeek locale={locale} semaine={week} />
      <PressWall locale={locale} items={press.map((n) => ({ ...n, contexte: pressContext(n, locale, societe) }))} />
    </>
  );
}
