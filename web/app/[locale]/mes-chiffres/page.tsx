import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { MyFigures } from "@/components/my-figures";
import { getAnalysis, getCompanies, getMarket } from "@/lib/data";
import { FIELDS, buildMyMarket, type Field } from "@/lib/my-figures";
import type { SiteLocale } from "@/lib/format";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getLab2Dict(locale).myfigures;
  return sectionMeta(locale, "myfigures", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getLab2Dict(locale).myfigures;
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  const a = getAnalysis(), market = buildMyMarket(a, getMarket().secteur?.parts);
  // exemple : la compagnie dont le dernier exercice donne le plus de postes
  const at = (s: (typeof a.societes)[number]) => s.exercices.find((e) => e.annee === market.annee)?.postes ?? {};
  const s = [...a.societes].sort((x, y) => FIELDS.filter((f) => at(y)[f]?.valeur).length - FIELDS.filter((f) => at(x)[f]?.valeur).length)[0]!;
  const postes = Object.fromEntries(FIELDS.flatMap((f) => (at(s)[f]?.valeur ? [[f, Number(at(s)[f]!.valeur)]] : []))) as Partial<Record<Field, number>>;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <MyFigures locale={locale} market={market} names={names} demo={{ id: s.company_id, postes }} />
    </>
  );
}
