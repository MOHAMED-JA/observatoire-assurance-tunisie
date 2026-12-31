import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { BranchSections } from "@/components/branch-sections";
import { Chart, type ChartProps } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { KpiTile } from "@/components/kpi-tile";
import { NoteBouton } from "@/components/note-reunion";
import { PageTitle } from "@/components/page-title";
import { RevisionsCard } from "@/components/revisions-card";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { branchCga, branchLong, branchRatios, branchShares } from "@/lib/branch-page";
import { growthPct } from "@/lib/branches";
import { getBenchmark, getMarket } from "@/lib/data";
import { fmtNumber, unitM, type SiteLocale } from "@/lib/format";
import { fieldSource, type Num } from "@/lib/ftusa-branch";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getVieDict } from "@/lib/i18n-vie";
import { lifeRows, type LifeField } from "@/lib/life-branch";
import { sectionMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "life", getVieDict(locale).title);
}

const FIELDS: LifeField[] = ["primes_emises", "prestations_payees", "variation_provision", "provision_mathematique", "frais_gestion", "solde_financier", "resultat_technique"];

export default async function ViePage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const t = getVieDict(locale);
  const n = (v: Num | undefined, digits = 1) => fmtNumber(v ?? null, locale, digits) ?? d.na;

  const market = getMarket();
  const vie = market.vie;
  const rows = vie ? lifeRows(vie) : [];
  const last = rows.at(-1);
  if (!vie || !last) notFound();
  const prev = rows.at(-2);
  const br = market.secteur?.branches;
  const long = br ? branchLong(br, "vie") : null;
  const lastYear = br?.annees.at(-1)?.annee ?? null;
  const shares = br && lastYear !== null ? branchShares(br, "vie", lastYear) : null;

  const y = last.annee;
  const from = rows[0]!.annee;
  const years = rows.map((r) => String(r.annee));
  const col = (f: LifeField) => rows.map((r) => r.v[f]);
  const growth = (f: LifeField) => {
    const g = growthPct(last.v[f], prev?.v[f] ?? null);
    return g === null ? d.na : `${g >= 0 ? "+" : ""}${n(g)}`;
  };
  const url = (f: LifeField) => fieldSource(vie, y, f).url;
  const note = (f: LifeField, calculated = false) => {
    const s = fieldSource(vie, y, f);
    return <SourceNote locale={locale} sourceId={vie.source_id} url={s.url} page={s.page} calculated={calculated} />;
  };
  const block = (id: string, x: { title: string; sub: string }, chart: Pick<ChartProps, "kind" | "unit" | "series"> & { categories?: string[] }, foot: ReactNode) => (
    <Card data-testid={`vie-${id}`}>
      <CardHeader><div><CardTitle>{fill(x.title, { from })}</CardTitle><CardDescription>{x.sub}</CardDescription></div></CardHeader>
      <Chart locale={locale} categories={years} digits={1} ariaLabel={fill(x.title, { from })} {...chart} />
      {foot}
    </Card>
  );

  const sp = getSpacesDict(locale).tabs;
  return (
    <div className="space-y-6" data-testid="vie-page">
      <PageTitle locale={locale} title={t.title} intro={fill(t.intro, { from })} />
      <div className="flex flex-wrap items-center gap-3"><NoteBouton locale={locale} cible="vie" /></div>

      <PageTabs locale={locale} tabs={[{ id: "essentiel", label: sp.essentiel! }, { id: "epargne", label: sp.epargne! }, { id: "compagnies", label: sp.compagnies! }, { id: "detail", label: sp.detail! }]}>
        <PageTab id="essentiel" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <KpiTile locale={locale} testId="vie-kpi-primes" label={fill(t.kpi.primes, { y })} value={last.v.primes_emises} digits={1} unit={unitM(locale)}
              hint={fill(t.kpi.primesSub, { g: growth("primes_emises") })} sourceId={vie.source_id} url={url("primes_emises")} />
            <KpiTile locale={locale} testId="vie-kpi-part" label={fill(t.kpi.part, { y: lastYear ?? "" })} value={long?.part.at(-1) ?? null} digits={1} unit="%"
              hint={t.kpi.partSub} sourceId="ftusa_secteur" url={shares?.url} calculated />
            <KpiTile locale={locale} testId="vie-kpi-pm" label={fill(t.kpi.pm, { y })} value={last.v.provision_mathematique} digits={1} unit={unitM(locale)}
              hint={fill(t.kpi.pmSub, { g: growth("provision_mathematique") })} sourceId={vie.source_id} url={url("provision_mathematique")} />
            <KpiTile locale={locale} testId="vie-kpi-paid" label={fill(t.kpi.paid, { y })} value={last.v.prestations_payees} digits={1} unit={unitM(locale)}
              hint={t.kpi.paidSub} sourceId={vie.source_id} url={url("prestations_payees")} />
            <KpiTile locale={locale} testId="vie-kpi-frais" label={fill(t.kpi.frais, { y })} value={last.frais} digits={1} unit="%"
              hint={t.kpi.fraisSub} sourceId={vie.source_id} url={url("frais_gestion")} calculated />
            <KpiTile locale={locale} testId="vie-kpi-result" label={fill(t.kpi.result, { y })} value={last.v.resultat_technique} digits={1} unit={unitM(locale)}
              hint={fill(t.kpi.resultSub, { p: n(last.resultat) })} sourceId={vie.source_id} url={url("resultat_technique")} />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            {block("flows", t.flows, { kind: "line", unit: unitM(locale), series: [{ name: t.flows.primes, data: col("primes_emises"), slot: 0 }, { name: t.flows.paid, data: col("prestations_payees"), slot: 1 }] },
              <><p className="mt-3 max-w-[90ch] text-xs text-ink-2">{t.flows.note}</p>{note("primes_emises")}</>)}
            {long && block("part", t.part, { kind: "line", unit: "%", categories: long.years.map(String), series: [{ name: t.part.name, data: long.part, slot: 1 }] },
              <SourceNote locale={locale} sourceId="ftusa_secteur" url={shares?.url} page={shares?.page} calculated />)}
          </div>
        </PageTab>
        <PageTab id="epargne" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {block("pm", t.pm, { kind: "bar", unit: unitM(locale), series: [{ name: t.pm.name, data: col("provision_mathematique"), slot: 3 }] }, note("provision_mathematique"))}
            {block("frais", t.frais, { kind: "line", unit: "%", series: [{ name: t.frais.name, data: rows.map((r) => r.frais), slot: 1 }] }, note("frais_gestion", true))}
            {block("result", t.result, { kind: "bar", unit: unitM(locale), series: [{ name: t.result.result, data: col("resultat_technique"), slot: 0 }, { name: t.result.fin, data: col("solde_financier"), slot: 2 }] }, note("resultat_technique"))}
            {block("rate", t.rate, { kind: "bar", unit: "%", series: [{ name: t.rate.name, data: rows.map((r) => r.resultat), slot: 0 }] }, note("resultat_technique", true))}
          </div>
        </PageTab>
        <PageTab id="compagnies" className="space-y-6">
          <BranchSections locale={locale} branch="vie" t={t} lastYear={lastYear} shares={shares} cga={branchCga(market, "vie")} ratios={branchRatios(getBenchmark(), "vie")} />
        </PageTab>
        <PageTab id="detail" className="space-y-6">
          <Card data-testid="vie-table">
            <CardHeader><CardTitle>{t.tableTitle}</CardTitle></CardHeader>
            <ChartTable summary={t.table} caption={t.tableTitle} exportLabel={t.exportLabel} filename="vie-ftusa"
              columns={[{ label: d.year }, ...FIELDS.map((f) => ({ label: t.fields[f], numeric: true })), { label: t.frais.name, numeric: true },
                { label: t.rate.name, numeric: true }, { label: t.report }]}
              rows={rows.map((r) => {
                const s = fieldSource(vie, r.annee, "primes_emises");
                return [{ raw: r.annee, text: String(r.annee) }, ...FIELDS.map((f) => ({ raw: r.v[f], text: n(r.v[f]) })),
                  { raw: r.frais, text: n(r.frais) }, { raw: r.resultat, text: n(r.resultat) },
                  { raw: s.rapport, text: s.rapport === null ? d.na : `${s.rapport}, p. ${s.page}` }];
              })} />
          </Card>

          <RevisionsCard locale={locale} data={vie} t={t.revisions} fields={t.fields} format={(_, v) => n(v)} testId="vie-revisions" />

          <Card data-testid="vie-method">
            <CardHeader><CardTitle>{t.method}</CardTitle></CardHeader>
            <ul className="list-disc space-y-1 ps-5 text-sm text-ink-2">{t.methodText.map((m) => <li key={m}>{m}</li>)}</ul>
          </Card>
        </PageTab>
      </PageTabs>
    </div>
  );
}
