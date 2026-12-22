import { ExternalLink } from "lucide-react";
import { Chart } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { KpiTile } from "@/components/kpi-tile";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { fmtNumber, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { getIntermediairesDict } from "@/lib/i18n-intermediaires";
import { agentsShare, missingYears, pageUrl, type Intermediaries } from "@/lib/intermediaries";

const FTUSA_REGISTRES = "https://www.ftusanet.org/liste-des-experts/";

/** Effectifs d'intermédiaires et d'experts, exercice par exercice (rapport annuel du CGA). */
export function IntermediariesSection({ locale, data, na }: { locale: SiteLocale; data: Intermediaries; na: string }) {
  const t = getIntermediairesDict(locale);
  const rows = data.annees.filter((a) => a.total !== null || a.agents !== null || a.courtiers !== null);
  const last = rows.at(-1);
  if (!last) return null;
  // axe continu : un exercice non disponible reste un trou visible, au lieu de rapprocher 2008 et 2012
  const span = Array.from({ length: last.annee - rows[0]!.annee + 1 }, (_, i) => rows[0]!.annee + i);
  const byYear = new Map(rows.map((r) => [r.annee, r]));
  const years = span.map(String);
  const col = (k: "total" | "agents" | "courtiers" | "producteurs_vie" | "experts" | "commissaires_avaries") =>
    span.map((y) => byYear.get(y)?.[k] ?? null);
  const n = (v: number | null) => fmtNumber(v, locale, 0) ?? na;
  const share = agentsShare(last);
  const missing = missingYears(rows);
  const kpis = [
    ["total", t.kpi.total, last.total], ["agents", t.kpi.agents, last.agents], ["courtiers", t.kpi.courtiers, last.courtiers],
    ["producteurs_vie", t.kpi.producteurs, last.producteurs_vie], ["experts", t.kpi.experts, last.experts],
    ["commissaires_avaries", t.kpi.commissaires, last.commissaires_avaries],
  ] as const;
  const cols = [
    { label: t.year }, { label: t.kpi.total, numeric: true }, { label: t.kpi.agents, numeric: true }, { label: t.kpi.courtiers, numeric: true },
    { label: t.kpi.producteurs, numeric: true }, { label: t.kpi.experts, numeric: true }, { label: t.kpi.commissaires, numeric: true }, { label: t.source },
  ];
  return (
    <section className="mt-10 space-y-4" aria-labelledby="inter-title" data-testid="intermediaries">
      <div>
        <h2 id="inter-title" className="font-display text-xl font-semibold text-ink">{t.title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">{t.intro}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {kpis.map(([k, label, v]) => (
          <KpiTile key={k} locale={locale} label={`${label} (${last.annee})`} value={v} digits={0}
            sourceId={data.source_id} url={pageUrl(last.url, last.pages[k])} testId={`inter-kpi-${k}`} />
        ))}
      </div>
      {share !== null && <p className="text-sm" data-testid="inter-share">{fill(t.share, { pct: fmtNumber(share, locale, 1) ?? "", annee: last.annee })}</p>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card data-testid="inter-chart-agents">
          <CardHeader><CardTitle>{t.chartAgents}</CardTitle></CardHeader>
          <Chart kind="line" locale={locale} categories={years} digits={0} ariaLabel={t.chartAgents}
            series={[{ name: t.kpi.total, data: col("total"), slot: 0 }, { name: t.kpi.agents, data: col("agents"), slot: 1 }]} />
        </Card>
        <Card data-testid="inter-chart-others">
          <CardHeader><CardTitle>{t.chartOthers}</CardTitle></CardHeader>
          <Chart kind="bar" locale={locale} categories={years} digits={0} ariaLabel={t.chartOthers}
            series={[{ name: t.kpi.courtiers, data: col("courtiers"), slot: 2 }, { name: t.kpi.producteurs, data: col("producteurs_vie"), slot: 3 }]} />
        </Card>
      </div>

      <Card data-testid="inter-table">
        <CardHeader><div><CardTitle>{t.chartExperts}</CardTitle><CardDescription>{t.expertsNote}</CardDescription></div></CardHeader>
        <Chart kind="bar" locale={locale} categories={years} digits={0} ariaLabel={t.chartExperts}
          series={[{ name: t.kpi.experts, data: col("experts"), slot: 4 }, { name: t.kpi.commissaires, data: col("commissaires_avaries"), slot: 5 }]} />
        <ChartTable summary={t.table} caption={t.table} exportLabel={t.exportLabel} filename="intermediaires-cga" columns={cols}
          rows={rows.map((r) => [
            { raw: r.annee, text: String(r.annee) }, { raw: r.total, text: n(r.total) }, { raw: r.agents, text: n(r.agents) },
            { raw: r.courtiers, text: n(r.courtiers) }, { raw: r.producteurs_vie, text: n(r.producteurs_vie) },
            { raw: r.experts, text: n(r.experts) }, { raw: r.commissaires_avaries, text: n(r.commissaires_avaries) },
            { raw: pageUrl(r.url, r.pages.total ?? r.pages.agents), text: fill(t.page, { annee: r.annee, page: r.pages.total ?? r.pages.agents ?? "" }) },
          ])} />
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs" data-testid="inter-reports">
          {rows.map((r) => (
            <a key={r.annee} href={pageUrl(r.url, r.pages.total ?? r.pages.agents)} target="_blank" rel="noopener" className="text-accent underline underline-offset-2">
              {fill(t.page, { annee: r.annee, page: r.pages.total ?? r.pages.agents ?? "" })}
            </a>
          ))}
        </p>
        {missing.length > 0 && <p className="mt-2 text-xs text-ink-2" data-testid="inter-missing">{fill(t.missing, { list: missing.join(", ") })}</p>}
        <p className="mt-2 text-xs text-ink-2">
          {t.registers}{" "}
          <a href={FTUSA_REGISTRES} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent underline underline-offset-2">{t.registersLink}<ExternalLink size={11} aria-hidden /></a>
        </p>
        <SourceNote locale={locale} sourceId={data.source_id} url={pageUrl(last.url, last.pages.total)} page={last.pages.total} />
      </Card>
    </section>
  );
}
