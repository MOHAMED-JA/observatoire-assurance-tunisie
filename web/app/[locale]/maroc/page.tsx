import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import { CircleCheck, Ruler, TriangleAlert } from "lucide-react";
import { Chart } from "@/components/chart";
import { ChartTable } from "@/components/data-table";
import { KpiTile } from "@/components/kpi-tile";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Badge } from "@/components/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { pageUrl } from "@/lib/analysis";
import { getAgents, getAnalysis, getMarket, getMaroc, getRates } from "@/lib/data";
import { colon, fmtDate, fmtNumber, pctSign, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getMarocDict } from "@/lib/i18n-maroc";
import { fill } from "@/lib/i18n-plus";
import { compareAlgerie, compareFinance, compareMaroc, compareSinistres, DZ_BRANCHES, dzKpi, dzMotif, dzSocietes, GROUPS, pibFx, pibKpi, STRUCT4, type Maroc, type Pair, type PibCell } from "@/lib/maroc";
import type { Sector } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "morocco", getMarocDict(locale).title);
}

function Sources({ locale, sector, maroc, code }: { locale: SiteLocale; sector?: Sector; maroc: Maroc; code: string }) {
  const tn = sector?.rapports.at(-1);
  const ma = maroc.sources[code];
  return (
    <div className="mt-1">
      {tn && <SourceNote locale={locale} sourceId="ftusa_secteur" url={tn.url} />}
      {ma && <SourceNote locale={locale} sourceId="acaps_maroc" url={pageUrl(ma.url, ma.page)} page={ma.page} />}
    </div>
  );
}

type Level = "same" | "close" | "order";
const LEVEL_ICON = { same: CircleCheck, close: TriangleAlert, order: Ruler } as const;

/** Mention de comparabilité placée sous le graphique : niveau + ce qui diffère d'un pays à l'autre. */
function Cmp({ locale, id, level, why }: { locale: SiteLocale; id: string; level: Level; why: string }) {
  const t = getMarocDict(locale).cmp;
  const Icon = LEVEL_ICON[level];
  return (
    <p className="mt-3 max-w-[90ch] text-xs leading-relaxed text-ink-2" data-testid={`cmp-${id}`} data-level={level}>
      <span className="font-medium text-ink">{t.label}{colon(locale)}</span>{" "}
      <Badge variant="outline"><Icon size={12} aria-hidden />{t.levels[level]}</Badge>{" "}{why}
    </p>
  );
}

function PairChart({ locale, id, title, sub, data, unit, digits, children, sector, maroc, code, level, why }: {
  locale: SiteLocale; id: string; title: string; sub: string; data: Pair; unit: string; digits: number; children?: React.ReactNode;
  sector?: Sector; maroc: Maroc; code: string; level: Level; why: string;
}) {
  const d = getDict(locale);
  const t = getMarocDict(locale);
  const n = (v: number | null) => fmtNumber(v, locale, digits) ?? d.na;
  return (
    <Card data-testid={`maroc-${id}`}>
      <CardHeader><div><CardTitle>{title}</CardTitle><CardDescription>{sub}</CardDescription></div></CardHeader>
      <Chart kind="line" locale={locale} categories={data.years.map(String)} unit={unit} digits={digits} ariaLabel={title}
        series={[{ name: t.tn, data: data.tn, slot: 0 }, { name: t.ma, data: data.ma, slot: 1 }]} />
      <Cmp locale={locale} id={id} level={level} why={why} />
      {children}
      <ChartTable summary={d.showTable} caption={title} exportLabel={d.exportLabel} filename={`tunisie-maroc-${id}`}
        columns={[{ label: d.year }, { label: `${t.tn} (${unit})`, numeric: true }, { label: `${t.ma} (${unit})`, numeric: true }]}
        rows={data.years.map((y, i) => [{ raw: y, text: String(y) }, { raw: data.tn[i] ?? null, text: n(data.tn[i] ?? null) },
          { raw: data.ma[i] ?? null, text: n(data.ma[i] ?? null) }])} />
      <Sources locale={locale} sector={sector} maroc={maroc} code={code} />
    </Card>
  );
}

function MaChart({ locale, id, title, sub, years, names, series, maroc, code, children }: {
  locale: SiteLocale; id: string; title: string; sub: string; years: number[]; names: string[]; series: (number | null)[][];
  maroc: Maroc; code: string; children?: React.ReactNode;
}) {
  const d = getDict(locale);
  const src = maroc.sources[code];
  const n = (v: number | null) => fmtNumber(v, locale, 0) ?? d.na;
  return (
    <Card data-testid={`maroc-${id}`}>
      <CardHeader><div><CardTitle>{title}</CardTitle><CardDescription>{sub}</CardDescription></div></CardHeader>
      <Chart kind="line" locale={locale} categories={years.map(String)} unit={getMarocDict(locale).mdh} digits={0} ariaLabel={title}
        series={names.map((name, i) => ({ name, data: series[i]!, slot: i + 2 }))} />
      {children}
      <ChartTable summary={d.showTable} caption={title} exportLabel={d.exportLabel} filename={`maroc-${id}`}
        columns={[{ label: d.year }, ...names.map((name) => ({ label: `${name} (${getMarocDict(locale).mdh})`, numeric: true }))]}
        rows={years.map((y, i) => [{ raw: y, text: String(y) }, ...series.map((s) => ({ raw: s[i] ?? null, text: n(s[i] ?? null) }))])} />
      {src && <SourceNote locale={locale} sourceId="acaps_maroc" url={pageUrl(src.url, src.page)} page={src.page} />}
    </Card>
  );
}

