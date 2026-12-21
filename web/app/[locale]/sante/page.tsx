import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { Chart } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { KpiTile } from "@/components/kpi-tile";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getBenchmark, getCompanies, getMarket } from "@/lib/data";
import { fmtNumber, type Locale } from "@/lib/format";
import { concentration, healthCga, healthLong, healthRatios, healthShares } from "@/lib/health-branch";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getSanteDict } from "@/lib/i18n-sante";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "health", getSanteDict(locale).title);
}

const pct = (v: number | null) => (v === null ? null : v * 100);

export default async function SantePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const t = getSanteDict(locale);
  const n = (v: number | null | undefined, digits = 1) => fmtNumber(v ?? null, locale, digits) ?? d.na;

  const market = getMarket();
  const br = market.secteur?.branches;
  const long = br ? healthLong(br) : null;
  const lastYear = br?.annees.at(-1)?.annee ?? null;
  const shares = br && lastYear !== null ? healthShares(br, lastYear) : null;
  const conc = shares ? concentration(shares.rows) : { top3: null, hhi: null };
  const cga = healthCga(market);
  const ratios = healthRatios(getBenchmark());
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const nameOf = (r: { company_id: number | null; libelle: string }) => (r.company_id !== null ? names.get(r.company_id) : undefined) ?? r.libelle;

  const li = long ? long.years.length - 1 : -1;
  const lastPrimes = long && li >= 0 ? long.primes[li] ?? null : null;
  const prevPrimes = long && li >= 1 ? long.primes[li - 1] ?? null : null;
  const growth = lastPrimes !== null && prevPrimes !== null && prevPrimes !== 0 ? (lastPrimes / prevPrimes - 1) * 100 : null;
  const lastRap = br?.annees.at(-1);
  const ftusaUrl = lastRap?.url ?? null;
  const ftusaPage = lastRap?.page ?? null;

  return (
    <div className="space-y-6" data-testid="sante-page">
      <PageTitle locale={locale} title={t.title} intro={t.intro} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiTile locale={locale} testId="sante-kpi-primes" label={fill(t.kpi.primes, { y: lastYear ?? "" })} value={lastPrimes} digits={1} unit="MDT"
          hint={t.kpi.primesSub} sourceId="ftusa_secteur" url={ftusaUrl} />
        <KpiTile locale={locale} testId="sante-kpi-part" label={t.kpi.part} value={long && li >= 0 ? long.part[li] ?? null : null} digits={1} unit="%"
          hint={fill(t.kpi.partSub, { y: lastYear ?? "" })} sourceId="ftusa_secteur" url={ftusaUrl} calculated />
        <KpiTile locale={locale} testId="sante-kpi-growth" label={t.kpi.growth} value={growth} digits={1} unit="%"
          hint={fill(t.kpi.growthSub, { y: lastYear ?? "", p: lastYear !== null ? lastYear - 1 : "" })} sourceId="ftusa_secteur" url={ftusaUrl} calculated />
        <KpiTile locale={locale} testId="sante-kpi-sp" label={fill(t.kpi.sp, { y: ratios.year ?? "" })} value={pct(ratios.market["sp_brut.sante"])} digits={1} unit="%"
          hint={fill(t.kpi.spSub, { n: ratios.n })} sourceId="cmf_etats" calculated />
      </div>

      {long && long.years.length > 0 && (
        <Card data-testid="sante-long">
          <CardHeader><div><CardTitle>{fill(t.long.title, { from: long.years[0]! })}</CardTitle><CardDescription>{t.long.sub}</CardDescription></div></CardHeader>
          <div className="grid gap-4 lg:grid-cols-2">
            <Chart kind="bar" locale={locale} categories={long.years.map(String)} unit="MDT" digits={1} ariaLabel={t.long.primes}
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

      {cga.years.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card data-testid="sante-cga">
            <CardHeader><div><CardTitle>{t.cga.title}</CardTitle><CardDescription>{t.cga.sub}</CardDescription></div></CardHeader>
            <Chart kind="bar" locale={locale} categories={cga.years} unit="MDT" digits={1} ariaLabel={t.cga.title}
              series={[{ name: t.cga.primes, data: cga.primes, slot: 0 }, { name: t.cga.indemn, data: cga.indemnisations, slot: 1 },
                { name: t.cga.charges, data: cga.charges, slot: 2 }]} />
            <ChartTable summary={t.table} caption={t.cga.title} exportLabel={t.exportLabel} filename="sante-cga"
              columns={[{ label: d.year }, { label: `${t.cga.primes} (MDT)`, numeric: true }, { label: `${t.cga.indemn} (MDT)`, numeric: true },
                { label: `${t.cga.charges} (MDT)`, numeric: true }]}
              rows={cga.years.map((y, i) => [{ raw: y, text: y }, { raw: cga.primes[i] ?? null, text: n(cga.primes[i]) },
                { raw: cga.indemnisations[i] ?? null, text: n(cga.indemnisations[i]) }, { raw: cga.charges[i] ?? null, text: n(cga.charges[i]) }])} />
            <SourceNote locale={locale} sourceId="cga_stats" url={cga.urls.primes} />
          </Card>
          <Card data-testid="sante-ratio">
            <CardHeader><div><CardTitle>{t.cga.ratioTitle}</CardTitle><CardDescription>{t.cga.ratioSub}</CardDescription></div></CardHeader>
            <Chart kind="line" locale={locale} categories={cga.years} unit="%" digits={1} ariaLabel={t.cga.ratioTitle}
              series={[{ name: t.cga.ratio, data: cga.ratio, slot: 1 }]} />
            <ChartTable summary={t.table} caption={t.cga.ratioTitle} exportLabel={t.exportLabel} filename="sante-indemnisations-primes"
              columns={[{ label: d.year }, { label: t.cga.ratio, numeric: true }]}
              rows={cga.years.map((y, i) => [{ raw: y, text: y }, { raw: cga.ratio[i] ?? null, text: n(cga.ratio[i]) }])} />
            <SourceNote locale={locale} sourceId="cga_stats" url={cga.urls.indemnisations} calculated />
          </Card>
        </div>
      )}

      {shares && shares.rows.length > 0 && lastYear !== null && (
        <Card data-testid="sante-shares">
          <CardHeader><div><CardTitle>{fill(t.shares.title, { y: lastYear })}</CardTitle><CardDescription>{t.shares.sub}</CardDescription></div></CardHeader>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <KpiTile locale={locale} testId="sante-top3" label={t.shares.top3} value={conc.top3} digits={1} unit="%" sourceId="ftusa_secteur" url={ftusaUrl} calculated />
            <KpiTile locale={locale} testId="sante-hhi" label={t.shares.hhi} value={conc.hhi} digits={0} sourceId="ftusa_secteur" url={ftusaUrl} calculated />
          </div>
          <Chart kind="hbar" locale={locale} categories={shares.rows.map(nameOf)} unit="%" digits={1} height={Math.max(260, 26 * shares.rows.length + 60)}
            ariaLabel={fill(t.shares.title, { y: lastYear })} series={[{ name: t.shares.share, data: shares.rows.map((r) => r.share), slot: 0 }]} />
          <p className="mt-3 max-w-[90ch] text-xs text-ink-2">{t.shares.hhiNote}</p>
          <ChartTable summary={t.table} caption={fill(t.shares.title, { y: lastYear })} exportLabel={t.exportLabel} filename={`sante-parts-${lastYear}`}
            columns={[{ label: t.shares.company }, { label: t.shares.primes, numeric: true }, { label: t.shares.share, numeric: true },
              { label: fill(t.shares.prevShare, { p: shares.prevYear ?? "" }), numeric: true }, { label: t.shares.growth, numeric: true }]}
            rows={shares.rows.map((r) => [{ raw: nameOf(r), text: r.deduite ? `${nameOf(r)} *` : nameOf(r) }, { raw: r.value, text: n(r.value) },
              { raw: r.share, text: n(r.share) }, { raw: r.prevShare, text: n(r.prevShare) }, { raw: r.growth, text: n(r.growth) }])} />
          {shares.rows.some((r) => r.deduite) && <p className="mt-2 text-xs text-ink-2">* {t.shares.deduite}</p>}
          <SourceNote locale={locale} sourceId="ftusa_secteur" url={shares.url ?? undefined} page={shares.page ?? undefined} />
        </Card>
      )}

      <Card data-testid="sante-ratios">
        <CardHeader><div><CardTitle>{fill(t.ratios.title, { y: ratios.year ?? "" })}</CardTitle><CardDescription>{t.ratios.sub}</CardDescription></div></CardHeader>
        {ratios.year === null ? <p className="text-sm text-ink-2">{t.ratios.none}</p> : (
          <>
            <Chart kind="hbar" locale={locale} unit="%" digits={1} height={Math.max(260, 40 * (ratios.rows.length + 1) + 60)}
              ariaLabel={fill(t.ratios.title, { y: ratios.year })}
              categories={[...ratios.rows.map((r) => r.entite.nom), fill(t.ratios.market, { n: ratios.n })]}
              series={[
                { name: t.ratios.spBrut, data: [...ratios.rows.map((r) => pct(r.values["sp_brut.sante"])), pct(ratios.market["sp_brut.sante"])], slot: 0 },
                { name: t.ratios.combine, data: [...ratios.rows.map((r) => pct(r.values["combine.sante"])), pct(ratios.market["combine.sante"])], slot: 2 },
              ]} />
            <p className="mt-3 max-w-[90ch] text-xs text-ink-2">{t.ratios.note}</p>
            <ChartTable summary={t.table} caption={fill(t.ratios.title, { y: ratios.year })} exportLabel={t.exportLabel} filename={`sante-ratios-${ratios.year}`}
              columns={[{ label: t.shares.company }, { label: `${t.ratios.spBrut} (%)`, numeric: true }, { label: `${t.ratios.spNet} (%)`, numeric: true },
                { label: `${t.ratios.combine} (%)`, numeric: true }]}
              totalLast
              rows={[...ratios.rows.map((r) => ({ nom: r.entite.nom, v: r.values })), { nom: fill(t.ratios.market, { n: ratios.n }), v: ratios.market }].map((r) => [
                { raw: r.nom, text: r.nom }, { raw: pct(r.v["sp_brut.sante"]), text: n(pct(r.v["sp_brut.sante"])) },
                { raw: pct(r.v["sp_net.sante"]), text: n(pct(r.v["sp_net.sante"])) }, { raw: pct(r.v["combine.sante"]), text: n(pct(r.v["combine.sante"])) }])} />
            <SourceNote locale={locale} sourceId="cmf_etats" calculated />
            <p className="mt-2 text-sm"><Link href={`/${locale}/benchmark/`} className="text-accent hover:underline" data-testid="sante-benchmark-link">{t.ratios.more}</Link></p>
          </>
        )}
      </Card>

      <Card data-testid="sante-method">
        <CardHeader><CardTitle>{t.method}</CardTitle></CardHeader>
        <ul className="list-disc space-y-1 ps-5 text-sm text-ink-2">
          {t.methodText.map((m) => <li key={m}>{m}</li>)}
        </ul>
      </Card>
    </div>
  );
}
