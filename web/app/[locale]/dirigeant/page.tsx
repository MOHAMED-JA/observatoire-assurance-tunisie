import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { CompanyGame } from "@/components/company-game";
import { getAnalysis, getBenchmark, getCompanies, getMarket } from "@/lib/data";
import { runners } from "@/lib/goal";
import { starts } from "@/lib/manager";
import type { SiteLocale } from "@/lib/format";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = getLab2Dict(locale).manager;
  return sectionMeta(locale, "manager", t.title, t.intro);
}

export default async function Page({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getLab2Dict(locale).manager;
  const names = Object.fromEntries(getCompanies().map((c) => [c.id, c.nom]));
  const life = new Set(getBenchmark().entites.filter((e) => e.categorie === "vie").map((e) => Number(e.id.slice(1))));
  const list = runners(getMarket().secteur?.parts ?? [], names).list;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <CompanyGame locale={locale} starts={starts(getAnalysis(), names, life, list)} runners={list} />
    </>
  );
}
