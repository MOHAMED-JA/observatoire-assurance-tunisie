import { VisitCounter } from "@/components/visit-counter";
import { PlainNote } from "@/components/plain-note";
import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, FileText } from "lucide-react";
import { Chart } from "@/components/chart";
import { CompanyLogo } from "@/components/company-logo";
import { ChartTable } from "@/components/data-table";
import { KpiTile } from "@/components/kpi-tile";
import { WhyLink } from "@/components/why-link";
import { LogoRail, type RailCompany } from "@/components/logo-rail";
import { MarketMap } from "@/components/market-map";
import { SourceNote, sourceLabel } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getActivity, getCompanies, getMarket, getMeta, getNews, getRates } from "@/lib/data";
import { PressStrip } from "@/components/press-strip";
import { VisitStrip } from "@/components/visit-strip";
import { fmtDate, fmtNumber, fmtPeriod, newsYear, pctChange, toNumber, type SiteLocale, colon } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { ORG_LOGOS, latestNews, orgOf } from "@/lib/news";
import type { NewsItem } from "@/lib/types";
import { companiesAt, currentQuarter, marketSeries } from "@/lib/series";
import { shareMeta } from "@/lib/seo";
import { datasetLd, ldJson, websiteLd } from "@/lib/jsonld";
import { LINKEDIN } from "@/components/author-credit";
import { rateLabel } from "@/lib/data-labels";
import { localeHref, PATHS } from "@/lib/nav";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  const d = getDict(locale);
  return shareMeta(locale, d.site, d.shareDescription, "", d.site);
}

