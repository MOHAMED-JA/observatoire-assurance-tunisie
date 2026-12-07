"use client";

import { CircleCheck, CircleX, ExternalLink } from "lucide-react";
import { useMemo, useState } from "react";
import { CompanyLogo } from "./company-logo";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Select } from "./ui/select";
import { TBody, TD, TH, THead, TR, Table } from "./ui/table";
import { GROUPS, fmtMDT, fmtRatio, meetsTarget, pageUrl } from "@/lib/analysis";
import { fmtDate, toNumber, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import type { Analysis, AnalysisRatio } from "@/lib/types";

export interface AnalysisCompany { id: number; nom: string; cle: string; logo: string | null }

function Status({ ok, locale }: { ok: boolean | null; locale: Locale }) {
  const d = getDict(locale).analysis;
  if (ok === null) return null;
  return ok ? (
    <span className="inline-flex items-center gap-1 text-xs text-good-ink"><CircleCheck size={14} aria-hidden />{d.reached}</span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs text-critical-ink"><CircleX size={14} aria-hidden />{d.missed}</span>
  );
}

const na = (v: string | null, locale: Locale) => v ?? getDict(locale).na;

export function AnalysisExplorer({ locale, data, companies }: {
  locale: Locale; data: Analysis; companies: AnalysisCompany[];
}) {
  const d = getDict(locale);
  const a = d.analysis;
  const byId = useMemo(() => new Map(companies.map((c) => [c.id, c])), [companies]);
  const withData = data.societes.filter((s) => s.exercices.length && byId.has(s.company_id))
    .sort((x, y) => byId.get(x.company_id)!.nom.localeCompare(byId.get(y.company_id)!.nom, "fr"));
  const defaultId = withData.find((s) => byId.get(s.company_id)?.cle === "STAR")?.company_id ?? withData[0]?.company_id;
  const [cid, setCid] = useState<number | undefined>(defaultId);
  const societe = withData.find((s) => s.company_id === cid);
  const years = societe ? societe.exercices.map((e) => e.annee).sort((x, y) => y - x) : [];
  const [year, setYear] = useState<number | undefined>(years[0]);
  const ex = societe?.exercices.find((e) => e.annee === year) ?? societe?.exercices.at(-1);
  const marketYear = data.marche.find((m) => m.annee === ex?.annee);

  const marketYears = data.marche.map((m) => m.annee).sort((x, y) => y - x);
  const [ratioCode, setRatioCode] = useState("roe");
  const [rankYear, setRankYear] = useState<number | undefined>(marketYears[0]);
  const ratio = data.ratios.find((r) => r.code === ratioCode) ?? data.ratios[0]!;
  const ranking = withData
    .map((s) => ({ s, v: toNumber(s.exercices.find((e) => e.annee === rankYear)?.ratios[ratio.code]) }))
    .filter((x): x is { s: typeof x.s; v: number } => x.v !== null)
    .sort((x, y) => y.v - x.v);
  const maxAbs = Math.max(...ranking.map((x) => Math.abs(x.v)), 1e-9);
  const label = (r: AnalysisRatio) => (locale === "ar" ? r.ar : r.fr);

  if (!withData.length) return <Card><p className="text-ink-2">{a.noData}</p></Card>;

  return (
    <div className="space-y-6">
      <Card data-testid="analysis-company">
        <CardHeader>
          <CardTitle>{a.byCompany}</CardTitle>
        </CardHeader>
        <div className="mt-2 flex flex-wrap items-end gap-4">
          <Select id="an-company" label={a.company} value={cid}
            onChange={(e) => {
              const id = Number(e.target.value);
              setCid(id);
              const ys = withData.find((s) => s.company_id === id)?.exercices.map((x) => x.annee) ?? [];
              if (!ys.includes(year ?? -1)) setYear(Math.max(...ys));
            }}>
            {withData.map((s) => <option key={s.company_id} value={s.company_id}>{byId.get(s.company_id)!.nom}</option>)}
          </Select>
          <Select id="an-year" label={a.exercise} value={ex?.annee} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
          {societe && (
            <div className="flex items-center gap-3 pb-1">
              <CompanyLogo nom={byId.get(societe.company_id)!.nom} cle={byId.get(societe.company_id)!.cle}
                logo={byId.get(societe.company_id)!.logo} />
              {ex && (
                <a href={ex.url_document} target="_blank" rel="noopener" data-testid="analysis-pdf"
                  className="inline-flex items-center gap-1 text-sm text-accent hover:underline">
                  {t(a.document, { annee: ex.annee })}<ExternalLink size={13} aria-hidden />
                </a>
              )}
              {ex?.date_publication && <span className="text-xs text-ink-2">{d.published} {fmtDate(ex.date_publication, locale)}</span>}
            </div>
          )}
        </div>

        {ex && (
          <div className="mt-5 grid min-w-0 gap-5 lg:grid-cols-2">
            {GROUPS.map((g) => {
              const rs = data.ratios.filter((r) => r.groupe === g);
              return (
                <section key={g} aria-labelledby={`grp-${g}`} className="min-w-0 rounded-xl border border-line p-3 sm:p-4">
                  <h3 id={`grp-${g}`} className="mb-2 text-sm font-semibold">{a.groups[g]}</h3>
                  <Table>
                    <THead>
                      <TR>
                        <TH scope="col">{a.ratio}</TH>
                        <TH scope="col" className="text-end">{ex.annee}</TH>
                        <TH scope="col" className="text-end">{a.sector}</TH>
                        <TH scope="col">{a.target}</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {rs.map((r) => {
                        const v = ex.ratios[r.code];
                        return (
                          <TR key={r.code} data-testid={`ratio-${r.code}`}>
                            <TD>{label(r)}</TD>
                            <TD className="text-end tabular whitespace-nowrap font-medium">{na(fmtRatio(r.code, v, locale), locale)}</TD>
                            <TD className="text-end tabular whitespace-nowrap text-ink-2">
                              {na(fmtRatio(r.code, marketYear?.secteur[r.code]?.valeur, locale), locale)}
                            </TD>
                            <TD>
                              <div className="flex flex-col gap-0.5">
                                {r.cible && <span className="text-xs text-ink-2 tabular whitespace-nowrap">{r.cible}</span>}
                                <Status ok={meetsTarget(r.cible, v)} locale={locale} />
                              </div>
                            </TD>
                          </TR>
                        );
                      })}
                    </TBody>
                  </Table>
                </section>
              );
            })}
          </div>
        )}
        {ex && Object.values(ex.ratios).some((v) => v === null) && <p className="mt-3 text-xs text-ink-2">{a.missing}</p>}
        <p className="mt-2 text-xs text-ink-2">{a.simplified}</p>

        {ex && (
          <details className="mt-5">
            <summary className="cursor-pointer text-sm font-medium text-accent">{a.postes}</summary>
            <Table className="mt-3">
              <THead>
                <TR>
                  <TH scope="col">{a.poste}</TH>
                  <TH scope="col" className="text-end">{d.unitMDT}</TH>
                  <TH scope="col">{a.definitionCol}</TH>
                  <TH scope="col">{d.source}</TH>
                </TR>
              </THead>
              <TBody>
                {Object.entries(data.postes).map(([k, p]) => {
                  const v = ex.postes[k];
                  return (
                    <TR key={k}>
                      <TD><span className="font-medium">{k}</span> · {locale === "ar" ? p.ar : p.fr}</TD>
                      <TD className="text-end tabular whitespace-nowrap">{na(fmtMDT(v?.valeur, locale), locale)}</TD>
                      <TD className="text-xs text-ink-2">{p.definition}</TD>
                      <TD className="whitespace-nowrap text-xs">
                        {v ? (
                          <a href={pageUrl(ex.url_document, v.page)} target="_blank" rel="noopener" className="text-accent hover:underline">
                            {d.page} {v.page ?? "?"}
                          </a>
                        ) : d.na}
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </details>
        )}
      </Card>

      <Card data-testid="analysis-market">
        <CardHeader>
          <CardTitle>{a.market}</CardTitle>
          <CardDescription>{a.marketNote}</CardDescription>
        </CardHeader>
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <Select id="an-ratio" label={a.ratio} value={ratio.code} onChange={(e) => setRatioCode(e.target.value)}>
            {data.ratios.map((r) => <option key={r.code} value={r.code}>{label(r)}</option>)}
          </Select>
          {ratio.cible && <span className="pb-2 text-sm text-ink-2">{a.target} : <span className="tabular">{ratio.cible}</span></span>}
        </div>
        <Table className="mt-4">
          <THead>
            <TR>
              <TH scope="col">{d.year}</TH>
              <TH scope="col" className="text-end">{a.sector}</TH>
              <TH scope="col" className="text-end">{a.listed}</TH>
            </TR>
          </THead>
          <TBody>
            {[...data.marche].sort((x, y) => y.annee - x.annee).map((m) => {
              const s = m.secteur[ratio.code];
              const c = m.cotees[ratio.code];
              return (
                <TR key={m.annee}>
                  <TD>{m.annee}</TD>
                  <TD className="text-end tabular whitespace-nowrap">
                    {na(fmtRatio(ratio.code, s?.valeur, locale), locale)}
                    <span className="ms-2 text-xs text-ink-2">{t(a.coverage, { n: s?.societes.length ?? 0 })}</span>
                  </TD>
                  <TD className="text-end tabular whitespace-nowrap">
                    {na(fmtRatio(ratio.code, c?.valeur, locale), locale)}
                    <span className="ms-2 text-xs text-ink-2">{t(a.coverage, { n: c?.societes.length ?? 0 })}</span>
                  </TD>
                </TR>
              );
            })}
          </TBody>
        </Table>

        <div className="mt-6 flex flex-wrap items-end gap-4">
          <h3 className="text-sm font-semibold">{t(a.ranking, { annee: rankYear ?? "" })}</h3>
          <Select id="an-rank-year" label={a.exercise} value={rankYear} onChange={(e) => setRankYear(Number(e.target.value))}>
            {marketYears.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select>
        </div>
        <ol className="mt-3 space-y-1.5" data-testid="analysis-ranking">
          {ranking.map(({ s, v }, i) => {
            const c = byId.get(s.company_id)!;
            const ok = meetsTarget(ratio.cible, String(v));
            return (
              <li key={s.company_id} className="grid grid-cols-[1.5rem_minmax(8rem,14rem)_1fr_auto] items-center gap-3 text-sm">
                <span className="tabular text-ink-2">{i + 1}</span>
                <button type="button" className="truncate text-start font-medium hover:text-accent cursor-pointer"
                  onClick={() => { setCid(s.company_id); setYear(rankYear); }}>{c.nom}</button>
                <span className="h-2.5 rounded-full bg-surface-2" aria-hidden>
                  <span className="block h-2.5 rounded-full bg-accent" style={{ width: `${Math.max(2, (Math.abs(v) / maxAbs) * 100)}%`, opacity: v < 0 ? 0.45 : 1 }} />
                </span>
                <span className="flex items-center gap-2 tabular whitespace-nowrap">
                  {fmtRatio(ratio.code, String(v), locale)}
                  {ok !== null && (ok
                    ? <CircleCheck size={14} className="text-good-ink" aria-label={a.reached} />
                    : <CircleX size={14} className="text-critical-ink" aria-label={a.missed} />)}
                </span>
              </li>
            );
          })}
        </ol>
      </Card>
    </div>
  );
}
