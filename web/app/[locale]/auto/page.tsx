import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { notFound } from "next/navigation";
import { BranchSections } from "@/components/branch-sections";
import { Chart } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { KpiTile } from "@/components/kpi-tile";
import { PrimeRc } from "@/components/prime-rc";
import { planDe } from "@/content/cours/plan";
import { getPrimeRcDict } from "@/lib/i18n-prime-rc";
import { PATHS } from "@/lib/nav";
import { NoteBouton } from "@/components/note-reunion";
import { PageTitle } from "@/components/page-title";
import { RevisionsCard } from "@/components/revisions-card";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { autoRows, type AutoField } from "@/lib/auto-branch";
import { branchCga, branchLong, branchRatios, branchShares } from "@/lib/branch-page";
import { getBenchmark, getMarket } from "@/lib/data";
import { fmtNumber, unitD, unitM, type SiteLocale } from "@/lib/format";
import { fieldSource } from "@/lib/ftusa-branch";
import { getAutoDict } from "@/lib/i18n-auto";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "motor", getAutoDict(locale).title);
}

const FIELDS: AutoField[] = ["primes_emises", "primes_acquises", "sinistres_payes", "variation_provision", "charges_sinistres",
  "frais_gestion", "resultat_technique", "parc", "accidents", "tues", "blesses"];
const COUNTS = new Set<AutoField>(["parc", "accidents", "tues", "blesses"]);

