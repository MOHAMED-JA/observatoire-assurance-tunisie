import type { Metadata } from "next";
import { KpiTile } from "@/components/kpi-tile";
import { LfExplorer } from "@/components/lf-explorer";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card } from "@/components/ui/card";
import { getLoisFinances } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getLfDict } from "@/lib/i18n-lf";
import { PATHS } from "@/lib/nav";
import { shareMeta } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const L = getLfDict(locale);
  return { title: L.title, ...shareMeta(locale, `${L.title} · ${getDict(locale).site}`, L.shareDescription, `${PATHS.regulation}lois-de-finances/`, getDict(locale).site) };
}

export default async function LoisFinancesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const L = getLfDict(locale);
  const data = getLoisFinances();
  const [recente] = data.lois;
  const c = data.comparaison;
  return (
    <>
      <PageTitle locale={locale} title={L.title} intro={L.intro} />
      {!recente ? (
        <Card><p className="text-ink-2" data-testid="lf-no-data">{L.noData}</p></Card>
      ) : (
        <>
          <div className="mb-10 grid gap-4 sm:grid-cols-3" data-testid="lf-kpis">
            <KpiTile locale={locale} label={t(L.kpiArticles, { y: recente.annee })} value={recente.nb_articles} digits={0}
              sourceId={recente.source_id} url={recente.url} collected={recente.date_collecte} testId="lf-kpi-articles" />
            <KpiTile locale={locale} label={t(L.kpiAssurance, { y: recente.annee })} value={recente.nb_assurance} digits={0}
              sourceId={recente.source_id} url={recente.url} collected={recente.date_collecte} calculated testId="lf-kpi-assurance" />
            {c && (
              <KpiTile locale={locale} label={t(L.kpiNew, { y: c.recente })} value={c.lignes.filter((x) => x.statut === "nouveau").length} digits={0}
                sourceId={recente.source_id} url={recente.url} collected={recente.date_collecte} calculated testId="lf-kpi-new" />
            )}
          </div>
          <LfExplorer data={data} locale={locale} />
          <SourceNote locale={locale} sourceId={recente.source_id} url={recente.url} collected={recente.date_collecte} calculated />
        </>
      )}
    </>
  );
}