export default async function Home({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const rates = getRates();
  const market = getMarket();
  const activity = getActivity();
  const companies = getCompanies();
  const names = new Map(companies.map((c) => [c.id, c.nom]));
  const byId = new Map(companies.map((c) => [c.id, c]));

  // taux dont un changement est signalé à qui revient (ligne « Depuis votre visite »)
  const visitRates = ["TAUX_DIRECTEUR", "TMM"].flatMap((code) => (rates[code]?.derniere ? [{ code, label: rateLabel(code, rates[code], locale), value: rates[code].derniere.valeur }] : []));

  const rateTile = (code: string, digits: number, unit: string, testId: string) => {
    const r = rates[code];
    const last = r?.derniere ?? null;
    return (
      <KpiTile key={code} locale={locale} testId={testId} label={rateLabel(code, r, locale)}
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
  const latest = latestNews(getNews());

  // Bandeau des logos : par part de marché (CGA, dernier exercice), puis par nom
  const share = new Map(conc?.parts.map((p) => [p.company_id, p.part_pct]) ?? []);
  const rail: RailCompany[] = [...companies]
    .sort((a, b) => (toNumber(share.get(b.id) ?? null) ?? -1) - (toNumber(share.get(a.id) ?? null) ?? -1)
      || a.nom.localeCompare(b.nom))
    .map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null, site_web: c.site_web ?? null,
      part: share.has(c.id) ? fmtNumber(share.get(c.id) ?? null, locale, 1) : null }));

  const author = { name: "Mohamed Aziz Jaouadi", url: LINKEDIN };
  const sp = getSpacesDict(locale).tabs;
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson([websiteLd(locale, author), datasetLd(locale, getMeta(), market, author)]) }} />
      {/* Bande d'accueil bleu nuit, pleine largeur */}
      <section className="relative -mt-6 mb-6 mx-[calc(50%-50vw)] overflow-hidden bg-night text-night-ink" aria-labelledby="hero-title">
        <div className="grid-lines absolute inset-0" aria-hidden />
        <div aria-hidden className="absolute -top-40 end-[-10%] h-[28rem] w-[28rem] rounded-full bg-[#1550e0]/25 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:py-10">
          <div>
            <h1 id="hero-title" className="font-display text-[2rem] font-semibold leading-[1.08] tracking-tight text-balance text-white md:text-5xl">
              {d.home.title}
            </h1>
            <p className="mt-5 max-w-[52ch] text-[15px] leading-relaxed text-night-ink-2 md:text-base">{d.ui.heroText}</p>
            <dl className="mt-8 grid max-w-md grid-cols-2 gap-x-6 gap-y-5">
              <div>
                <dt className="text-xs text-night-ink-2">{`${d.home.primes} ${lastTotal?.periode ?? ""}`}</dt>
                <dd className="tabular mt-1 font-display text-2xl text-white">
                  {fmtNumber(lastTotal?.valeur ?? null, locale, 0) ?? d.na}<span className="ms-1 text-sm text-night-ink-2">{d.unitMDT}</span>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-night-ink-2">{d.ui.heroCompanies}</dt>
                <dd className="tabular mt-1 font-display text-2xl text-white">{companies.length}</dd>
              </div>
            </dl>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href={`/${locale}/marche/`} className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-medium text-night transition-transform hover:-translate-y-0.5">
                {d.home.seeMarket}<ArrowRight size={16} className="rtl:rotate-180" aria-hidden />
              </Link>
              <Link href={localeHref(locale, PATHS.compare)} className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-sm font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-white/10">
                {d.ui.compareCta}
              </Link>
            </div>
            <PressStrip locale={locale} />
            <VisitStrip locale={locale} taux={visitRates} />
          </div>
          {conc && (
            <div>
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-base font-medium text-white">{t(d.ui.mapTitle, { y: conc.annee })}</h2>
                <p className="text-xs text-night-ink-2"><span className="hidden md:inline">{d.ui.mapSub}</span><span className="md:hidden">{d.ui.mapSubList}</span></p>
              </div>
              <MarketMap locale={locale} year={conc} companies={companies} />
              <p className="mt-3 flex flex-wrap gap-x-3 text-xs text-night-ink-2">
                <span>
                  {d.source}{colon(locale)}{" "}
                  <a href={market.concentration.url_document} target="_blank" rel="noopener" className="text-white underline-offset-2 hover:underline">CGA</a>
                </span>
                <span>{d.home.hhi}{colon(locale)} {fmtNumber(conc.hhi, locale, 0)} ({d.calculated})</span>
              </p>
            </div>
          )}
        </div>
      </section>
      <PlainNote locale={locale} />

      <LogoRail locale={locale} companies={rail} />

      <PageTabs locale={locale} className="scroll-mt-16" tabs={[{ id: "indicateurs", label: d.home.kpis }, { id: "actualites", label: d.ui.latestNews }, { id: "primes", label: d.home.marketTitle }, { id: "trimestre", label: q ? t(d.home.latestTitle, { p: fmtPeriod(q, locale) }) : sp.trimestre! }]}>
        <PageTab id="indicateurs">
          <h2 className="sr-only">{d.home.kpis}</h2>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 max-lg:[&>*:last-child]:col-span-2">
            {rateTile("TAUX_DIRECTEUR", 2, "%", "kpi-taux-directeur")}
            {rateTile("TMM", 2, "%", "kpi-tmm")}
            {rateTile("IPC_GLISSEMENT", 1, "%", "kpi-inflation")}
            {rateTile("FX_EUR", 4, d.unitTND, "kpi-eur")}
            {rateTile("FX_USD", 4, d.unitTND, "kpi-usd")}
            <KpiTile locale={locale} testId="kpi-primes" label={`${d.home.primes} ${lastTotal?.periode ?? ""}`} value={lastTotal?.valeur ?? null}
              digits={1} unit={d.unitMDT} change={pctChange(lastTotal?.valeur ?? null, prevTotal?.valeur ?? null)}
              changeLabel={prevTotal ? t(d.vsPrev, { p: prevTotal.periode }) : undefined} sourceId="cga_stats"
              url={totalMeta?.url_document} collected={totalMeta?.date_collecte}
              changeLink={prevTotal && lastTotal ? <div><WhyLink locale={locale} label={d.home.primes} measure="primes_cga" from={prevTotal.periode} to={lastTotal.periode} /></div> : undefined} />
            <KpiTile locale={locale} testId="kpi-hhi" label={`${d.home.hhi} ${conc?.annee ?? ""}`} value={conc ? toNumber(conc.hhi) : null}
              digits={0} hint={d.home.hhiHint} sourceId="cga_stats" url={market.concentration.url_document}
              collected={market.concentration.date_collecte} calculated />
          </div>
        </PageTab>
        <PageTab id="actualites">
          <Card data-testid="home-news">
            <CardHeader>
              <div><CardTitle>{d.ui.latestNews}</CardTitle><CardDescription>{d.ui.latestNewsSub}</CardDescription></div>
              <Link href={localeHref(locale, PATHS.news)} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                {d.ui.seeAllNews}<ArrowRight size={14} className="rtl:rotate-180" aria-hidden />
              </Link>
            </CardHeader>
            <div className="grid gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
              {([[d.ui.sectorReports, latest.sector, "home-news-sector"], [d.ui.companyReports, latest.companies, "home-news-companies"]] as const)
                .map(([label, list, id]) => (
                  <section key={id} aria-labelledby={id}>
                    <h3 id={id} className="mb-1 text-xs font-medium uppercase tracking-wide text-ink-2">{label}</h3>
                    <ul className="divide-y divide-line" data-testid={id}>
                      {(list as readonly NewsItem[]).map((n) => {
                        const c = n.company_id ? byId.get(n.company_id) : undefined;
                        return (
                          <li key={n.url} className="flex items-center gap-4 py-3">
                            {c ? <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="sm" />
                              : ORG_LOGOS[orgOf(n.source_id)] ? <CompanyLogo nom={ORG_LOGOS[orgOf(n.source_id)]!.nom} cle={orgOf(n.source_id)} logo={ORG_LOGOS[orgOf(n.source_id)]!.logo} size="sm" />
                              : <span className="grid h-8 w-12 shrink-0 place-items-center rounded-md bg-surface-2 text-ink-2"><FileText size={15} aria-hidden /></span>}
                            <div className="min-w-0 flex-1">
                              <a href={n.url} target="_blank" rel="noopener" lang={n.langue} className="group inline-flex items-start gap-1 font-medium hover:text-accent">
                                <span className="line-clamp-2">{n.titre}</span>
                                <ArrowUpRight size={14} className="mt-1 shrink-0 opacity-50 transition-opacity group-hover:opacity-100" aria-hidden />
                              </a>
                              <p className="mt-0.5 flex gap-3 text-xs text-ink-2">
                                <span>{sourceLabel(n.source_id, locale)}</span><span>{n.date ? fmtDate(n.date, locale) : `${d.ui.exercise} ${newsYear(n.titre)}`}</span>
                              </p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                ))}
            </div>
          </Card>
        </PageTab>
        <PageTab id="primes">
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
        </PageTab>
        <PageTab id="trimestre">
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
        </PageTab>
      </PageTabs>
      <VisitCounter locale={locale} l={{ ...d.visits, na: d.na }} />
    </>
  );
}
