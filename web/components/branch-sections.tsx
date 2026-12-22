import Link from "next/link";
import { Chart } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { FrTag } from "@/components/fr-tag";
import { KpiTile } from "@/components/kpi-tile";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { concentration, type BranchCga, type BranchKey, type branchRatios, type branchShares } from "@/lib/branch-page";
import { getCompanies } from "@/lib/data";
import { fmtNumber, unitM, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import type { BranchDict } from "@/lib/i18n-sante";
import { PATHS, localeHref } from "@/lib/nav";

export const pct = (v: number | null) => (v === null ? null : v * 100);

/** Sections communes aux pages par branche : statistiques du CGA, parts de marché (FTUSA), ratios par société (CMF). */
export function BranchSections({ locale, branch, t, lastYear, shares, cga, ratios }: {
  locale: SiteLocale; branch: BranchKey; t: BranchDict; lastYear: number | null;
  shares: ReturnType<typeof branchShares> | null; cga: BranchCga; ratios: ReturnType<typeof branchRatios>;
}) {
  const d = getDict(locale);
  const n = (v: number | null | undefined, digits = 1) => fmtNumber(v ?? null, locale, digits) ?? d.na;
  const conc = shares ? concentration(shares.rows) : { top3: null, hhi: null };
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const nameOf = (r: { company_id: number | null; libelle: string }) => (r.company_id !== null ? names.get(r.company_id) : undefined) ?? r.libelle;
  // la vie n'a pas de ratio combiné par société : la colonne n'apparaît que si elle porte des valeurs
  const combine = ratios.rows.some((r) => r.values.combine !== null);
  return (
    <>
      {cga.years.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card data-testid={`${branch}-cga`}>
            <CardHeader><div><CardTitle>{t.cga.title}</CardTitle><CardDescription>{t.cga.sub}</CardDescription></div></CardHeader>
            <Chart kind="bar" locale={locale} categories={cga.years} unit={unitM(locale)} digits={1} ariaLabel={t.cga.title}
              series={[{ name: t.cga.primes, data: cga.primes, slot: 0 }, { name: t.cga.indemn, data: cga.indemnisations, slot: 1 },
                { name: t.cga.charges, data: cga.charges, slot: 2 }]} />
            <ChartTable summary={t.table} caption={t.cga.title} exportLabel={t.exportLabel} filename={`${branch}-cga`}
              columns={[{ label: d.year }, { label: `${t.cga.primes} (${unitM(locale)})`, numeric: true }, { label: `${t.cga.indemn} (${unitM(locale)})`, numeric: true },
                { label: `${t.cga.charges} (${unitM(locale)})`, numeric: true }]}
              rows={cga.years.map((y, i) => [{ raw: y, text: y }, { raw: cga.primes[i] ?? null, text: n(cga.primes[i]) },
                { raw: cga.indemnisations[i] ?? null, text: n(cga.indemnisations[i]) }, { raw: cga.charges[i] ?? null, text: n(cga.charges[i]) }])} />
            <SourceNote locale={locale} sourceId="cga_stats" url={cga.urls.primes} />
          </Card>
          <Card data-testid={`${branch}-ratio`}>
            <CardHeader><div><CardTitle>{t.cga.ratioTitle}</CardTitle><CardDescription>{t.cga.ratioSub}</CardDescription></div></CardHeader>
            <Chart kind="line" locale={locale} categories={cga.years} unit="%" digits={1} ariaLabel={t.cga.ratioTitle}
              series={[{ name: t.cga.ratio, data: cga.ratio, slot: 1 }]} />
            <ChartTable summary={t.table} caption={t.cga.ratioTitle} exportLabel={t.exportLabel} filename={`${branch}-indemnisations-primes`}
              columns={[{ label: d.year }, { label: t.cga.ratio, numeric: true }]}
              rows={cga.years.map((y, i) => [{ raw: y, text: y }, { raw: cga.ratio[i] ?? null, text: n(cga.ratio[i]) }])} />
            <SourceNote locale={locale} sourceId="cga_stats" url={cga.urls.indemnisations} calculated />
          </Card>
        </div>
      )}

      {shares && shares.rows.length > 0 && lastYear !== null && (
        <Card data-testid={`${branch}-shares`}>
          <CardHeader><div><CardTitle>{fill(t.shares.title, { y: lastYear })}</CardTitle><CardDescription>{t.shares.sub}</CardDescription></div></CardHeader>
          <div className="mb-4 grid gap-4 sm:grid-cols-2">
            <KpiTile locale={locale} testId={`${branch}-top3`} label={t.shares.top3} value={conc.top3} digits={1} unit="%" sourceId="ftusa_secteur" url={shares.url} calculated />
            <KpiTile locale={locale} testId={`${branch}-hhi`} label={t.shares.hhi} value={conc.hhi} digits={0} sourceId="ftusa_secteur" url={shares.url} calculated />
          </div>
          <Chart kind="hbar" locale={locale} categories={shares.rows.map(nameOf)} unit="%" digits={1} height={Math.max(260, 26 * shares.rows.length + 60)}
            ariaLabel={fill(t.shares.title, { y: lastYear })} series={[{ name: t.shares.share, data: shares.rows.map((r) => r.share), slot: 0 }]} />
          <p className="mt-3 max-w-[90ch] text-xs text-ink-2">{t.shares.hhiNote}</p>
          <ChartTable summary={t.table} caption={fill(t.shares.title, { y: lastYear })} exportLabel={t.exportLabel} filename={`${branch}-parts-${lastYear}`}
            columns={[{ label: t.shares.company }, { label: t.shares.primes, numeric: true }, { label: t.shares.share, numeric: true },
              { label: fill(t.shares.prevShare, { p: shares.prevYear ?? "" }), numeric: true }, { label: t.shares.growth, numeric: true }]}
            rows={shares.rows.map((r) => [{ raw: nameOf(r), text: r.deduite ? `${nameOf(r)} *` : nameOf(r) }, { raw: r.value, text: n(r.value) },
              { raw: r.share, text: n(r.share) }, { raw: r.prevShare, text: n(r.prevShare) }, { raw: r.growth, text: n(r.growth) }])} />
          {shares.rows.some((r) => r.deduite) && <p className="mt-2 text-xs text-ink-2">* {t.shares.deduite}</p>}
          <SourceNote locale={locale} sourceId="ftusa_secteur" url={shares.url ?? undefined} page={shares.page ?? undefined} />
        </Card>
      )}

      <Card data-testid={`${branch}-ratios`}>
        <CardHeader><div><CardTitle>{fill(t.ratios.title, { y: ratios.year ?? "" })}</CardTitle><CardDescription>{t.ratios.sub}</CardDescription></div></CardHeader>
        {ratios.year === null ? <p className="text-sm text-ink-2">{t.ratios.none}</p> : (
          <>
            <Chart kind="hbar" locale={locale} unit="%" digits={1} height={Math.max(260, 40 * (ratios.rows.length + 1) + 60)}
              ariaLabel={fill(t.ratios.title, { y: ratios.year })}
              categories={[...ratios.rows.map((r) => r.entite.nom), fill(t.ratios.market, { n: ratios.n })]}
              series={[
                { name: t.ratios.spBrut, data: [...ratios.rows.map((r) => pct(r.values.sp_brut)), pct(ratios.market.sp_brut)], slot: 0 },
                ...(combine ? [{ name: t.ratios.combine, data: [...ratios.rows.map((r) => pct(r.values.combine)), pct(ratios.market.combine)], slot: 2 }] : []),
              ]} />
            <p className="mt-3 max-w-[90ch] text-xs text-ink-2">{t.ratios.note}</p>
            <ChartTable summary={t.table} caption={fill(t.ratios.title, { y: ratios.year })} exportLabel={t.exportLabel} filename={`${branch}-ratios-${ratios.year}`}
              columns={[{ label: t.shares.company }, { label: `${t.ratios.spBrut} (%)`, numeric: true }, { label: `${t.ratios.spNet} (%)`, numeric: true },
                ...(combine ? [{ label: `${t.ratios.combine} (%)`, numeric: true }] : [])]}
              totalLast
              rows={[...ratios.rows.map((r) => ({ nom: r.entite.nom, v: r.values })), { nom: fill(t.ratios.market, { n: ratios.n }), v: ratios.market }].map((r) => [
                { raw: r.nom, text: r.nom }, { raw: pct(r.v.sp_brut), text: n(pct(r.v.sp_brut)) },
                { raw: pct(r.v.sp_net), text: n(pct(r.v.sp_net)) }, ...(combine ? [{ raw: pct(r.v.combine), text: n(pct(r.v.combine)) }] : [])])} />
            <SourceNote locale={locale} sourceId="cmf_etats" calculated />
            <p className="mt-2 text-sm"><Link href={localeHref(locale, PATHS.benchmark)} className="text-accent underline underline-offset-2" data-testid={`${branch}-benchmark-link`}>{t.ratios.more}<FrTag locale={locale} path={PATHS.benchmark} /></Link></p>
          </>
        )}
      </Card>
    </>
  );
}
