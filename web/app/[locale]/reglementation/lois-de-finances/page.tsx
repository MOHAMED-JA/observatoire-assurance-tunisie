import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { CodeChanges } from "@/components/code-changes";
import { KpiTile } from "@/components/kpi-tile";
import { LfExplorer } from "@/components/lf-explorer";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card } from "@/components/ui/card";
import { foldLaw, LAW_YEARS } from "@/lib/code-changes";
import { getLoisFinances, getReglementation } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { getLfDict } from "@/lib/i18n-lf";
import { PATHS } from "@/lib/nav";
import { blockAnchors } from "@/lib/reglementation";
import { sectionMeta } from "@/lib/seo";
import type { RegBlock } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const L = getLfDict(locale);
  return sectionMeta(locale, "regulation", L.title, L.shareDescription, "lois-de-finances/");
}

/** Lien vers le passage cité de chaque loi dans le lecteur du site ; aucun si le passage ne s'y trouve plus. */
function lawLinks(locale: Locale): Record<string, string> {
  const docs = getReglementation().documents;
  const out: Record<string, string> = {};
  for (const y of LAW_YEARS) {
    const loi = getLoisFinances().lois.find((l) => l.annee === y.annee);
    const l = loi?.langue === "fr" ? "fr" : "ar";
    const file = docs.find((x) => x.slug === loi?.slug)?.versions[l]?.fichier;
    const path = file ? join(process.cwd(), "public", file) : null;
    if (!loi?.slug || !path || !y.mesures.length || !existsSync(path)) continue;
    const blocks = (JSON.parse(readFileSync(path, "utf-8")) as { blocs: RegBlock[] }).blocs;
    const anchors = blockAnchors(blocks);
    for (const m of y.mesures) {
      const i = blocks.findIndex((b) => foldLaw(b.x).includes(foldLaw(m.extrait)));
      if (i >= 0) out[`${y.annee}-${m.num}`] = `/${locale}/${PATHS.regulation}${loi.slug}/?langue=${l}#${anchors[i]}`;
    }
  }
  return out;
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
              <KpiTile locale={locale} label={t(L.kpiNew, { y: c.precedente })} value={c.lignes.filter((x) => x.statut === "nouveau").length} digits={0}
                sourceId={recente.source_id} url={recente.url} collected={recente.date_collecte} calculated testId="lf-kpi-new" />
            )}
          </div>
          <CodeChanges locale={locale} hrefs={lawLinks(locale)} />
          <LfExplorer data={data} locale={locale} />
          <SourceNote locale={locale} sourceId={recente.source_id} url={recente.url} collected={recente.date_collecte} calculated />
        </>
      )}
    </>
  );
}
