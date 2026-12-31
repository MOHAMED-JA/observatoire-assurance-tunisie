import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import { BranchSections, pct } from "@/components/branch-sections";
import { Chart } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { KpiTile } from "@/components/kpi-tile";
import { NoteBouton } from "@/components/note-reunion";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { branchCga, branchLong, branchRatios, branchShares } from "@/lib/branch-page";
import { getBenchmark, getMarket } from "@/lib/data";
import { fmtNumber, unitM, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getSanteDict } from "@/lib/i18n-sante";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "health", getSanteDict(locale).title);
}

export default async function SantePage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const t = getSanteDict(locale);
  const n = (v: number | null | undefined, digits = 1) => fmtNumber(v ?? null, locale, digits) ?? d.na;

  const market = getMarket();
  const br = market.secteur?.branches;
  const long = br ? branchLong(br, "sante") : null;
  const lastYear = br?.annees.at(-1)?.annee ?? null;
  const shares = br && lastYear !== null ? branchShares(br, "sante", lastYear) : null;
  const cga = branchCga(market, "sante");
  const ratios = branchRatios(getBenchmark(), "sante");

  const li = long ? long.years.length - 1 : -1;
  const lastPrimes = long && li >= 0 ? long.primes[li] ?? null : null;
  const prevPrimes = long && li >= 1 ? long.primes[li - 1] ?? null : null;
  const growth = lastPrimes !== null && prevPrimes !== null && prevPrimes !== 0 ? (lastPrimes / prevPrimes - 1) * 100 : null;
  const lastRap = br?.annees.at(-1);
  const ftusaUrl = lastRap?.url ?? null;
  const ftusaPage = lastRap?.page ?? null;

  const sp = getSpacesDict(locale).tabs;
  return (
    <div className="space-y-6" data-testid="sante-page">
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <div className="flex flex-wrap items-center gap-3"><NoteBouton locale={locale} cible="sante" /></div>

      <PageTabs locale={locale} tabs={[{ id: "essentiel", label: sp.essentiel! }, { id: "compagnies", label: sp.compagnies! }, { id: "detail", label: sp.methode! }]}>
        <PageTab id="essentiel" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiTile locale={locale} testId="sante-kpi-primes" label={fill(t.kpi.primes, { y: lastYear ?? "" })} value={lastPrimes} digits={1} unit={unitM(locale)}
              hint={t.kpi.primesSub} sourceId="ftusa_secteur" url={ftusaUrl} />
            <KpiTile locale={locale} testId="sante-kpi-part" label={t.kpi.part} value={long && li >= 0 ? long.part[li] ?? null : null} digits={1} unit="%"
              hint={fill(t.kpi.partSub, { y: lastYear ?? "" })} sourceId="ftusa_secteur" url={ftusaUrl} calculated />
            <KpiTile locale={locale} testId="sante-kpi-growth" label={t.kpi.growth} value={growth} digits={1} unit="%"
              hint={fill(t.kpi.growthSub, { y: lastYear ?? "", p: lastYear !== null ? lastYear - 1 : "" })} sourceId="ftusa_secteur" url={ftusaUrl} calculated />
            <KpiTile locale={locale} testId="sante-kpi-sp" label={fill(t.kpi.sp, { y: ratios.year ?? "" })} value={pct(ratios.market.sp_brut)} digits={1} unit="%"
              hint={fill(t.kpi.spSub, { n: ratios.n })} sourceId="cmf_etats" calculated />
          </div>

          {long && long.years.length > 0 && (
            <Card data-testid="sante-long">
              <CardHeader><div><CardTitle>{fill(t.long.title, { from: long.years[0]! })}</CardTitle><CardDescription>{t.long.sub}</CardDescription></div></CardHeader>
              <div className="grid gap-4 lg:grid-cols-2">
                <Chart kind="bar" locale={locale} categories={long.years.map(String)} unit={unitM(locale)} digits={1} ariaLabel={t.long.primes}
                  series={[{ name: t.long.primes, data: long.primes, slot: 0 }]} />
                <Chart kind="line" locale={locale} categories={long.years.map(String)} unit="%" digits={1} ariaLabel={t.long.part}
                  series={[{ name: t.long.part, data: long.part, slot: 1 }]} />
              </div>
              {long.missing.length > 0 && (
                <p className="mt-3 text-xs text-ink-2" data-testid="sante-missing">{fill(t.long.missing, { list: long.missing.map((m) => m.annee).join(", ") })}</p>
              )}
              <ChartTable summary={t.table} caption={fill(t.long.title, { from: long.years[0]! })} exportLabel={t.exportLabel} filename="sante-primes-ftusa"
                columns={[{ label: d.year }, { label: t.long.primes, numeric: true }, { label: t.long.part, numeric: true }]}
                rows={long.years.map((y, i) => [{ raw: y, text: String(y) }, { raw: long.primes[i] ?? null, text: n(long.primes[i]) },
                  { raw: long.part[i] ?? null, text: n(long.part[i]) }])} />
              <SourceNote locale={locale} sourceId="ftusa_secteur" url={ftusaUrl ?? undefined} page={ftusaPage ?? undefined} />
            </Card>
          )}
        </PageTab>
        <PageTab id="compagnies" className="space-y-6">
          <BranchSections locale={locale} branch="sante" t={t} lastYear={lastYear} shares={shares} cga={cga} ratios={ratios} />
        </PageTab>
        <PageTab id="detail" className="space-y-6">
          <Card data-testid="sante-method">
            <CardHeader><CardTitle>{t.method}</CardTitle></CardHeader>
            <ul className="list-disc space-y-1 ps-5 text-sm text-ink-2">
              {t.methodText.map((m) => <li key={m}>{m}</li>)}
            </ul>
          </Card>
        </PageTab>
      </PageTabs>
    </div>
  );
}
