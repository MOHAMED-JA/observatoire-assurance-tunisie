import type { Metadata } from "next";
import { PageTitle } from "@/components/page-title";
import { PinsBoard, type CompanySummary } from "@/components/pins-board";
import { getAnalysis, getCompanies, getMarket } from "@/lib/data";
import { toNumber, type Locale } from "@/lib/format";
import { getPinsDict } from "@/lib/i18n-pins";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getPinsDict((await params).locale).title };
}

/** Chiffres clés de chaque société, calculés à la construction : la page n'affiche ensuite que les sociétés épinglées. */
function summaries(): CompanySummary[] {
  const parts = getMarket().secteur?.parts ?? [];
  const analysis = getAnalysis();
  return getCompanies().map((c) => {
    const series = parts.map((y) => ({ y, s: y.societes.find((s) => s.company_id === c.id) })).filter((r) => r.s);
    const last = series.at(-1), prev = series.find((r) => r.y.annee === (last?.y.annee ?? 0) - 1);
    const v = toNumber(last?.s?.primes_dt), vp = toNumber(prev?.s?.primes_dt);
    const ex = analysis.societes.find((s) => s.company_id === c.id)?.exercices.at(-1);
    return {
      id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null, type: c.type, cotee: c.cotee,
      annee: last?.y.annee ?? null, primes: v === null ? null : v / 1e6, part: toNumber(last?.s?.part_pct), rang: last?.s?.rang ?? null,
      n: last?.y.nb_societes ?? null, croissance: v !== null && vp ? v / vp - 1 : null,
      trend: series.slice(-10).map((r) => [r.y.annee, (toNumber(r.s!.primes_dt) ?? 0) / 1e6] as [number, number]),
      exercice: ex?.annee ?? null, roe: ex?.ratios.roe ?? null, combine: ex?.ratios.combine ?? null,
    };
  });
}

export default async function MyDashboardPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getPinsDict(locale);
  return (
    <>
      <PageTitle locale={locale} title={d.title} intro={d.intro} pinnable={false} />
      <PinsBoard locale={locale} companies={summaries()} />
    </>
  );
}
