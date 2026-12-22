import type { Metadata } from "next";
import { existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download } from "lucide-react";
import { CompanyLogo } from "@/components/company-logo";
import { PrintButton } from "@/components/print-button";
import { fmtMDT, fmtRatio, meetsTarget } from "@/lib/analysis";
import { getAnalysis, getCompanies, getCompany, getMarket, getMeta } from "@/lib/data";
import { fmtTarget, pctSign, fmtDate, fmtNumber, toNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getFicheDict } from "@/lib/i18n-fiche";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import {SITE_URL, sectionMeta } from "@/lib/seo";
import { ratioLabel, stockItemLabel } from "@/lib/data-labels";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
/** PDF produits par scripts/company-sheets.mjs pendant la publication (absents en développement). */
const PDF_DIR = join(process.cwd(), "public", "fiches");
/** Ratios de la fiche : rentabilité, technique, placements, prudentiel, liquidité, croissance. */
const KEY_RATIOS = ["roe", "roa", "combine", "sp", "frais", "rendement_plac", "tms", "couverture", "autonomie", "liquidite", "croissance"];
const CHART_YEARS = 12;
const MAX_BRANCHES = 6;

export function generateStaticParams() {
  return getCompanies().map((c) => ({ id: String(c.id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const c = getCompany(Number(id));
  if (!c) return {};
  const title = fill(getFicheDict(locale).title, { nom: c.nom });
  return sectionMeta(locale, "companies", title, fill(getDict(locale).companiesPage.shareDescription, { nom: c.nom }), `${c.id}/fiche/`);
}

const pdfName = (id: number, locale: Locale) => `fiche-${id}-${locale}.pdf`;

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

export default async function CompanySheetPage({ params }: { params: Promise<{ locale: Locale; id: string }> }) {
  const { locale, id } = await params;
  const company = getCompany(Number(id));
  if (!company) notFound();
  const d = getDict(locale);
  const t = getFicheDict(locale);
  const labels = getPlusDict(locale).branches.labels as Record<string, string>;
  const meta = getMeta();
  const market = getMarket();
  const analysis = getAnalysis();
  const na = d.na;

  // marché (FTUSA, primes émises : affaires directes et acceptations) : primes, part, rang, évolution
  const ftusaYears = (market.secteur?.parts ?? [])
    .map((a) => ({ annee: a.annee, n: a.nb_societes, url: a.url, page: a.page, rapport: a.rapport_annee,
      part: a.societes.find((p) => p.company_id === company.id) ?? null }))
    .filter((r) => r.part !== null);
  const last = ftusaYears.at(-1), prev = ftusaYears.find((r) => r.annee === (last?.annee ?? 0) - 1);
  const v = last ? (toNumber(last.part!.primes_dt) ?? 0) / 1e6 : null;
  const vPrev = prev ? (toNumber(prev.part!.primes_dt) ?? 0) / 1e6 : null;
  const growth = v !== null && vPrev ? v / vPrev - 1 : null;
  const chart = ftusaYears.slice(-CHART_YEARS).map((r) => ({ annee: r.annee, v: (toNumber(r.part!.primes_dt) ?? 0) / 1e6 }));
  const vmax = Math.max(1, ...chart.map((c) => c.v));

  // chiffre d'affaires par branche (FTUSA), dernier exercice où la société figure
  const branchYear = [...(market.secteur?.branches?.annees ?? [])].reverse()
    .map((y) => ({ y, s: y.societes.find((s) => s.company_id === company.id) })).find((r) => r.s);
  const totalDir = toNumber(branchYear?.s?.valeurs.total_directes);
  let mix: { label: string; part: number }[] = [];
  if (branchYear?.s && totalDir) {
    const all = Object.entries(branchYear.s.valeurs).filter(([k]) => k !== "total_directes")
      .map(([k, val]) => ({ label: labels[k] ?? k, part: (toNumber(val) ?? 0) / totalDir })).filter((b) => b.part > 0)
      .sort((a, b) => b.part - a.part);
    mix = all.slice(0, MAX_BRANCHES);
    const rest = all.slice(MAX_BRANCHES).reduce((s, b) => s + b.part, 0);
    if (rest > 0.0005) mix.push({ label: t.others, part: rest });
  }

  // ratios (états financiers CMF), dernier exercice lu
  const ex = analysis.societes.find((s) => s.company_id === company.id)?.exercices.at(-1);
  const sector = ex ? analysis.marche.find((m) => m.annee === ex.annee)?.secteur : undefined;
  const ratioDefs = new Map(analysis.ratios.map((r) => [r.code, r]));
  const rows = ex ? KEY_RATIOS.map((code) => ratioDefs.get(code)).filter((r) => r !== undefined).map((r) => ({
    label: ratioLabel(r, locale), cible: fmtTarget(r.cible, locale),
    value: fmtRatio(r.code, ex.ratios[r.code], locale), sector: fmtRatio(r.code, sector?.[r.code]?.valeur, locale),
    ok: meetsTarget(r.cible, ex.ratios[r.code]),
  })) : [];
  const amount = (code: string) => fmtMDT(ex?.postes[code]?.valeur, locale) ?? na;
  const newestEx = Math.max(0, ...analysis.marche.map((m) => m.annee));

  // Bourse (sociétés cotées)
  const stock = analysis.bourse.find((b) => b.company_id === company.id);
  const stockYear = stock ? Math.max(...Object.values(stock.series).flatMap((s) => Object.keys(s).map(Number))) : null;
  const stockItems = stock && stockYear ? ["per", "pbr", "bpa", "dividende_action", "rendement_dividende"].map((k) => {
    const item = analysis.bourse_items[k];
    const raw = stock.series[k]?.[String(stockYear)];
    return item ? { label: stockItemLabel(k, item, locale), unite: item.unite, value: raw === undefined ? null : toNumber(raw) } : null;
  }).filter((x) => x !== null) : [];

  const pdf = pdfName(company.id, locale);
  const hasPdf = existsSync(join(PDF_DIR, pdf));
  const online = `${SITE_URL}/${locale}/compagnies/${company.id}/`;
  const tile = (label: string, value: string, testid?: string) => (
    <div className="rounded-lg border border-line px-2.5 py-1.5" data-testid={testid}>
      <p className="text-[10px] leading-tight text-ink-2">{label}</p>
      <p className="font-display text-[15px] font-semibold tabular">{value}</p>
    </div>
  );
  const h = "mb-1.5 font-display text-[12px] font-semibold uppercase tracking-wide text-accent";

  return (
    <>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-3">
        <Link href={`/${locale}/compagnies/${company.id}/`} className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
          <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden />{t.back}
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton label={t.print} />
          {hasPdf && (
            <a href={`${BASE}/fiches/${pdf}`} download={`fiche-${company.cle.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${locale}.pdf`}
              data-testid="fiche-pdf"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-medium text-accent-ink hover:opacity-90">
              <Download size={14} aria-hidden />{t.download}
            </a>
          )}
        </div>
        {hasPdf && <p className="w-full text-xs text-ink-2">{t.downloadNote}</p>}
      </div>

      <div className="fiche-wrap overflow-x-auto pb-2">
      <article className="fiche mx-auto" data-testid="fiche">
        <header className="flex items-start justify-between gap-4 border-b-2 border-accent pb-2.5">
          <div className="flex items-center gap-3">
            <CompanyLogo nom={company.nom} cle={company.cle} logo={company.logo} size="lg" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-accent">{t.kicker}</p>
              <h1 className="font-display text-[20px] font-semibold leading-tight">{company.nom}</h1>
              <p className="text-[11px] text-ink-2">
                {[company.type ? d.companiesPage.types[company.type] : null, company.cotee === null ? null : company.cotee ? t.listed : t.notListed]
                  .filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
          <div className="text-end text-[10px] leading-snug text-ink-2">
            <p className="font-display text-[11px] font-semibold text-ink">{d.site}</p>
            <p>{fill(t.asOf, { d: fmtDate(meta.genere_le, locale) ?? "" })}</p>
          </div>
        </header>

        <section className="mt-3">
          <h2 className={h}>{t.market}</h2>
          {last ? (
            <div className="grid grid-cols-[1fr_1.15fr] gap-3">
              <div className="grid grid-cols-2 content-start gap-1.5">
                {tile(fill(t.primes, { y: last.annee }), `${fmtNumber(v, locale, 1) ?? na} ${d.unitMDT}`, "fiche-primes")}
                {tile(fill(t.share, { y: last.annee }), `${fmtNumber(last.part!.part_pct, locale, 2) ?? na}${pctSign(locale)}`)}
                {tile(fill(t.rank, { y: last.annee }), fill(t.rankValue, { r: last.part!.rang, n: last.n }))}
                {tile(prev ? fill(t.growth, { a: prev.annee, b: last.annee }) : fill(t.growth, { a: last.annee - 1, b: last.annee }),
                  growth === null ? na : `${growth > 0 ? "+" : growth < 0 ? "−" : ""}${fmtNumber(Math.abs(growth * 100), locale, 1)}${pctSign(locale)}`)}
              </div>
              <figure>
                <figcaption className="mb-0.5 text-[10px] text-ink-2">{t.chart}</figcaption>
                <svg viewBox={`0 0 ${CHART_YEARS * 30} 96`} className="h-auto w-full" style={{ direction: "ltr" }} role="img" aria-label={t.chart}
>
                  {chart.map((c, i) => {
                    const bh = Math.max(1, (c.v / vmax) * 70);
                    const lastBar = i === chart.length - 1;
                    return (
                      <g key={c.annee}>
                        <rect x={i * 30 + 4} y={82 - bh} width={22} height={bh} rx={2.5}
                          fill={lastBar ? "var(--accent)" : "color-mix(in srgb, var(--accent) 35%, transparent)"} />
                        <text x={i * 30 + 15} y={93} textAnchor="middle" fontSize="7.5" fill="var(--ink-2)">{String(c.annee).slice(2)}</text>
                        {(lastBar || i === 0) && (
                          <text x={i * 30 + 15} y={78 - bh} textAnchor="middle" fontSize="7.5" fontWeight="600" fill="var(--ink)">
                            {fmtNumber(c.v, locale, 0)}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </figure>
            </div>
          ) : (
            <p className="text-[11px] text-ink-2">{company.type === "reassurance" ? t.reinsurer : t.noMarket}</p>
          )}
        </section>

        <section className="mt-3">
          <h2 className={h}>{fill(t.branches, { y: branchYear?.y.annee ?? "" })}</h2>
          {mix.length === 0 ? <p className="text-[11px] text-ink-2">{t.branchesNone}</p> : (
            <ul className="grid grid-cols-2 gap-x-5 gap-y-1" data-testid="fiche-branches">
              {mix.map((b) => (
                <li key={b.label} className="text-[11px]">
                  <div className="flex justify-between gap-2"><span className="truncate">{b.label}</span>
                    <span className="tabular font-semibold">{fmtNumber(b.part * 100, locale, 1)}{pctSign(locale)}</span></div>
                  <div className="mt-0.5 h-1.5 rounded-full bg-surface-2">
                    <div className="h-1.5 rounded-full bg-accent" style={{ width: `${Math.max(1, b.part * 100)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-3">
          <h2 className={h}>{fill(t.ratios, { y: ex?.annee ?? "" })}</h2>
          {!ex ? <p className="text-[11px] text-ink-2">{t.ratiosNone}</p> : (
            <>
              {ex.annee < newestEx && <p className="mb-1 text-[10px] text-ink-2">{fill(t.ratiosOld, { y: ex.annee })}</p>}
              <table className="w-full text-[11px]" data-testid="fiche-ratios">
                <thead>
                  <tr className="border-b border-line text-[10px] text-ink-2">
                    <th className="py-0.5 text-start font-medium">{t.col.ratio}</th>
                    <th className="py-0.5 text-end font-medium">{t.col.value}</th>
                    <th className="py-0.5 text-end font-medium">{t.col.sector}</th>
                    <th className="py-0.5 text-end font-medium">{t.col.target}</th>
                    <th className="py-0.5 text-end font-medium">{t.col.ok}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-b border-line/60">
                      <td className="py-[3px] pe-2">{r.label}</td>
                      <td className="py-[3px] ps-4 text-end font-semibold tabular">{r.value ?? na}</td>
                      <td className="py-[3px] ps-4 text-end tabular text-ink-2">{r.sector ?? na}</td>
                      <td className="py-[3px] ps-4 text-end tabular text-ink-2">{r.cible ? <bdi dir="ltr">{r.cible}</bdi> : "—"}</td>
                      <td className={`py-[3px] ps-4 text-end font-medium ${r.ok === true ? "text-[#0b7a3e]" : r.ok === false ? "text-[#c0262d]" : "text-ink-2"}`}>
                        {r.ok === null ? "—" : r.ok ? `✓ ${t.yes}` : `✗ ${t.no}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-1 text-[10px] text-ink-2">{fill(t.amounts, { ta: amount("TA"), cp: amount("CP"), rn: amount("RN") })}</p>
              <p className="text-[10px] text-ink-2">{t.calc}</p>
            </>
          )}
        </section>

        {stockItems.length > 0 && stockYear && (
          <section className="mt-3">
            <h2 className={h}>{fill(t.stock, { y: stockYear })}</h2>
            <div className="grid grid-cols-5 gap-1.5">
              {stockItems.map((s) => tile(s.label,
                s.value === null ? na : `${fmtNumber(s.value, locale, s.unite === "x" ? 1 : 2)}${s.unite === "%" ? pctSign(locale) : s.unite === "x" ? " x" : s.unite ? ` ${s.unite}` : ""}`))}
            </div>
          </section>
        )}

        <footer className="mt-3 border-t border-line pt-2 text-[9.5px] leading-snug text-ink-2">
          <p className="font-semibold text-ink">{t.sources}</p>
          <ul className="mt-0.5 grid grid-cols-2 gap-x-4">
            {last && (
              <li><a href={`${last.url}#page=${last.page}`} className="hover:underline">
                {fill(t.src.ftusa, { y: last.rapport ?? last.annee, p: last.page ?? "" })}</a> ({t.src.ftusaMarket})</li>
            )}
            {branchYear && (
              <li><a href={`${branchYear.y.url}#page=${branchYear.y.page}`} className="hover:underline">
                {fill(t.src.ftusa, { y: branchYear.y.rapport_annee ?? branchYear.y.annee, p: branchYear.y.page ?? "" })}</a> ({t.src.ftusaBranches})</li>
            )}
            {ex && <li><a href={ex.url_document} className="hover:underline">{fill(t.src.cmf, { y: ex.annee })}</a> ({host(ex.url_document)})</li>}
            {stock?.url && <li><a href={stock.url} className="hover:underline">{t.src.bvmt}</a> ({host(stock.url)})</li>}
          </ul>
          <p className="mt-1.5">{fill(t.footer, { u: online })}</p>
        </footer>
      </article>
      </div>
    </>
  );
}
