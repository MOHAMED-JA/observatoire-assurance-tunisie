import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Chart } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { FreshnessBanner } from "@/components/freshness";
import { KpiTile } from "@/components/kpi-tile";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getActivity, getCompanies, getMarket, getMeta, getRates, getSources } from "@/lib/data";
import { fmtNumber, fmtPeriod, pctChange, toNumber, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { companiesAt, currentQuarter, marketSeries } from "@/lib/series";

export default async function Home({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const rates = getRates();
  const market = getMarket();
  const activity = getActivity();
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));

  const rateTile = (code: string, digits: number, unit: string, testId: string) => {
    const r = rates[code];
    const last = r?.derniere ?? null;
    return (
      <KpiTile key={code} locale={locale} testId={testId} label={locale === "ar" ? r?.libelle_ar ?? code : r?.libelle_fr ?? code}
        value={last ? toNumber(last.valeur) : null} digits={digits} unit={unit} asOf={last?.date}
        sourceId={last?.source_id ?? "bct_indicateurs"} url={last?.url_document} published={last?.date_publication}
        collected={last?.date_collecte} monthly={r?.frequence === "mensuelle"} />
    );
  };

  const total = marketSeries(market, "primes_nettes_marche", "total");
  const vie = marketSeries(market, "primes_nettes_marche", "vie");
  const nonVie = marketSeries(market, "primes_nettes_marche", "non_vie");
  const lastTotal = total.at(-1) ?? null;
  const prevTotal = total.at(-2) ?? null;
  const totalMeta = market.series["primes_nettes_marche.total"]?.serie.at(-1);
  const conc = market.concentration.annees.at(-1) ?? null;
  const years = total.map((p) => p.periode);

  const q = currentQuarter(activity);
  const cumul = q ? companiesAt(activity, "primes_emises.total", `${q}-cumul`) : [];

  return (
    <>
      <PageTitle title={d.home.title} intro={d.tagline} />
      <FreshnessBanner locale={locale} sources={getSources()} meta={getMeta()} />

      <h2 className="mt-8 mb-3 text-lg font-semibold">{d.home.kpis}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rateTile("TAUX_DIRECTEUR", 2, "%", "kpi-taux-directeur")}
        {rateTile("TMM", 2, "%", "kpi-tmm")}
        {rateTile("IPC_GLISSEMENT", 1, "%", "kpi-inflation")}
        {rateTile("FX_EUR", 4, d.unitTND, "kpi-eur")}
        {rateTile("FX_USD", 4, d.unitTND, "kpi-usd")}
        <KpiTile locale={locale} testId="kpi-primes" label={`${d.home.primes} ${lastTotal?.periode ?? ""}`} value={lastTotal?.valeur ?? null}
          digits={1} unit={d.unitMDT} change={pctChange(lastTotal?.valeur ?? null, prevTotal?.valeur ?? null)}
          changeLabel={prevTotal ? t(d.vsPrev, { p: prevTotal.periode }) : undefined} sourceId="cga_stats"
          url={totalMeta?.url_document} collected={totalMeta?.date_collecte} />
        <KpiTile locale={locale} testId="kpi-hhi" label={`${d.home.hhi} ${conc?.annee ?? ""}`} value={conc ? toNumber(conc.hhi) : null}
          digits={0} hint={d.home.hhiHint} sourceId="cga_stats" url={market.concentration.url_document}
          collected={market.concentration.date_collecte} calculated />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <div><CardTitle>{d.home.marketTitle}</CardTitle><CardDescription>{d.home.marketSub}</CardDescription></div>
            <Link href={`/${locale}/marche/`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
              {d.home.seeMarket}<ArrowRight size={14} className="rtl:rotate-180" aria-hidden />
            </Link>
          </CardHeader>
          <Chart kind="bar" locale={locale} categories={years} unit={d.unitMDT} ariaLabel={d.home.marketTitle}
            series={[
              { name: d.branches.vie!, data: years.map((y) => vie.find((p) => p.periode === y)?.valeur ?? null), stack: "m", slot: 0 },
              { name: d.branches.non_vie!, data: years.map((y) => nonVie.find((p) => p.periode === y)?.valeur ?? null), stack: "m", slot: 1 },
            ]} />
          <ChartTable summary={d.showTable} caption={d.home.marketTitle} exportLabel={d.exportLabel} filename="primes-marche"
            columns={[{ label: d.year }, { label: `${d.branches.vie} (${d.unitMDT})`, numeric: true }, { label: `${d.branches.non_vie} (${d.unitMDT})`, numeric: true }, { label: `${d.branches.total} (${d.unitMDT})`, numeric: true }]}
            rows={years.map((y) => [vie, nonVie, total].reduce((row, s) => {
              const v = s.find((p) => p.periode === y)?.valeur ?? null;
              row.push({ raw: v, text: fmtNumber(v, locale, 1) ?? d.na });
              return row;
            }, [{ raw: y, text: y }] as { raw: string | number | null; text: string }[]))} />
          <SourceNote locale={locale} sourceId="cga_stats" url={totalMeta?.url_document} collected={totalMeta?.date_collecte} />
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>{q ? t(d.home.latestTitle, { p: fmtPeriod(q, locale) }) : d.na}</CardTitle>
              <CardDescription>{d.home.latestSub}</CardDescription>
            </div>
            <Link href={`/${locale}/compagnies/`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
              {d.home.seeCompanies}<ArrowRight size={14} className="rtl:rotate-180" aria-hidden />
            </Link>
          </CardHeader>
          <Chart kind="hbar" locale={locale} categories={cumul.map((c) => names.get(c.id) ?? String(c.id))} unit={d.unitMDT}
            ariaLabel={d.home.latestSub} height={Math.max(200, cumul.length * 36)}
            series={[{ name: d.bases.primes_emises!, data: cumul.map((c) => c.valeur), slot: 0 }]} />
          <ChartTable summary={d.showTable} caption={d.home.latestSub} exportLabel={d.exportLabel} filename={`primes-emises-${q ?? ""}`}
            columns={[{ label: d.company }, { label: `${d.bases.primes_emises} (${d.unitMDT})`, numeric: true }, { label: d.source }]}
            rows={cumul.map((c) => {
              const doc = activity.documents[c.doc];
              return [
                { raw: names.get(c.id) ?? String(c.id), text: names.get(c.id) ?? String(c.id) },
                { raw: c.valeur, text: fmtNumber(c.valeur, locale, 1) ?? d.na },
                { raw: doc?.url ?? null, text: `CMF${c.page ? ` p. ${c.page}` : ""}`, href: doc?.url },
              ];
            })} />
          <SourceNote locale={locale} sourceId="cmf_indic_trim" url="https://www.cmf.tn/?q=indicateurs-d-activit-" />
        </Card>
      </div>
    </>
  );
}