export default async function AutoPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const t = getAutoDict(locale);
  const n = (v: number | null | undefined, digits = 1) => fmtNumber(v ?? null, locale, digits) ?? d.na;
  const val = (f: AutoField, v: number | null) => n(v, COUNTS.has(f) ? 0 : 1);

  const market = getMarket();
  const auto = market.auto;
  const rows = auto ? autoRows(auto) : [];
  const last = rows.at(-1);
  if (!auto || !last) notFound();
  const prev = rows.at(-2);
  const br = market.secteur?.branches;
  const long = br ? branchLong(br, "auto") : null;
  const lastYear = br?.annees.at(-1)?.annee ?? null;
  const shares = br && lastYear !== null ? branchShares(br, "auto", lastYear) : null;

  const y = last.annee;
  const from = rows[0]!.annee;
  const years = rows.map((r) => String(r.annee));
  const col = (f: AutoField) => rows.map((r) => r.v[f]);
  const growth = last.v.primes_emises !== null && prev?.v.primes_emises ? (last.v.primes_emises / prev.v.primes_emises - 1) * 100 : null;
  const url = (f: AutoField) => fieldSource(auto, y, f).url;
  const note = (f: AutoField, calculated = false) => {
    const s = fieldSource(auto, y, f);
    return <SourceNote locale={locale} sourceId={auto.source_id} url={s.url} page={s.page} calculated={calculated} />;
  };

  const sp = getSpacesDict(locale).tabs;
  return (
    <div className="space-y-6" data-testid="auto-page">
      <PageTitle locale={locale} title={t.title} intro={fill(t.intro, { from })} />
      <div className="flex flex-wrap items-center gap-3"><NoteBouton locale={locale} cible="auto" /></div>

      <PageTabs locale={locale} tabs={[{ id: "essentiel", label: sp.essentiel! }, { id: "prime", label: getPrimeRcDict(locale).onglet }, { id: "resultats", label: sp.resultats! }, { id: "parc", label: sp.parc! }, { id: "compagnies", label: sp.compagnies! }, { id: "detail", label: sp.detail! }]}>
        <PageTab id="essentiel" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <KpiTile locale={locale} testId="auto-kpi-primes" label={fill(t.kpi.primes, { y })} value={last.v.primes_emises} digits={1} unit={unitM(locale)}
              hint={growth === null ? undefined : fill(t.kpi.primesSub, { g: `${growth >= 0 ? "+" : ""}${n(growth)}` })} sourceId={auto.source_id} url={url("primes_emises")} />
            <KpiTile locale={locale} testId="auto-kpi-part" label={fill(t.kpi.part, { y: lastYear ?? "" })} value={long?.part.at(-1) ?? null} digits={1} unit="%"
              hint={t.kpi.partSub} sourceId="ftusa_secteur" url={shares?.url} calculated />
            <KpiTile locale={locale} testId="auto-kpi-prime" label={fill(t.kpi.prime, { y })} value={last.primeMoyenne} digits={0} unit={unitD(locale)}
              hint={t.kpi.primeSub} sourceId={auto.source_id} url={url("parc")} calculated />
            <KpiTile locale={locale} testId="auto-kpi-sp" label={fill(t.kpi.sp, { y })} value={last.sp} digits={1} unit="%"
              hint={t.kpi.spSub} sourceId={auto.source_id} url={url("charges_sinistres")} calculated />
            <KpiTile locale={locale} testId="auto-kpi-combine" label={fill(t.kpi.combine, { y })} value={last.combine} digits={1} unit="%"
              hint={t.kpi.combineSub} sourceId={auto.source_id} url={url("frais_gestion")} calculated />
            <KpiTile locale={locale} testId="auto-kpi-result" label={fill(t.kpi.result, { y })} value={last.v.resultat_technique} digits={1} unit={unitM(locale)}
              hint={t.kpi.resultSub} sourceId={auto.source_id} url={url("resultat_technique")} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card data-testid="auto-premiums">
              <CardHeader><div><CardTitle>{fill(t.premiums.title, { from })}</CardTitle><CardDescription>{t.premiums.sub}</CardDescription></div></CardHeader>
              <Chart kind="line" locale={locale} categories={years} unit={unitM(locale)} digits={1} ariaLabel={fill(t.premiums.title, { from })}
                series={[{ name: t.premiums.earned, data: col("primes_acquises"), slot: 0 }, { name: t.premiums.claims, data: col("charges_sinistres"), slot: 1 }]} />
              {note("primes_acquises")}
            </Card>
            {long && (
              <Card data-testid="auto-part">
                <CardHeader><div><CardTitle>{t.premiums.partTitle}</CardTitle><CardDescription>{t.premiums.partSub}</CardDescription></div></CardHeader>
                <Chart kind="line" locale={locale} categories={long.years.map(String)} unit="%" digits={1} ariaLabel={t.premiums.partTitle}
                  series={[{ name: t.premiums.part, data: long.part, slot: 1 }]} />
                <SourceNote locale={locale} sourceId="ftusa_secteur" url={shares?.url} page={shares?.page} calculated />
              </Card>
            )}
          </div>
        </PageTab>
        <PageTab id="prime" className="space-y-6">
          <PrimeRc locale={locale} liens={{ tarif: `/${locale}/${PATHS.regulation}circulaire-2017-1/`, bonus: `/${locale}/${PATHS.regulation}decision-2019-05-08/`, cours: `/${locale}/${PATHS.learn}cours/${planDe("prime").id}/` }} />
        </PageTab>
        <PageTab id="resultats" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card data-testid="auto-tech">
              <CardHeader><div><CardTitle>{t.tech.title}</CardTitle><CardDescription>{t.tech.sub}</CardDescription></div></CardHeader>
              <Chart kind="line" locale={locale} categories={years} unit="%" digits={1} ariaLabel={t.tech.title}
                series={[{ name: t.tech.combine, data: rows.map((r) => r.combine), slot: 2 }, { name: t.tech.sp, data: rows.map((r) => r.sp), slot: 0 },
                  { name: t.tech.frais, data: rows.map((r) => r.frais), slot: 1 }]} />
              {note("charges_sinistres", true)}
            </Card>
            <Card data-testid="auto-result">
              <CardHeader><div><CardTitle>{t.tech.resTitle}</CardTitle><CardDescription>{t.tech.resSub}</CardDescription></div></CardHeader>
              <Chart kind="bar" locale={locale} categories={years} unit={unitM(locale)} digits={1} ariaLabel={t.tech.resTitle}
                series={[{ name: t.tech.res, data: col("resultat_technique"), slot: 0 }]} />
              {note("resultat_technique")}
            </Card>
          </div>
        </PageTab>
        <PageTab id="parc" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <Card data-testid="auto-fleet">
              <CardHeader><div><CardTitle>{t.fleet.title}</CardTitle><CardDescription>{t.fleet.sub}</CardDescription></div></CardHeader>
              <Chart kind="bar" locale={locale} categories={years} digits={0} ariaLabel={t.fleet.title} series={[{ name: t.fleet.parc, data: col("parc"), slot: 3 }]} />
              {note("parc")}
            </Card>
            <Card data-testid="auto-average">
              <CardHeader><div><CardTitle>{t.fleet.primeTitle}</CardTitle><CardDescription>{t.fleet.primeSub}</CardDescription></div></CardHeader>
              <Chart kind="bar" locale={locale} categories={years} unit={unitD(locale)} digits={0} ariaLabel={t.fleet.primeTitle}
                series={[{ name: t.fleet.prime, data: rows.map((r) => r.primeMoyenne), slot: 0 }]} />
              {note("parc", true)}
            </Card>
            <Card data-testid="auto-road">
              <CardHeader><div><CardTitle>{t.road.title}</CardTitle><CardDescription>{t.road.sub}</CardDescription></div></CardHeader>
              <Chart kind="bar" locale={locale} categories={years} digits={0} ariaLabel={t.road.title}
                series={[{ name: t.road.accidents, data: col("accidents"), slot: 0 }, { name: t.road.blesses, data: col("blesses"), slot: 1 },
                  { name: t.road.tues, data: col("tues"), slot: 2 }]} />
              <p className="mt-3 max-w-[90ch] text-xs text-ink-2">{t.road.note}</p>
              {note("accidents")}
            </Card>
            <Card data-testid="auto-rate">
              <CardHeader><div><CardTitle>{t.road.rateTitle}</CardTitle><CardDescription>{t.road.rateSub}</CardDescription></div></CardHeader>
              <Chart kind="bar" locale={locale} categories={years} digits={1} ariaLabel={t.road.rateTitle}
                series={[{ name: t.road.acc10k, data: rows.map((r) => r.accidents10k), slot: 0 }, { name: t.road.tues10k, data: rows.map((r) => r.tues10k), slot: 2 }]} />
              {note("accidents", true)}
            </Card>
          </div>
        </PageTab>
        <PageTab id="compagnies" className="space-y-6">
          <BranchSections locale={locale} branch="auto" t={t} lastYear={lastYear} shares={shares} cga={branchCga(market, "auto")} ratios={branchRatios(getBenchmark(), "auto")} />
        </PageTab>
        <PageTab id="detail" className="space-y-6">
          <Card data-testid="auto-table">
            <CardHeader><CardTitle>{t.tableTitle}</CardTitle></CardHeader>
            <ChartTable summary={t.table} caption={t.tableTitle} exportLabel={t.exportLabel} filename="auto-ftusa"
              columns={[{ label: d.year }, ...FIELDS.map((f) => ({ label: t.fields[f], numeric: true })), { label: t.fleet.prime, numeric: true },
                { label: `${t.tech.sp} (%)`, numeric: true }, { label: `${t.tech.combine} (%)`, numeric: true }, { label: t.report }]}
              rows={rows.map((r) => {
                const s = fieldSource(auto, r.annee, "primes_acquises");
                return [{ raw: r.annee, text: String(r.annee) }, ...FIELDS.map((f) => ({ raw: r.v[f], text: val(f, r.v[f]) })),
                  { raw: r.primeMoyenne, text: n(r.primeMoyenne, 0) }, { raw: r.sp, text: n(r.sp) }, { raw: r.combine, text: n(r.combine) },
                  { raw: s.rapport, text: s.rapport === null ? d.na : `${s.rapport}, p. ${s.page}` }];
              })} />
          </Card>

          <RevisionsCard locale={locale} data={auto} t={t.revisions} fields={t.fields} format={val} testId="auto-revisions" />

          <Card data-testid="auto-method">
            <CardHeader><CardTitle>{t.method}</CardTitle></CardHeader>
            <ul className="list-disc space-y-1 ps-5 text-sm text-ink-2">{t.methodText.map((m) => <li key={m}>{m}</li>)}</ul>
          </Card>
        </PageTab>
      </PageTabs>
    </div>
  );
}