export default async function MarocPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getMarocDict(locale);
  const d = getDict(locale);
  const maroc = getMaroc();
  const market = getMarket();
  const sector = market.secteur;
  const cmp = compareSinistres(market, maroc);
  const soc = dzSocietes(maroc);
  const c = maroc.series.penetration ? compareMaroc(sector, maroc) : null;
  const f = compareFinance(sector, getAnalysis(), getAgents(), maroc);
  const dz = compareAlgerie(sector, maroc);
  const roeLast = [...f.roeN.keys()].sort((a, b) => a - b).at(-1);
  const prestGap = f.prestations.years.length > 0 && f.prestations.series[2]!.some((v) => v === null);
  const pct = (v: number | null | undefined, dg = 1) => fmtNumber(v ?? null, locale, dg) ?? t.na;
  if (!c || !c.kpi || c.last === null) {
    return (<><PageTitle locale={locale} title={t.title} intro={t.intro} /><p className="text-sm text-ink-2" data-testid="maroc-empty">{t.empty}</p></>);
  }
  const y = c.last;
  const dk = dzKpi(maroc, y, c.growth?.from, c.growth?.to);
  const cell = (pays: string, v: number | null, dg: number, annee?: number) => (
    <div className="min-w-0">
      <dt className="text-xs text-ink-2">{pays}</dt>
      <dd className="tabular font-display text-[1.35rem] leading-none" data-value={v ?? "na"}>{pct(v, dg)}{v !== null && <span className="ms-0.5 text-sm text-ink-2">%</span>}</dd>
      {annee !== undefined && annee !== y && <dd className="mt-1 text-[0.7rem] text-ink-2" title={fill(t.kpiDzYear, { y: annee })}>({annee})</dd>}
    </div>
  );
  const three = (label: string, tn: number | null, ma: number | null, dzc: { valeur: number; annee: number } | null | undefined, testId: string, dg = 1, dzMark = "", extra?: React.ReactNode) => (
    <div className={`rounded-2xl border border-line bg-surface px-4 py-3 shadow-panel sm:p-5${extra ? " lg:col-span-3 lg:grid lg:grid-cols-3 lg:gap-6" : ""}`} data-testid={testId}>
      <div><p className="text-sm text-ink-2">{label}</p>
      <dl className="mt-2 sm:mt-3 grid grid-cols-3 gap-2">
        {cell(t.tn, tn, dg)}
        {cell(t.ma, ma, dg)}
        {cell(t.kpiDz + dzMark, dzc?.valeur ?? null, dg, dzc?.annee)}
      </dl></div>
      {extra}
    </div>
  );
  // PIB et primes derrière le taux de pénétration, chacun dans la monnaie du pays
  const pib = pibKpi(sector, maroc, y);
  const fx = pibFx(getRates());
  const pays = (["tn", "ma", "dz"] as const).map((k, i) => ({ k, nom: [t.tn, t.ma, t.kpiDz][i]!, monnaie: t.kpiMonnaies[i]!, v: pib[k] }));
  const montants = (label: string, id: string, f: (v: PibCell) => number | null, devises = false) => (
    <div className="mt-3 border-t border-line pt-2 lg:mt-0 lg:border-s lg:border-t-0 lg:ps-6 lg:pt-0" data-testid={id}>
      <p className="text-xs text-ink-2 lg:text-sm">{label}</p>
      <ul className="mt-1 grid grid-cols-3 gap-2 lg:mt-3">
        {pays.map(({ k, nom, monnaie, v }) => {
          const n = v ? f(v) : null;
          return (
            <li key={k} className="min-w-0 whitespace-nowrap text-ink" data-value={n ?? "na"}>
              <span className="sr-only lg:not-sr-only lg:block lg:text-xs lg:text-ink-2">{nom}<span className="lg:hidden">{locale === "fr" ? " : " : ": "}</span></span><span className="tabular text-base font-semibold">{pct(n, 1)}</span>{n !== null && <span className="ms-1 text-xs text-ink-2">{monnaie}</span>}
              {devises && fx && n !== null && (["usd", "eur"] as const).map((dv) => {
                const x = fx.vers(k, n, dv);
                return <span key={dv} className="mt-0.5 block text-sm" data-devise={dv} data-value={x}><span className="tabular font-medium">{pct(x, 1)}</span><span className="ms-1 text-xs text-ink-2">{dv === "usd" ? "$" : "€"}</span></span>;
              })}
              {devises && v?.organisme === "FMI" && <span className="mt-0.5 block text-[0.7rem] text-ink-2">({t.fmi})</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
  const conc = c.concentration.at(-1);
  const groupLabel = (g: (typeof GROUPS)[number]) => t.groups[g];
  const sp = getSpacesDict(locale).tabs;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <PageTabs locale={locale} tabs={[{ id: "essentiel", label: sp.essentiel! }, ...(c.primesIndex.base !== null || c.densiteIndex.base !== null ? [{ id: "evol", label: sp.evol! }] : []), { id: "structure", label: sp.structure! }, { id: "finances", label: sp.finances! }, ...(f.operateurs.years.length > 0 || f.distribution.agents ? [{ id: "reseau", label: sp.reseau! }] : []), { id: "maroc", label: sp.maroc! },
        ...(dz ? [{ id: "sinistres", label: sp.sinistres! }, { id: "algerie", label: sp.algerie! }, ...(dz.structure || dz.branches ? [{ id: "algbr", label: sp.algbr! }] : []), { id: "algtab", label: sp.algtab! }] : []), ...(dz && soc ? [{ id: "algsoc", label: sp.algsoc! }] : []), { id: "methode", label: sp.methode! }]}>
      <PageTab id="essentiel">
      <div className="grid gap-2 sm:gap-4 lg:grid-cols-3" data-testid="maroc-kpis">
        {three(fill(t.kpiPen, { y }), c.kpi.penTn, c.kpi.penMa, dk?.pen, "maroc-kpi-pen", 2, "", <>{montants(t.kpiPib, "maroc-kpi-pib", (v) => v.pibMds, true)}{montants(t.kpiPrimes, "maroc-kpi-primes", (v) => v.primesMds)}</>)}
        {three(fill(t.kpiVie, { y }), c.kpi.vieTn, c.kpi.vieMa, dk?.personnes, "maroc-kpi-vie", 1, "*")}
        {three(fill(t.kpiTak, { y }), c.kpi.takTn, c.kpi.takMa, dk?.takaful, "maroc-kpi-tak", 2)}
        {c.growth && <div title={t.kpiGrowthNote}>{three(fill(t.kpiGrowth, { from: c.growth.from, to: c.growth.to }), c.growth.tn, c.growth.ma,
          dk?.growth == null ? null : { valeur: dk.growth, annee: y }, "maroc-kpi-growth")}</div>}
      </div>
      <p className="mt-2 text-xs text-ink-2" data-testid="maroc-kpi-notes">{c.growth && <>{t.kpiGrowthNote} </>}{dk?.personnes && <>* {t.kpiDzPers}</>}
        {dk && [dk.pen, dk.personnes, dk.takaful].some((x) => x && x.annee !== y) && <> {t.kpiDzOld}</>}</p>
      <p className="mt-1 text-xs text-ink-2" data-testid="maroc-kpi-pib-notes">{t.kpiPibNote}{pib.tn?.provisoire && pib.ma?.provisoire && <> {fill(t.kpiPibProv, { y })}</>} {t.kpiPibSources}{" "}
        {pays.filter((p) => p.v).map(({ k, nom, v }, i) => (
          <span key={k}>{i > 0 && ", "}<a className="underline" href={v!.url} target="_blank" rel="noopener noreferrer">{nom} ({{ tn: "INS", ma: "HCP", dz: v!.organisme === "FMI" ? t.fmi : "ONS" }[k]}, {v!.annee}{v!.page ? `, p. ${v!.page}` : ""})</a></span>
        ))}.{pib.dz?.organisme === "FMI" && <> {fill(t.kpiFmi, { y: pib.dz.annee })}</>}</p>
      {fx && <p className="mt-1 text-xs text-ink-2" data-testid="maroc-kpi-fx">{fill(t.kpiFx, { date: fmtDate(fx.date, locale) ?? fx.date, usd: pct(fx.usd, 4), eur: pct(fx.eur, 4), mad: pct(fx.mad * 10, 4), dzd: pct(fx.dzd * 10, 4) })}{" "}
        <a className="underline" href={fx.url} target="_blank" rel="noopener noreferrer">{t.kpiFxSource}</a>.</p>}

      <div className="mt-5 grid grid-cols-1 gap-6 sm:mt-8 lg:grid-cols-2">
        <PairChart locale={locale} level="same" why={t.cmp.pen} id="penetration" title={t.penTitle} sub={t.penSub} data={c.penetration} unit="%" digits={2} sector={sector} maroc={maroc} code="penetration" />
        <PairChart locale={locale} level="same" why={t.cmp.vie} id="vie" title={t.vieTitle} sub={t.vieSub} data={c.vie} unit="%" digits={1} sector={sector} maroc={maroc} code="primes_vie">
          {c.vieNonControlees.length > 0 && <p className="mt-2 text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{fill(t.vieGap, { years: c.vieNonControlees.join(", ") })}</p>}
        </PairChart>
      </div>
      </PageTab>
      {(c.primesIndex.base !== null || c.densiteIndex.base !== null) && <PageTab id="evol">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {c.primesIndex.base !== null && (
          <PairChart locale={locale} level="close" why={t.cmp.index} id="primes" title={fill(t.primesTitle, { y: c.primesIndex.base })} sub={fill(t.primesSub, { y: c.primesIndex.base })} data={c.primesIndex} unit="" digits={1} sector={sector} maroc={maroc} code="primes_total">
            <p className="mt-2 text-xs text-ink-2">{t.inflation}</p>
          </PairChart>
        )}
        {c.densiteIndex.base !== null && (
          <PairChart locale={locale} level="close" why={t.cmp.index} id="densite" title={fill(t.densTitle, { y: c.densiteIndex.base })} sub={fill(t.densSub, { y: c.densiteIndex.base })} data={c.densiteIndex} unit="" digits={1} sector={sector} maroc={maroc} code="densite">
            <p className="mt-2 text-xs text-ink-2">{t.inflation}</p>
          </PairChart>
        )}
      </div>
      </PageTab>}
      <PageTab id="structure">
      {c.structure && (
        <Card data-testid="maroc-structure">
          <CardHeader><div><CardTitle>{fill(t.structTitle, { y: c.structure.annee })}</CardTitle><CardDescription>{t.structSub}</CardDescription></div></CardHeader>
          <Chart kind="hbar" locale={locale} categories={GROUPS.map((g) => t.groupsShort[g])} unit="%" digits={1} height={320} ariaLabel={fill(t.structTitle, { y: c.structure.annee })}
            series={[{ name: t.tn, data: GROUPS.map((g) => c.structure!.tn[g]), slot: 0 }, { name: t.ma, data: GROUPS.map((g) => c.structure!.ma[g]), slot: 1 }]} />
          <Cmp locale={locale} id="structure" level="close" why={t.cmp.struct} />
          <p className="mt-2 max-w-[90ch] text-xs leading-relaxed text-ink-2">{t.structNote}</p>
          <ChartTable summary={d.showTable} caption={fill(t.structTitle, { y: c.structure.annee })} exportLabel={d.exportLabel} filename="tunisie-maroc-branches"
            columns={[{ label: "" }, { label: `${t.tn} (%)`, numeric: true }, { label: `${t.ma} (%)`, numeric: true }]}
            rows={GROUPS.map((g) => [{ raw: groupLabel(g), text: groupLabel(g) }, { raw: c.structure!.tn[g], text: pct(c.structure!.tn[g]) }, { raw: c.structure!.ma[g], text: pct(c.structure!.ma[g]) }])} />
          <Sources locale={locale} sector={sector} maroc={maroc} code="primes_branche" />
        </Card>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <PairChart locale={locale} level="close" why={t.cmp.tak} id="takaful" title={t.takTitle} sub={t.takSub} data={c.takaful} unit="%" digits={2} sector={sector} maroc={maroc} code="takaful">
          <p className="mt-2 text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.takNote}</p>
        </PairChart>
        {conc && (
          <Card data-testid="maroc-concentration">
            <CardHeader><div><CardTitle>{fill(t.concTitle, { y: conc.annee })}</CardTitle><CardDescription>{t.concSub}</CardDescription></div></CardHeader>
            <Cmp locale={locale} id="concentration" level="same" why={t.cmp.conc} />
            <div className="relative overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-line text-start text-ink-2"><th className="py-2 text-start font-normal" /><th className="py-2 text-end font-medium">{t.tn}</th><th className="py-2 text-end font-medium">{t.ma}</th></tr></thead>
                <tbody className="tabular">
                  <tr className="border-b border-line/60"><th className="py-2 text-start font-normal">{t.hhi}</th><td className="whitespace-nowrap ps-3 text-end" data-testid="maroc-hhi-tn">{fmtNumber(conc.tn?.hhi ?? null, locale, 0) ?? t.na}</td><td className="whitespace-nowrap ps-3 text-end" data-testid="maroc-hhi-ma">{fmtNumber(conc.ma.hhi, locale, 0)}</td></tr>
                  <tr className="border-b border-line/60"><th className="py-2 text-start font-normal">{t.cr3}</th><td className="whitespace-nowrap ps-3 text-end">{conc.tn ? `${pct(conc.tn.cr3)}${pctSign(locale)}` : t.na}</td><td className="whitespace-nowrap ps-3 text-end">{pct(conc.ma.cr3)}{pctSign(locale)}</td></tr>
                  <tr><th className="py-2 text-start font-normal">{t.nb}</th><td className="whitespace-nowrap ps-3 text-end">{conc.tn?.nb ?? t.na}</td><td className="whitespace-nowrap ps-3 text-end">{conc.ma.nb_societes}</td></tr>
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-sm font-medium">{t.topMa}</p>
            <ol className="mt-1 list-decimal ps-5 text-sm">
              {conc.ma.societes.slice(0, 3).map((s) => <li key={s.nom}>{s.nom} <span className="tabular text-ink-2">({pct(s.part)}{pctSign(locale)})</span></li>)}
            </ol>
            <p className="mt-3 text-xs leading-relaxed text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.concNote}</p>
            <Sources locale={locale} sector={sector} maroc={maroc} code="primes_societe" />
          </Card>
        )}
      </div>

      </PageTab>
      <PageTab id="finances">
      <section aria-labelledby="maroc-fin" data-testid="maroc-finance">
        <h2 id="maroc-fin" className="font-display text-xl font-medium">{t.finTitle}</h2>
        <p className="mt-1 max-w-[80ch] text-sm text-ink-2">{t.finIntro}</p>
        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {f.roe.years.length > 0 && (
            <PairChart locale={locale} level="close" why={t.cmp.roe} id="roe" title={t.roeTitle} sub={t.roeSub} data={f.roe} unit="%" digits={1} sector={sector} maroc={maroc} code="roe">
              {roeLast !== undefined && <p className="mt-2 text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{fill(t.roeNote, { n: f.roeN.get(roeLast) ?? 0, y: roeLast })}</p>}
            </PairChart>
          )}
          {f.rendement.years.length > 0 && (
            <PairChart locale={locale} level="close" why={t.cmp.rend} id="rendement" title={t.rendTitle} sub={t.rendSub} data={f.rendement} unit="%" digits={1} sector={sector} maroc={maroc} code="placements_produits" />
          )}
        </div>
      </section>
      </PageTab>
      {(f.operateurs.years.length > 0 || f.distribution.agents) && <PageTab id="reseau">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {f.operateurs.years.length > 0 && (
            <PairChart locale={locale} level="close" why={t.cmp.op} id="operateurs" title={t.opTitle} sub={t.opSub} data={f.operateurs} unit="" digits={0} sector={sector} maroc={maroc} code="operateurs" />
          )}
          {f.distribution.agents && (
            <Card data-testid="maroc-distribution">
              <CardHeader><div><CardTitle>{t.distTitle}</CardTitle><CardDescription>{t.distSub}</CardDescription></div></CardHeader>
              <Cmp locale={locale} id="distribution" level="close" why={t.cmp.dist} />
              <div className="relative overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-line text-ink-2"><th className="py-2 text-start font-normal" /><th className="py-2 text-end font-medium">{t.tn}</th><th className="py-2 text-end font-medium">{t.ma}</th></tr></thead>
                <tbody className="tabular">
                  {(["agents", "courtiers", "bgd", "banques"] as const).map((k) => {
                    const ma = f.distribution[k];
                    const tn = k === "agents" ? f.agentsTn : null;
                    return (
                      <tr key={k} className="border-b border-line/60">
                        <th className="py-2 text-start font-normal">{t[k]}</th>
                        <td className="whitespace-nowrap ps-3 text-end" data-testid={`maroc-dist-tn-${k}`}>{tn ? `${fmtNumber(tn.valeur, locale, 0)} (${tn.annee})` : t.na}</td>
                        <td className="whitespace-nowrap ps-3 text-end" data-testid={`maroc-dist-ma-${k}`}>{ma ? `${fmtNumber(ma.valeur, locale, 0)} (${ma.annee})` : t.na}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </div>
              <p className="mt-2 text-xs text-ink-2">{t.distTn}</p>
              {f.agentsTn && <SourceNote locale={locale} sourceId="cga_agents" />}
              {maroc.sources.distribution_agents && <SourceNote locale={locale} sourceId="acaps_maroc" url={pageUrl(maroc.sources.distribution_agents.url, maroc.sources.distribution_agents.page)} page={maroc.sources.distribution_agents.page} />}
            </Card>
          )}
        </div>
      </PageTab>}
      <PageTab id="maroc">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {f.solidite.years.length > 0 && (
            <MaChart locale={locale} id="solidite" title={t.solTitle} sub={t.solSub} years={f.solidite.years} names={t.solNames} series={f.solidite.series} maroc={maroc} code="fonds_propres" />
          )}
          {f.placements.years.length > 0 && (
            <MaChart locale={locale} id="placements" title={t.placTitle} sub={t.placSub} years={f.placements.years} names={t.placNames} series={[...f.placements.series, f.placements.plusValues]} maroc={maroc} code="placements_realisation" />
          )}
          {f.prestations.years.length > 0 && (
            <MaChart locale={locale} id="prestations" title={t.prestTitle} sub={t.prestSub} years={f.prestations.years} names={t.prestNames} series={f.prestations.series} maroc={maroc} code="prestations">
              {prestGap && <p className="mt-2 text-xs text-ink-2">{t.prestGap}</p>}
            </MaChart>
          )}
        </div>
      {c.micro.length > 0 && (
        <Card className="mt-6" data-testid="maroc-micro">
          <CardHeader><div><CardTitle>{t.microTitle}</CardTitle><CardDescription>{t.microSub}</CardDescription></div></CardHeader>
          <div className="grid gap-4 sm:grid-cols-3">
            {c.micro.map(([yr, v]) => (
              <KpiTile key={yr} locale={locale} label={`${t.ma} ${yr}`} value={v} digits={1} unit="M" sourceId="acaps_maroc"
                url={maroc.sources.micro_contrats ? pageUrl(maroc.sources.micro_contrats.url, maroc.sources.micro_contrats.page) : null} />
            ))}
            <div className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-panel" data-testid="maroc-micro-tn">
              <p className="text-sm text-ink-2">{t.tn}</p>
              <p className="mt-2 text-lg font-medium text-ink-2" data-value="na">{t.na}</p>
              <p className="mt-1 text-xs text-ink-2">{t.microTn}</p>
            </div>
          </div>
        </Card>
      )}
      </PageTab>
      {dz && (
        <PageTab id="sinistres" className="space-y-6">
            {dz.sinistres && (() => {
              const sn = dz.sinistres;
              const last = sn.at(-1)!;
              const hasTak = sn.some((r) => r.takafulMds !== null);
              return (
                <Card data-testid="algerie-sinistres">
                  <CardHeader><div><CardTitle>{t.dz.sinTitle}</CardTitle><CardDescription>{t.dz.sinSub}</CardDescription></div></CardHeader>
                  <Chart kind="bar" locale={locale} categories={sn.map((r) => String(r.annee))} unit={t.dz.mds} digits={1} height={300} ariaLabel={t.dz.sinTitle}
                    series={[{ name: t.dz.sinNames.dommages, data: sn.map((r) => r.dommagesMds), slot: 0, stack: "s" }, { name: t.dz.sinNames.personnes, data: sn.map((r) => r.personnesMds), slot: 1, stack: "s" },
                      ...(hasTak ? [{ name: t.dz.sinNames.takaful, data: sn.map((r) => r.takafulMds), slot: 2, stack: "s" }] : [])]} />
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[620px] text-sm">
                      <thead className="text-ink-2">
                        <tr className="border-b border-line">
                          <th className="py-2 text-start font-normal">{t.dz.cols.annee}</th>
                          {(["dommages", "personnes", "total"] as const).map((k) => <th key={k} className="py-2 ps-3 text-end font-normal">{t.dz.sinNames[k]} ({t.dz.mds})</th>)}
                          <th className="py-2 ps-3 text-end font-normal">{t.dz.sinRatio}</th>
                          <th className="py-2 ps-3 text-start font-normal">{t.dz.cols.source}</th>
                        </tr>
                      </thead>
                      <tbody className="tabular">
                        {[...sn].reverse().map((r) => (
                          <tr key={r.annee} className="border-b border-line/60" data-testid={`algerie-sin-${r.annee}`}>
                            <th className="py-2 text-start font-normal">{r.annee}</th>
                            <td className="whitespace-nowrap ps-3 text-end">{pct(r.dommagesMds)}</td>
                            <td className="whitespace-nowrap ps-3 text-end">{pct(r.personnesMds)}</td>
                            <td className="whitespace-nowrap ps-3 text-end" data-value={r.totalMds}>{pct(r.totalMds)}</td>
                            <td className="whitespace-nowrap ps-3 text-end">{pct(r.surPrimes)}</td>
                            <td className="whitespace-nowrap ps-3 text-start text-xs">
                              <a href={pageUrl(r.source.url, r.source.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{fill(t.dz.noteLink, { n: r.source.note, p: r.source.page })}</a>
                              {r.source.estime && <span className="ms-1 text-ink-2">({t.dz.estMark})</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.dz.sinNote}</p>
                  <SourceNote locale={locale} sourceId="cna_algerie" url={pageUrl(last.source.url, last.source.page)} page={last.source.page} />
                </Card>
              );
            })()}

            {cmp && (() => {
              const u = t.dz.cmpUnits;
              const amt = (v: number | undefined, dg = 0) => (v === undefined ? t.na : fmtNumber(v, locale, dg) ?? t.na);
              const tnSrc = cmp.sources.tn;
              const maSrc = cmp.sources.ma;
              const dzLast = [...cmp.rows].reverse().find((r) => r.dz);
              const dzRow = dzLast ? maroc.algerie?.annees.find((a) => a.annee === dzLast.annee) : undefined;
              const dzEst = cmp.rows.filter((r) => r.dz && r.dzEstime).map((r) => r.annee);
              return (
                <Card data-testid="sinistres-3-pays">
                  <CardHeader><div><CardTitle>{t.dz.cmpTitle}</CardTitle><CardDescription>{t.dz.cmpSub}</CardDescription></div></CardHeader>
                  <Chart kind="line" locale={locale} categories={cmp.years.map(String)} unit="%" digits={1} ariaLabel={t.dz.cmpTitle}
                    series={[{ name: t.tn, data: cmp.tn, slot: 0 }, { name: t.ma, data: cmp.ma, slot: 1 }, { name: t.dz.name, data: cmp.dz, slot: 2 }]} />
                  <Cmp locale={locale} id="sinistres" level="order" why={t.cmp.sin} />
                  <p className="mt-2 max-w-[90ch] text-xs leading-relaxed text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.dz.cmpNote}
                    {cmp.maEcartes.length > 0 && <> {fill(t.dz.cmpGap, { years: cmp.maEcartes.join(", ") })}</>}
                    {dzEst.length > 0 && <> {fill(t.dz.cmpEst, { years: dzEst.join(", ") })}</>}</p>
                  <ChartTable summary={d.showTable} caption={t.dz.cmpTitle} exportLabel={d.exportLabel} filename="tunisie-maroc-algerie-sinistres"
                    columns={[{ label: d.year },
                      ...([[t.tn, u.tn], [t.ma, u.ma], [t.dz.name, u.dz]] as const).flatMap(([pays, unite]) => [
                        { label: `${pays}${colon(locale)} ${t.dz.cmpCols.regles} (${unite})`, numeric: true }, { label: `${pays}${colon(locale)} ${t.dz.cmpCols.primes} (${unite})`, numeric: true },
                        { label: `${pays}${colon(locale)} ${t.dz.cmpCols.ratio}`, numeric: true }])]}
                    rows={cmp.rows.map((r) => [{ raw: r.annee, text: String(r.annee) },
                      { raw: r.tn?.regles ?? null, text: amt(r.tn?.regles, 1) }, { raw: r.tn?.primes ?? null, text: amt(r.tn?.primes, 1) }, { raw: r.tn?.ratio ?? null, text: pct(r.tn?.ratio) },
                      { raw: r.ma?.regles ?? null, text: amt(r.ma?.regles) }, { raw: r.ma?.primes ?? null, text: amt(r.ma?.primes) }, { raw: r.ma?.ratio ?? null, text: pct(r.ma?.ratio) },
                      { raw: r.dz ? Math.round(r.dz.regles / 1e8) / 10 : null, text: r.dz ? pct(r.dz.regles / 1e9) : t.na },
                      { raw: r.dz ? Math.round(r.dz.primes / 1e8) / 10 : null, text: r.dz ? pct(r.dz.primes / 1e9) : t.na }, { raw: r.dz?.ratio ?? null, text: pct(r.dz?.ratio) }])} />
                  {tnSrc && <SourceNote locale={locale} sourceId="cga_stats" url={tnSrc} />}
                  {maSrc && <SourceNote locale={locale} sourceId="acaps_maroc" url={pageUrl(maSrc.url, maSrc.page)} page={maSrc.page} />}
                  {dzLast && dzRow?.sinistres_source && <SourceNote locale={locale} sourceId="cna_algerie" url={pageUrl(dzRow.sinistres_source.url, dzRow.sinistres_source.page)} page={dzRow.sinistres_source.page} />}
                </Card>
              );
            })()}
        </PageTab>
      )}
      <PageTab id="algerie">
      {dz && (
        <section aria-labelledby="algerie-titre" data-testid="algerie">
          <h2 id="algerie-titre" className="font-display text-xl font-medium">{t.dz.title}</h2>
          <p className="mt-1 max-w-[80ch] text-sm text-ink-2">{t.dz.intro}</p>
          {(() => {
            const last = dz.rows.at(-1)!;
            const tile = (label: string, value: string, unit: string, testId: string, raw: number | null) => (
              <div className="rounded-2xl border border-line bg-surface p-4 shadow-panel sm:p-5" data-testid={testId}>
                <p className="text-sm text-ink-2">{label}</p>
                <p className="mt-3 tabular font-display text-[1.6rem] leading-none" data-value={raw ?? "na"}>{value}{raw !== null && <span className="ms-1 text-sm text-ink-2">{unit}</span>}</p>
              </div>
            );
            return (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
                {tile(fill(t.dz.kpiTotal, { y: last.annee }), pct(last.totalMds), t.dz.mds, "algerie-kpi-total", last.totalMds)}
                {dz.penetration.last && tile(fill(t.dz.kpiPen, { y: dz.penetration.last.annee }), pct(dz.penetration.last.valeur, 2), "%", "algerie-kpi-pen", dz.penetration.last.valeur)}
                {tile(fill(t.dz.kpiGrowth, { from: dz.growth.from, to: dz.growth.to }), pct(dz.growth.dz), "%", "algerie-kpi-croissance", dz.growth.dz)}
                {tile(fill(t.dz.kpiPers, { y: last.annee }), pct(last.personnes), "%", "algerie-kpi-personnes", last.personnes)}
              </div>
            );
          })()}
          <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            {dz.penetration.last && (
              <Card data-testid="algerie-penetration">
                <CardHeader><div><CardTitle>{t.dz.penTitle}</CardTitle><CardDescription>{t.dz.penSub}</CardDescription></div></CardHeader>
                <Chart kind="line" locale={locale} categories={dz.penetration.years.map(String)} unit="%" digits={2} ariaLabel={t.dz.penTitle}
                  series={[{ name: t.tn, data: dz.penetration.tn, slot: 0 }, { name: t.ma, data: dz.penetration.ma, slot: 1 }, { name: t.dz.name, data: dz.penetration.dz, slot: 2 }]} />
                <Cmp locale={locale} id="dz-penetration" level="close" why={t.cmp.dzPen} />
                <p className="mt-2 text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.dz.penNote}{pib.dz?.organisme === "FMI" && <> {fill(t.kpiFmi, { y: pib.dz.annee })}</>}</p>
                <ChartTable summary={d.showTable} caption={t.dz.penTitle} exportLabel={d.exportLabel} filename="tunisie-maroc-algerie-penetration"
                  columns={[{ label: d.year }, { label: `${t.tn} (%)`, numeric: true }, { label: `${t.ma} (%)`, numeric: true }, { label: `${t.dz.name} (%)`, numeric: true }]}
                  rows={dz.penetration.years.map((yr, i) => [{ raw: yr, text: String(yr) }, ...[dz.penetration.tn, dz.penetration.ma, dz.penetration.dz].map((s) => ({ raw: s[i] ?? null, text: pct(s[i], 2) }))])} />
                <Sources locale={locale} sector={sector} maroc={maroc} code="penetration" />
                <SourceNote locale={locale} sourceId="cna_algerie" url={pageUrl(dz.rows.at(-1)!.url, dz.rows.at(-1)!.page)} page={dz.rows.at(-1)!.page} />
                {[...new Map(dz.rows.filter((r) => r.pibSource).map((r) => [r.pibSource!.url, r.pibSource!])).values()].map((src) => (
                  <SourceNote key={src.url} locale={locale} sourceId={src.organisme === "FMI" ? "fmi_algerie" : "ons_algerie"} url={src.page === null ? src.url : pageUrl(src.url, src.page)} page={src.page ?? undefined} />
                ))}
              </Card>
            )}
            {dz.index.base !== null && (
              <Card data-testid="algerie-indice">
                <CardHeader><div><CardTitle>{fill(t.dz.indexTitle, { y: dz.index.base })}</CardTitle><CardDescription>{fill(t.dz.indexSub, { y: dz.index.base })}</CardDescription></div></CardHeader>
                <Chart kind="line" locale={locale} categories={dz.index.years.map(String)} unit="" digits={1} ariaLabel={fill(t.dz.indexTitle, { y: dz.index.base })}
                  series={[{ name: t.tn, data: dz.index.tn, slot: 0 }, { name: t.ma, data: dz.index.ma, slot: 1 }, { name: t.dz.name, data: dz.index.dz, slot: 2 }]} />
                <Cmp locale={locale} id="dz-indice" level="close" why={t.cmp.index} />
                <ChartTable summary={d.showTable} caption={fill(t.dz.indexTitle, { y: dz.index.base })} exportLabel={d.exportLabel} filename="tunisie-maroc-algerie-primes"
                  columns={[{ label: d.year }, { label: t.tn, numeric: true }, { label: t.ma, numeric: true }, { label: t.dz.name, numeric: true }]}
                  rows={dz.index.years.map((yr, i) => [{ raw: yr, text: String(yr) }, ...[dz.index.tn, dz.index.ma, dz.index.dz].map((s) => ({ raw: s[i] ?? null, text: pct(s[i]) }))])} />
                <Sources locale={locale} sector={sector} maroc={maroc} code="primes_total" />
                <SourceNote locale={locale} sourceId="cna_algerie" url={pageUrl(dz.rows.at(-1)!.url, dz.rows.at(-1)!.page)} page={dz.rows.at(-1)!.page} />
              </Card>
            )}
          </div>
        </section>
      )}
      </PageTab>
      {dz && (dz.structure || dz.branches) && (
        <PageTab id="algbr">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            {dz.structure && (() => {
              const st = dz.structure;
              const title = fill(t.dz.structTitle, { y: st.annee });
              const val = (x: Record<string, number> | null, g: string) => (x ? x[g]! : null);
              return (
                <Card data-testid="algerie-structure">
                  <CardHeader><div><CardTitle>{title}</CardTitle><CardDescription>{t.dz.structSub}</CardDescription></div></CardHeader>
                  <Chart kind="hbar" locale={locale} categories={STRUCT4.map((g) => t.dz.structGroups[g])} unit="%" digits={1} height={300} ariaLabel={title}
                    series={[{ name: t.tn, data: STRUCT4.map((g) => val(st.tn, g)), slot: 0 }, { name: t.ma, data: STRUCT4.map((g) => val(st.ma, g)), slot: 1 }, { name: t.dz.name, data: STRUCT4.map((g) => val(st.dz, g)), slot: 2 }]} />
                  <Cmp locale={locale} id="dz-structure" level="close" why={t.cmp.dzStruct} />
                  <p className="mt-2 max-w-[90ch] text-xs leading-relaxed text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.dz.structNote}{st.estime && <> {t.dz.estime}.</>}</p>
                  <ChartTable summary={d.showTable} caption={title} exportLabel={d.exportLabel} filename="tunisie-maroc-algerie-structure"
                    columns={[{ label: "" }, { label: `${t.tn} (%)`, numeric: true }, { label: `${t.ma} (%)`, numeric: true }, { label: `${t.dz.name} (%)`, numeric: true }]}
                    rows={STRUCT4.map((g) => [{ raw: t.dz.structGroups[g], text: t.dz.structGroups[g] }, ...[st.tn, st.ma, st.dz].map((x) => ({ raw: val(x, g), text: val(x, g) === null ? t.na : pct(val(x, g)) }))])} />
                  <Sources locale={locale} sector={sector} maroc={maroc} code="primes_branche" />
                  <SourceNote locale={locale} sourceId="cna_algerie" url={pageUrl(st.url, st.page)} page={st.page} />
                </Card>
              );
            })()}

            {dz.branches && (() => {
              const br = dz.branches;
              const names = t.dz.brNames;
              return (
                <Card data-testid="algerie-branches">
                  <CardHeader><div><CardTitle>{t.dz.brTitle}</CardTitle><CardDescription>{t.dz.brSub}</CardDescription></div></CardHeader>
                  <Chart kind="bar" locale={locale} categories={br.years.map(String)} unit="%" digits={1} height={340} ariaLabel={t.dz.brTitle} trend={false}
                    series={br.series.map((s, i) => ({ name: names[s.key], data: s.data, slot: i, stack: "dz" }))} />
                  <p className="mt-2 max-w-[90ch] text-xs leading-relaxed text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.dz.brNote}
                    {br.estimes.length > 0 && <> {t.dz.estime}{colon(locale)} {br.estimes.join(", ")}.</>}</p>
                  <ChartTable summary={d.showTable} caption={t.dz.brTitle} exportLabel={d.exportLabel} filename="algerie-branches"
                    columns={[{ label: d.year }, ...br.series.map((s) => ({ label: `${names[s.key]} (%)`, numeric: true }))]}
                    rows={br.years.map((yr, i) => [{ raw: yr, text: String(yr) }, ...br.series.map((s) => ({ raw: s.data[i] ?? null, text: pct(s.data[i]) }))])} />
                  <SourceNote locale={locale} sourceId="cna_algerie" url={pageUrl(br.last.url, br.last.page)} page={br.last.page} />
                </Card>
              );
            })()}

          </div>
        </PageTab>
      )}
      {dz && (
        <PageTab id="algtab">
            <Card data-testid="algerie-tableau">
              <CardHeader><div><CardTitle>{t.dz.tableTitle}</CardTitle><CardDescription>{t.dz.tableSub}</CardDescription></div></CardHeader>
              <div className="relative overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line text-ink-2">
                      <th className="py-2 text-start font-normal">{t.dz.cols.annee}</th>
                      {(["total", "croissance", "pib", "pen", "personnes", "acceptations", "takaful"] as const).map((k) => <th key={k} className="py-2 ps-3 text-end font-normal">{t.dz.cols[k]}</th>)}
                      <th className="py-2 ps-3 text-start font-normal">{t.dz.cols.source}</th>
                    </tr>
                  </thead>
                  <tbody className="tabular">
                    {[...dz.rows].reverse().map((r) => (
                      <tr key={r.annee} className="border-b border-line/60" data-testid={`algerie-${r.annee}`}>
                        <th className="py-2 text-start font-normal">{r.annee}</th>
                        <td className="whitespace-nowrap ps-3 text-end" data-value={r.totalMds}>{pct(r.totalMds)}</td>
                        <td className="whitespace-nowrap ps-3 text-end">{r.croissance === null ? t.na : pct(r.croissance)}</td>
                        <td className="whitespace-nowrap ps-3 text-end">{r.pibMds === null ? t.na : pct(r.pibMds)}</td>
                        <td className="whitespace-nowrap ps-3 text-end" data-testid={`algerie-pen-${r.annee}`}>{r.penetration === null ? t.na : pct(r.penetration, 2)}</td>
                        <td className="whitespace-nowrap ps-3 text-end">{pct(r.personnes)}</td>
                        <td className="whitespace-nowrap ps-3 text-end">{pct(r.acceptations)}</td>
                        <td className="whitespace-nowrap ps-3 text-end">{r.takaful === null ? t.na : pct(r.takaful, 2)}</td>
                        <td className="whitespace-nowrap ps-3 text-start text-xs">
                          <a href={pageUrl(r.url, r.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{fill(t.dz.noteLink, { n: r.note, p: r.page })}</a>
                          <span className="ms-1 text-ink-2">({r.revise ? t.dz.revise : t.dz.provisoire}{r.ocr ? `, ${t.dz.ocr}` : ""})</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.dz.note}</p>
              <p className="mt-2 text-xs leading-relaxed text-ink-2" data-testid="algerie-anciennes">{t.dz.oldNotes}</p>
            </Card>
        </PageTab>
      )}
      {dz && (
        <PageTab id="algsoc">
            {soc && (
              <Card data-testid="algerie-societes">
                <CardHeader><div><CardTitle>{t.dz.socTitle}</CardTitle><CardDescription>{t.dz.socSub}</CardDescription></div></CardHeader>
                {soc.sections.map(({ section, rows }) => {
                  const last = rows.at(-1)!;
                  const nom = t.dz.socSections[section];
                  const chartTitle = fill(t.dz.socChart, { s: nom, y: last.annee });
                  return (
                    <div key={section} className="mt-4 border-t border-line pt-4 first:mt-0 first:border-0 first:pt-0" data-testid={`algerie-societes-${section}`}>
                      <h3 className="text-base font-medium">{nom}</h3>
                      <Chart kind="hbar" locale={locale} categories={last.societes.map((r) => r.nom)} unit="%" digits={1} height={Math.max(240, 26 * last.societes.length + 60)} ariaLabel={chartTitle}
                        series={[{ name: chartTitle, data: last.societes.map((r) => Math.round(r.part * 10) / 10), slot: 2 }]} />
                      <ChartTable summary={d.showTable} caption={chartTitle} exportLabel={d.exportLabel} filename={`algerie-societes-${section}-${last.annee}`}
                        columns={[{ label: nom }, { label: t.dz.socCols.prod, numeric: true }, { label: t.dz.socCols.part, numeric: true }]}
                        rows={last.societes.map((r) => [{ raw: r.nom, text: r.nom }, { raw: r.production_mda, text: fmtNumber(r.production_mda, locale, 0) ?? t.na }, { raw: Math.round(r.part * 100) / 100, text: pct(r.part) }])} />
                      <div className="mt-3 overflow-x-auto">
                        <table className="w-full min-w-[620px] text-sm">
                          <thead className="text-ink-2">
                            <tr className="border-b border-line">
                              <th className="py-2 text-start font-normal">{t.dz.socCols.annee}</th>
                              <th className="py-2 ps-3 text-end font-normal">{t.dz.socCols.nb}</th>
                              <th className="py-2 ps-3 text-end font-normal">{t.dz.socCols.total}</th>
                              <th className="py-2 ps-3 text-end font-normal">{t.dz.socCols.hhi}</th>
                              <th className="py-2 ps-3 text-end font-normal">{t.dz.socCols.cr3}</th>
                              <th className="py-2 ps-3 text-start font-normal">{t.dz.socCols.premier}</th>
                              <th className="py-2 ps-3 text-start font-normal">{t.dz.socCols.source}</th>
                            </tr>
                          </thead>
                          <tbody className="tabular">
                            {[...rows].reverse().map((r) => (
                              <tr key={r.annee} className="border-b border-line/60" data-testid={`algerie-soc-${section}-${r.annee}`}>
                                <th className="py-2 text-start font-normal">{r.annee}</th>
                                <td className="whitespace-nowrap ps-3 text-end">{r.nb}</td>
                                <td className="whitespace-nowrap ps-3 text-end">{pct(r.total_mda / 1000)}</td>
                                <td className="whitespace-nowrap ps-3 text-end" data-value={r.hhi}>{fmtNumber(r.hhi, locale, 0)}</td>
                                <td className="whitespace-nowrap ps-3 text-end">{pct(r.cr3)}</td>
                                <td className="whitespace-nowrap ps-3 text-start">{r.societes[0] ? `${r.societes[0].nom} (${pct(r.societes[0].part)}${pctSign(locale)})` : t.na}</td>
                                <td className="whitespace-nowrap ps-3 text-start text-xs">
                                  <a href={pageUrl(r.url, r.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{fill(t.dz.socPage, { y: r.annee, p: r.page })}</a>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <SourceNote locale={locale} sourceId="cna_chiffres" url={pageUrl(last.url, last.page)} page={last.page} />
                    </div>
                  );
                })}
                <p className="mt-3 max-w-[90ch] text-xs leading-relaxed text-ink-2"><Badge variant="calc">{d.calculated}</Badge>{" "}{t.dz.socNote}</p>
                {soc.ecartes.length > 0 && (
                  <details className="mt-3 text-xs text-ink-2" data-testid="algerie-societes-ecartes">
                    <summary className="cursor-pointer">{fill(t.dz.socEcartes, { n: soc.ecartes.length })}</summary>
                    <ul className="mt-2 space-y-1.5">
                      {soc.ecartes.map((e) => {
                        const m = dzMotif(e.motif);
                        const label = m.kind === "sansPart" ? fill(t.dz.socMotifs.sansPart, { k: m.k }) : m.kind === "autre" ? m.m : t.dz.socMotifs[m.kind];
                        return (
                          <li key={`${e.annee}-${e.section}`} data-testid={`algerie-soc-ecart-${e.annee}-${e.section ?? "edition"}`}>
                            <a href={e.url} target="_blank" rel="noopener" className="text-accent underline">{e.annee}</a>
                            {" — "}{e.section ? t.dz.socSections[e.section] : t.dz.socEdition}{colon(locale)}{" "}<span lang={m.kind === "autre" ? "fr" : undefined}>{label}</span>
                            {m.kind === "incompatible" && m.ecarts.length > 0 && (
                              <ul className="ms-4 mt-1 list-disc ps-3">
                                {m.ecarts.map((x) => <li key={x.k}>{fill(t.dz.socEcart, { k: x.k, v: fmtNumber(x.v, locale, 0) ?? "", c: pct(x.c), p: pct(x.p) })}</li>)}
                              </ul>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                )}
              </Card>
            )}
        </PageTab>
      )}
      <PageTab id="methode">
      <section className="max-w-[90ch]" aria-labelledby="maroc-method">
        <h2 id="maroc-method" className="font-display text-xl font-medium">{t.method}</h2>
        <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink-2">
          {[...t.methodItems, t.cmp.legend].map((m) => <li key={m}>{m}</li>)}
        </ul>
        <h3 className="mt-6 font-medium">{t.docs}</h3>
        <ul className="mt-2 space-y-2 text-sm" data-testid="maroc-docs">
          {maroc.documents.map((doc) => (
            <li key={doc.url}>
              <a href={doc.url} target="_blank" rel="noopener" className="text-accent hover:underline">{t.docType[doc.type]} {doc.annee}</a>
              {doc.sha256 && <span dir="ltr" className="ms-2 inline-block break-all font-mono text-xs text-ink-2" title={t.fingerprint}>{doc.sha256.slice(0, 16)}…</span>}
              {doc.message && <p className="text-xs text-ink-2">{fill(t.unread, { m: "" })}<span lang="fr">{doc.message}</span></p>}
            </li>
          ))}
        </ul>
      </section>
      </PageTab>
      </PageTabs>
    </>
  );
}
