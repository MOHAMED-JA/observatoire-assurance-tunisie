import type { Metadata } from "next";
import { existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import type { ReactNode } from "react";
import { CompanyLogo } from "@/components/company-logo";
import { PrintButton } from "@/components/print-button";
import { fmtDelta, fmtRatio, meetsTarget } from "@/lib/analysis";
import { sens } from "@/lib/analysis-tools";
import { getAnalysis, getBenchmark, getCompanies, getCompany, getMarket, getMeta } from "@/lib/data";
import { ratioLabel } from "@/lib/data-labels";
import { DOSSIER_RATIOS, peersOf, signalsOf, type Signal } from "@/lib/dossier";
import { colon, fmtDate, fmtNumber, glue, fmtTarget, pctSign, toNumber, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getComprendreDict, sentence, TOPICS } from "@/lib/i18n-comprendre";
import { getDossierDict } from "@/lib/i18n-dossier";
import { getFicheDict } from "@/lib/i18n-fiche";
import { fill } from "@/lib/i18n-plus";
import { SITE_URL, sectionMeta } from "@/lib/seo";
import { understand } from "@/lib/understand";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** PDF produits par scripts/company-sheets.mjs pendant la publication (absents en développement). */
const PDF_DIR = join(process.cwd(), "public", "fiches");
const PAGES = 3;
const CHART_YEARS = 12;

export function generateStaticParams() {
  return getCompanies().map((c) => ({ id: String(c.id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const c = getCompany(Number(id));
  if (!c) return {};
  return { ...sectionMeta(locale, "companies", fill(getDossierDict(locale).title, { nom: c.nom }), undefined, `${c.id}/dossier/`), robots: { index: false, follow: true } };
}

const bold = (s: string) => glue(s).split("**").map((x, i) => (i % 2 ? <strong key={i} className="font-semibold tabular">{x}</strong> : x));

/** Dossier de réunion : trois feuilles A4 (l'essentiel, la comparaison, les points à surveiller et la place pour les notes). */
export default async function DossierPage({ params }: { params: Promise<{ locale: SiteLocale; id: string }> }) {
  const { locale, id } = await params;
  const company = getCompany(Number(id));
  if (!company) notFound();
  const t = getDossierDict(locale), f = getFicheDict(locale), d = getDict(locale), q = getComprendreDict(locale);
  const market = getMarket(), analysis = getAnalysis(), companies = getCompanies(), na = d.na;
  const facts = understand(company, { market, analysis, benchmark: getBenchmark() });
  const peers = peersOf(company.id, market, analysis, companies);
  const signals = signalsOf(company.id, analysis);
  const name = new Map(companies.map((c) => [c.id, c]));
  const generated = fill(f.asOf, { d: fmtDate(getMeta().genere_le, locale) ?? "" });
  const pct = (v: number | null, digits = 1, sign = false) => (v === null ? na : `${sign && v > 0 ? "+" : v < 0 ? "−" : ""}${fmtNumber(Math.abs(v), locale, digits)}${pctSign(locale)}`);

  const chart = (market.secteur?.parts ?? []).flatMap((a) => {
    const v = toNumber(a.societes.find((s) => s.company_id === company.id)?.primes_dt);
    return v === null ? [] : [{ annee: a.annee, v: v / 1e6 }];
  }).slice(-CHART_YEARS);
  const vmax = Math.max(1, ...chart.map((c) => c.v));

  // tableau des ratios : la compagnie, ses voisines, puis le secteur
  const cols = peers?.rows ?? (signals ? [{ id: company.id, annee: signals.annee, ratios: Object.fromEntries(DOSSIER_RATIOS.map((k) => [k, analysis.societes.find((s) => s.company_id === company.id)!.exercices.at(-1)!.ratios[k] ?? null])) }] : []);
  const sectorYear = analysis.marche.at(-1);
  const ratios = DOSSIER_RATIOS.flatMap((k) => analysis.ratios.find((r) => r.code === k) ?? []).map((r) => {
    const vals = cols.map((c) => toNumber(c.ratios[r.code])), known = vals.filter((v) => v !== null), way = sens(r.code, r.cible);
    const best = known.length > 1 && way ? (way === "up" ? Math.max(...known) : Math.min(...known)) : null;
    return { r, cells: cols.map((c, i) => ({ id: c.id, text: fmtRatio(r.code, c.ratios[r.code], locale) ?? "—", best: best !== null && vals[i] === best })), sector: fmtRatio(r.code, sectorYear?.secteur[r.code]?.valeur, locale) ?? "—" };
  });

  const pdf = `dossier-${company.id}-${locale}.pdf`;
  const hasPdf = existsSync(join(PDF_DIR, pdf));
  const h = "mb-2 font-display text-[13px] font-semibold text-accent";
  const th = "border-b border-line py-1 px-1 text-[10px] font-medium text-ink-2";
  const sheet = (n: number, children: ReactNode) => (
    <article className="fiche dossier mx-auto flex flex-col" data-testid="dossier-page">
      <header className="mb-4 flex items-center justify-between gap-4 border-b-2 border-accent pb-2.5">
        <div className="flex items-center gap-3">
          <CompanyLogo nom={company.nom} cle={company.cle} logo={company.logo} size={n === 1 ? "lg" : "sm"} />
          <div>
            <p className="text-[10px] font-semibold text-accent">{t.kicker}</p>
            {n === 1 ? <h1 className="font-display text-[20px] font-semibold leading-tight">{company.nom}</h1> : <p className="font-display text-[13px] font-semibold">{company.nom}</p>}
          </div>
        </div>
        <div className="text-end text-[10px] leading-snug text-ink-2"><p className="font-display text-[11px] font-semibold text-ink">{d.site}</p><p>{generated}</p></div>
      </header>
      <div className="flex-1">{children}</div>
      <footer className="mt-3 flex justify-between gap-4 border-t border-line pt-2 text-[9.5px] text-ink-2">
        <span dir="ltr">{`${SITE_URL}/${locale}/compagnies/${company.id}/`.replace("https://", "")}</span><span>{fill(t.page, { n })}</span>
      </footer>
    </article>
  );
  const signalLine = (s: Signal) => [
    s.target === null ? null : fill(s.target ? t.tOk : t.tKo, { c: `\u2066${fmtTarget(s.ratio.cible, locale)}\u2069` }),
    s.year && fill(t.up, { d: fmtDelta(s.ratio.code, s.year.delta, locale) ?? "" }),
    s.sector && fill(t.sec, { v: fmtRatio(s.ratio.code, String(s.sector.value), locale) ?? "" }),
  ].filter(Boolean).map((x) => glue(x!)).join(locale === "ar" ? "، " : " ; ");
  const signalList = (items: Signal[], none: string, bad: boolean, testId: string) => (items.length === 0 ? <p className="text-[11.5px] text-ink-2">{signals ? none : t.none}</p> : (
    <ul className="space-y-2" data-testid={testId}>
      {items.map((s) => (
        <li key={s.ratio.code} className={`rounded-lg border p-2.5 text-[11.5px] ${bad ? "border-[#c0262d]/40" : "border-[#0b7a3e]/40"}`}>
          <p className="flex justify-between gap-3 font-semibold"><span>{ratioLabel(s.ratio, locale)}</span><span className="tabular">{fmtRatio(s.ratio.code, String(s.value), locale)}</span></p>
          <p className="mt-0.5 text-ink-2">{signalLine(s)}</p>
        </li>
      ))}
    </ul>
  ));

  return (
    <>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
        <Link href={`/${locale}/compagnies/${company.id}/`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline"><ArrowLeft size={14} className="rtl:rotate-180" aria-hidden />{f.back}</Link>
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton label={f.print} />
          {hasPdf && (
            <a href={`${BASE}/fiches/${pdf}`} download={`dossier-${company.cle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${locale}.pdf`} data-testid="dossier-pdf"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-medium text-accent-ink hover:opacity-90"><Download size={14} aria-hidden />{f.download}</a>
          )}
        </div>
        {hasPdf && <p className="w-full text-xs text-ink-2">{t.note}</p>}
      </div>
      <div className="fiche-wrap space-y-6 overflow-x-auto pb-2" tabIndex={0} role="region" aria-label={fill(t.title, { nom: company.nom })} data-testid="dossier">
        {sheet(1, <>
          <h2 className={h}>{t.key}</h2>
          <dl className="space-y-3" data-testid="dossier-facts">
            {TOPICS.map((topic) => {
              const { text, read } = sentence(topic, facts, company.nom, locale, na);
              return (
                <div key={topic}>
                  <dt className="text-[11px] font-semibold text-accent">{q.q[topic]}</dt>
                  <dd className="text-[12.5px] leading-relaxed">{text === null ? q.na : bold(text)}{text !== null && <span className="block text-[10.5px] text-ink-2">{read}</span>}</dd>
                </div>
              );
            })}
          </dl>
          {chart.length > 1 && (
            <figure className="mt-5">
              <figcaption className="mb-1 text-[10.5px] text-ink-2">{f.chart}</figcaption>
              <svg viewBox={`0 0 ${CHART_YEARS * 50} 150`} className="h-auto w-full" style={{ direction: "ltr" }} role="img" aria-label={f.chart}>
                {chart.map((c, i) => {
                  const bh = Math.max(1, (c.v / vmax) * 112);
                  return (
                    <g key={c.annee}>
                      <rect x={i * 50 + 6} y={132 - bh} width={38} height={bh} rx={3} fill={i === chart.length - 1 ? "var(--accent)" : "color-mix(in srgb, var(--accent) 35%, transparent)"} />
                      <text x={i * 50 + 25} y={127 - bh} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ink)">{fmtNumber(c.v, locale, 0)}</text>
                      <text x={i * 50 + 25} y={146} textAnchor="middle" fontSize="10" fill="var(--ink-2)">{c.annee}</text>
                    </g>
                  );
                })}
              </svg>
            </figure>
          )}
        </>)}

        {sheet(2, <>
          <h2 className={h}>{t.peers}</h2>
          {!peers ? <p className="text-[11.5px] text-ink-2">{t.peersNone}</p> : <>
            <p className="mb-2 text-[11.5px] text-ink-2">{fill(t.peersIntro, { y: peers.annee, nom: company.nom })}</p>
            <table className="w-full text-[11.5px]" data-testid="dossier-peers">
              <thead><tr><th scope="col" className={`${th} text-start`}>{t.col.company}</th>{[t.col.rank, t.col.primes, t.col.share, t.col.growth].map((x) => <th key={x} scope="col" className={`${th} text-end`}>{x}</th>)}</tr></thead>
              <tbody>{peers.rows.map((p) => (
                <tr key={p.id} className={p.id === company.id ? "bg-surface-2 font-semibold" : ""}>
                  <th scope="row" className="border-b border-line/60 px-1 py-1.5 text-start font-[inherit]">{name.get(p.id)!.nom}</th>
                  {[p.rang ?? "—", fmtNumber(p.primes, locale, 1) ?? na, pct(p.part, 2), pct(p.growth, 1, true)].map((x, i) => <td key={i} className="border-b border-line/60 px-1 py-1.5 text-end tabular">{x}</td>)}
                </tr>
              ))}</tbody>
            </table>
          </>}
          <h2 className={`${h} mt-6`}>{t.ratios}</h2>
          {cols.length === 0 ? <p className="text-[11.5px] text-ink-2">{t.none}</p> : <>
            <p className="mb-2 text-[11.5px] text-ink-2">{t.ratiosIntro}</p>
            <table className="w-full table-fixed text-[10.5px]" data-testid="dossier-ratios">
              <colgroup><col className="w-[27%]" />{cols.map((c) => <col key={c.id} />)}<col /><col /></colgroup>
              <thead><tr><td className={th} />{cols.map((c) => <th key={c.id} scope="col" className={`${th} break-words text-end align-bottom ${c.id === company.id ? "font-semibold !text-ink" : ""}`}>{name.get(c.id)!.cle}</th>)}
                <th scope="col" className={`${th} text-end align-bottom`}>{t.sector}</th><th scope="col" className={`${th} text-end align-bottom`}>{t.target}</th></tr></thead>
              <tbody>
                <tr className="text-ink-2"><th scope="row" className="border-b border-line/60 px-1 py-1.5 text-start font-normal">{t.year}</th>{cols.map((c) => <td key={c.id} className="border-b border-line/60 px-1 text-end tabular">{c.annee ?? "—"}</td>)}
                  <td className="border-b border-line/60 px-1 text-end tabular">{sectorYear?.annee ?? "—"}</td><td className="border-b border-line/60" /></tr>
                {ratios.map(({ r, cells, sector }) => (
                  <tr key={r.code}>
                    <th scope="row" className="border-b border-line/60 px-1 py-1.5 text-start font-normal leading-tight">{ratioLabel(r, locale)}</th>
                    {cells.map((c) => <td key={c.id} className={`border-b border-line/60 px-1 text-end tabular ${c.id === company.id ? "bg-surface-2" : ""} ${c.best ? "font-bold" : ""}`}>{c.text}</td>)}
                    <td className="border-b border-line/60 px-1 text-end tabular text-ink-2">{sector}</td>
                    <td className="border-b border-line/60 px-1 text-end tabular text-ink-2">{meetsTarget(r.cible, 0) === null ? "—" : <bdi dir="ltr">{fmtTarget(r.cible, locale)}</bdi>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>}
        </>)}

        {sheet(3, <>
          <div className="grid grid-cols-2 gap-5">
            <section><h2 className={h}>{t.watch}{signals ? ` (${signals.annee})` : ""}</h2>{signalList(signals?.watch ?? [], t.watchNone, true, "dossier-watch")}</section>
            <section><h2 className={h}>{t.strong}{signals ? ` (${signals.annee})` : ""}</h2>{signalList(signals?.strong ?? [], t.strongNone, false, "dossier-strong")}</section>
          </div>
          <p className="mt-3 text-[10px] leading-snug text-ink-2">{t.rule}</p>
          <h2 className={`${h} mt-5`}>{t.notes}</h2>
          <div aria-hidden>{Array.from({ length: 11 }, (_, i) => <div key={i} className="h-[8mm] border-b border-line" />)}</div>
          <h2 className={`${h} mt-5`}>{t.sources}</h2>
          <ul className="space-y-0.5 text-[10px] text-ink-2">
            {peers && <li><a href={peers.page ? `${peers.url}#page=${peers.page}` : peers.url} className="underline">{fill(f.src.ftusa, { y: peers.annee, p: peers.page ?? "—" })}</a></li>}
            {signals && <li><a href={signals.url} className="underline">{company.nom}{colon(locale)} {fill(f.src.cmf, { y: signals.annee })}</a></li>}
            {cols.filter((c) => c.id !== company.id).map((c) => { const ex = analysis.societes.find((s) => s.company_id === c.id)?.exercices.at(-1); return ex && <li key={c.id}><a href={ex.url_document} className="underline">{name.get(c.id)!.nom}{colon(locale)} {fill(f.src.cmf, { y: ex.annee })}</a></li>; })}
            <li>{f.calc}</li>
          </ul>
        </>)}
      </div>
    </>
  );
}
