import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { CalendarPlus } from "lucide-react";
import { Chart } from "@/components/chart";
import { ChartTable, DataTable } from "@/components/data-table";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getCompanies, getMeta, getPublications, getSources } from "@/lib/data";
import { colon, fmtDate, fmtNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { articleLabel, getCalendrierDict, periodLabel } from "@/lib/i18n-calendrier";
import { fill } from "@/lib/i18n-plus";
import { OperationsBoard } from "@/components/operations-board";
import { OPERATIONS_TXT } from "@/lib/operations";
import { annualTrend, filings, KINDS, LAW, LAW_URL, periodKey, punctuality, upcoming, type Kind } from "@/lib/publication-calendar";
import { sectionMeta, SITE_URL } from "@/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "calendar", getCalendrierDict(locale).title);
}

const SOURCE: Record<Kind, string> = { trimestre: "cmf_indic_trim", semestre: "cmf_etats", annuel: "cmf_etats" };

export default async function CalendrierPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const t = getCalendrierDict(locale);
  const num = (v: number | null) => fmtNumber(v, locale, v !== null && !Number.isInteger(v) ? 1 : 0) ?? d.na;
  const date = (iso: string) => fmtDate(iso, locale) ?? iso;

  // Le site est reconstruit à chaque collecte : « aujourd'hui » est le jour de la dernière collecte.
  const today = getMeta().genere_le.slice(0, 10);
  const companies = getCompanies();
  const names = new Map(companies.map((c) => [c.id, c.nom]));
  const all = companies.map((c) => c.id);
  const listed = companies.filter((c) => c.cotee).map((c) => c.id);
  const f = filings(getPublications());
  const next = upcoming(f, today);
  const trend = annualTrend(f, today);
  const listUrl = new Map(getSources().map((s) => [s.id, s.url]));

  const sp = getSpacesDict(locale).tabs;
  return (
    <div className="space-y-6" data-testid="calendrier-page">
      <PageTitle locale={locale} title={t.title} intro={t.intro} />

      <PageTabs locale={locale} tabs={[{ id: "echeances", label: sp.echeances! }, { id: "operations", label: OPERATIONS_TXT[locale].tab }, ...KINDS.map((k) => ({ id: k, label: sp[k]! })), { id: "tendance", label: sp.tendance! }]}>
        <PageTab id="echeances" className="space-y-6">
          <Card data-testid="cal-next">
            <CardHeader>
              <div><CardTitle>{t.next.title}</CardTitle><CardDescription>{t.next.sub}</CardDescription></div>
            </CardHeader>
            <ol className="divide-y divide-line">
              {next.map(({ period: p, daysLeft, online, previous }) => (
                <li key={periodKey(p)} className="grid gap-x-8 gap-y-1 py-4 first:pt-0 lg:grid-cols-[13rem_1fr]" data-testid={`cal-${periodKey(p)}`}>
                  <div>
                    <p className="tabular text-lg font-semibold">{date(p.deadline)}</p>
                    <p className="text-sm text-ink-2">{daysLeft === 0 ? t.next.today : daysLeft === 1 ? t.next.tomorrow : fill(t.next.left, { n: daysLeft })}</p>
                  </div>
                  <div>
                    <h3 className="flex flex-wrap items-center gap-x-3 gap-y-1 font-medium">
                      {periodLabel(p, locale)}<Badge>{t.next.scope[p.kind]}</Badge>
                      {online > 0 && <Badge>{fill(t.next.online, { n: online })}</Badge>}
                    </h3>
                    {previous && (
                      <p className="mt-1 max-w-[90ch] text-sm text-ink-2">
                        {fill(previous.first === previous.last ? t.next.beforeSame : previous.middle === previous.last ? t.next.beforeShort : t.next.before, { p: periodLabel(previous.period, locale, "short"), n: previous.n, a: date(previous.first), b: date(previous.middle), c: date(previous.last) })}
                      </p>
                    )}
                    <a href={`${LAW_URL}#page=${LAW[p.kind].page}`} target="_blank" rel="noopener" className="mt-1 inline-block text-sm text-accent underline underline-offset-2">
                      {fill(t.next.law, { a: articleLabel(LAW[p.kind].article, locale) })}
                    </a>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 no-print">
              <a href={`${SITE_URL}/agenda/echeances-${locale}.ics`} data-testid="cal-ics"
                className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-accent-ink">
                <CalendarPlus size={16} aria-hidden />{t.next.ics}
              </a>
              <p className="text-sm text-ink-2">{t.next.icsNote}</p>
            </div>
          </Card>
        </PageTab>
        <PageTab id="operations"><OperationsBoard locale={locale} today={today} names={names} /></PageTab>
        {KINDS.map((kind) => {
          const p = punctuality(f, kind, today, kind === "annuel" ? all : listed);
          const first = p.periods[0]!, latest = p.periods.at(-1)!;
          const label = (x: typeof first) => (kind === "annuel" ? String(x.annee) : periodLabel(x, locale, "short"));
          return (
            <PageTab key={kind} id={kind}><Card data-testid={`cal-punct-${kind}`}>
              <CardHeader>
                <div>
                  <CardTitle>{t.punct.title[kind]}</CardTitle>
                  <CardDescription>{fill({ trimestre: t.punct.sub, semestre: t.punct.subHalf, annuel: t.punct.subAnnual }[kind], { a: label(first), b: label(latest), d: p.legalDays })}</CardDescription>
                </div>
              </CardHeader>
              <DataTable
                columns={[{ label: t.punct.company }, { label: t.punct.median, numeric: true }, { label: t.punct.range, numeric: true },
                  { label: t.punct.onTime, numeric: true }, { label: t.punct.docs, numeric: true }, { label: fill(t.punct.last, { p: label(latest) }), numeric: true }]}
                rows={p.rows.map((r) => {
                  const range = r.min === null ? d.na : `${r.min} – ${r.max}`;
                  const onTime = r.n ? fill(t.punct.of, { n: r.onTime, t: r.n }) : d.na;
                  const docs = fill(t.punct.of, { n: r.n, t: p.periods.length });
                  return [
                    { raw: names.get(r.company_id) ?? r.company_id, text: names.get(r.company_id) ?? "", href: `/${locale}/compagnies/${r.company_id}/`, internal: true },
                    { raw: r.median, text: num(r.median) },
                    { raw: r.min === null ? null : range, text: range },
                    { raw: r.n ? onTime : null, text: onTime },
                    { raw: docs, text: docs },
                    r.last ? { raw: r.last.date, text: fill(t.punct.lastCell, { d: date(r.last.date), n: r.last.days }), href: r.last.url } : { raw: null, text: d.na },
                  ];
                })}
                filename={`ponctualite-${kind}`} caption={t.punct.title[kind]} exportLabel={d.exportLabel} />
              <SourceNote locale={locale} sourceId={SOURCE[kind]} url={listUrl.get(SOURCE[kind])} calculated />
            </Card></PageTab>
          );
        })}
        <PageTab id="tendance" className="space-y-6">
          <Card data-testid="cal-trend">
            <CardHeader><div><CardTitle>{t.trend.title}</CardTitle><CardDescription>{t.trend.sub}</CardDescription></div></CardHeader>
            <Chart locale={locale} kind="line" digits={0} categories={trend.map((x) => String(x.annee))} ariaLabel={t.trend.title}
              series={[{ name: t.trend.name, data: trend.map((x) => x.median) }]} />
            <p className="mt-2 text-sm text-ink-2">{t.trend.note}</p>
            <ChartTable summary={d.showTable} filename="delai-etats-annuels" caption={t.trend.title} exportLabel={d.exportLabel}
              columns={[{ label: t.trend.year }, { label: t.trend.name, numeric: true }, { label: t.trend.n, numeric: true }]}
              rows={trend.map((x) => [{ raw: x.annee, text: String(x.annee) }, { raw: x.median, text: num(x.median) }, { raw: x.n, text: String(x.n) }])} />
            <SourceNote locale={locale} sourceId="cmf_etats" url={listUrl.get("cmf_etats")} calculated />
          </Card>

          <Card data-testid="cal-read">
            <CardHeader><CardTitle>{t.read.title}</CardTitle></CardHeader>
            <ul className="list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink-2">
              {t.read.items.map((x) => <li key={x} className="max-w-[90ch]">{x}</li>)}
            </ul>
          </Card>
        </PageTab>
      </PageTabs>
    </div>
  );
}
