"use client";

import { useMemo } from "react";
import { Chart } from "./chart";
import { ChartTable, DataTable } from "./data-table";
import { SourceLink } from "./source-link";
import { WhyLink } from "./why-link";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { BRANCHES, CHART_GROUPS, SECTOR, branchCompanies, branchRows, cagrPct, groupValue, sharePct, valuesFor } from "@/lib/branches";
import { fmtNumber, type SiteLocale, pctSign } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import type { SectorBranches } from "@/lib/types";
import { intIn, oneOf, useUrlState } from "@/lib/url-state";
import { branchNote } from "@/lib/data-labels";

/** Chiffre d'affaires par branche, pour le secteur ou une société : évolution, répartition et parts de marché.
 * Avec `fixed`, la vue est limitée à une société (page de la société). */
export function SectorBranchesView({ locale, data, names, fixed }: {
  locale: SiteLocale; data: SectorBranches; names: Record<number, string>; fixed?: string;
}) {
  const d = getDict(locale);
  const p = getPlusDict(locale).branches;
  const dt = locale === "en" ? "TND" : "DT";
  const years = data.annees;
  const companies = useMemo(() => {
    const list = branchCompanies(years).map((c) => ({ ...c, nom: (c.company_id !== null ? names[c.company_id] : null) ?? c.libelle }));
    return list.sort((a, b) => a.nom.localeCompare(b.nom, locale));
  }, [years, names, locale]);
  // filtres gardés dans l'adresse : un lien partagé rouvre la même société, le même exercice et la même vue
  const scopes = useMemo(() => [SECTOR, ...companies.map((c) => c.cle)], [companies]);
  const [scope, setScope] = useUrlState("branches-societe", fixed ?? SECTOR, (r) => (fixed ? undefined : oneOf(scopes)(r)));
  const present = years.filter((y) => valuesFor(y, scope));
  const [annee, setAnnee] = useUrlState("branches-annee", years.at(-1)?.annee ?? 0, intIn(years.map((y) => y.annee)));
  const [view, setView] = useUrlState<"amounts" | "shares">("branches-vue", "amounts", oneOf(["amounts", "shares"] as const));
  if (!years.length) return null;

  const who = scope === SECTOR ? p.sector : companies.find((c) => c.cle === scope)?.nom ?? scope;
  const label = (k: string) => (k === "autres" ? p.others : p.labels[k as keyof typeof p.labels]);
  const n = (v: number | null, dg = 1) => fmtNumber(v, locale, dg) ?? d.na;
  // signe isolé du sens de lecture (sinon « +9,5 » s'affiche « 9,5+ » en arabe)
  const signed = (v: number | null) => (v === null ? "—" : `\u2066${v > 0 ? "+" : v < 0 ? "−" : ""}${n(Math.abs(v), 1)}\u2069`);
  const year = years.find((y) => y.annee === annee) ?? years.at(-1)!;
  const { rows, prevYear, total, totalGrowth } = branchRows(years, scope, year.annee);
  const cur = valuesFor(year, scope);
  const chartYears = present.map((y) => y.annee);
  const series = CHART_GROUPS.map((g) => ({
    name: label(g.key), slot: g.slot, stack: "branches",
    data: present.map((y) => {
      const v = valuesFor(y, scope)!;
      const x = groupValue(v, g.members);
      return view === "amounts" ? (x === null ? null : x / 1e6) : sharePct(x, v.total);
    }),
  })).filter((s) => s.data.some((x) => x !== null && x !== 0));
  const first = present[0] ? valuesFor(present[0], scope) : null;
  const last = present.at(-1) ? valuesFor(present.at(-1)!, scope) : null;
  const cagr = present.length > 1 ? cagrPct(first?.total ?? null, last?.total ?? null, present.at(-1)!.annee - present[0]!.annee) : null;
  const slug = scope === SECTOR ? "secteur" : scope.toLowerCase().replace(/\s+/g, "-");
  const growthLabel = prevYear !== null && prevYear !== year.annee - 1 ? fill(p.growthSince, { y: prevYear }) : p.growth;

  return (
    <section className="space-y-4" aria-labelledby={`branches-${slug}`} data-testid="branches">
      <div>
        <h2 id={`branches-${slug}`} className="text-xl font-semibold tracking-tight">{p.title}</h2>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">{p.intro}</p>
      </div>
      <div className="flex flex-wrap items-end gap-4 no-print">
        {!fixed && (
          <Select id="branches-scope" label={p.scope} value={scope} onChange={(e) => setScope(e.target.value)} data-testid="branches-scope">
            <option value={SECTOR}>{p.sector}</option>
            {companies.map((c) => <option key={c.cle} value={c.cle}>{c.nom}</option>)}
          </Select>
        )}
        <Select id={`branches-year-${slug}`} label={p.year} value={String(year.annee)} onChange={(e) => setAnnee(Number(e.target.value))} data-testid="branches-year">
          {[...years].reverse().map((y) => <option key={y.annee} value={y.annee}>{y.annee}</option>)}
        </Select>
        <Segmented label={p.view} value={view} onChange={setView}
          options={[{ value: "amounts", label: p.amounts }, { value: "shares", label: p.shares }]} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card>
          <CardHeader><div><CardTitle>{fill(p.chartTitle, { who })}</CardTitle><CardDescription>{p.chartSub}</CardDescription></div></CardHeader>
          <Chart kind="bar" locale={locale} categories={chartYears.map(String)} series={series}
            unit={view === "amounts" ? d.unitMDT : "%"} digits={1} ariaLabel={fill(p.chartTitle, { who })} />
          {cagr !== null && <p className="mt-2 text-xs text-ink-2">
            <Badge variant="calc">{n(cagr, 1)}{pctSign(locale)}</Badge>{" "}
            {fill(p.cagr, { a: present[0]!.annee, b: present.at(-1)!.annee, p: n(cagr, 1) })}
          </p>}
          <ChartTable summary={d.showTable} caption={fill(p.chartTitle, { who })} exportLabel={d.exportLabel} filename={`ca-branches-${slug}`}
            columns={[{ label: d.year }, ...BRANCHES.map((b) => ({ label: `${label(b)} (${dt})`, numeric: true })), { label: `${p.total} (${dt})`, numeric: true }]}
            rows={present.map((y) => {
              const v = valuesFor(y, scope)!;
              return [{ raw: y.annee, text: String(y.annee) },
                ...BRANCHES.map((b) => ({ raw: v.values[b], text: v.values[b] === null ? "" : n(v.values[b], 0) })),
                { raw: v.total, text: n(v.total, 0) }];
            })} />
        </Card>

        <Card>
          <CardHeader><div><CardTitle>{fill(p.tableTitle, { who, y: year.annee })}</CardTitle><CardDescription>{p.acceptations}</CardDescription></div></CardHeader>
          {cur ? (
            <>
              <div data-testid="branches-table"><DataTable totalLast caption={fill(p.tableTitle, { who, y: year.annee })} exportLabel={d.exportLabel} filename={`ca-branches-${slug}-${year.annee}`}
                columns={[{ label: p.branch }, { label: p.amount, numeric: true }, { label: p.share, numeric: true },
                  { label: growthLabel, numeric: true }, ...(scope === SECTOR ? [] : [{ label: p.market, numeric: true }])]}
                rows={[
                  ...rows.map((r) => [{ raw: label(r.branch), text: label(r.branch) },
                    { raw: r.value, text: r.value === null ? "—" : n(r.value, 0) },
                    { raw: r.share, text: r.share === null ? "—" : n(r.share, 1) },
                    { raw: r.growth, text: signed(r.growth) },
                    ...(scope === SECTOR ? [] : [{ raw: r.market, text: r.market === null ? "—" : n(r.market, 1) }])]),
                  [{ raw: p.total, text: p.total }, { raw: total, text: n(total, 0) }, { raw: 100, text: n(100, 1) },
                    { raw: totalGrowth, text: signed(totalGrowth) },
                    ...(scope === SECTOR ? [] : [{ raw: sharePct(total, valuesFor(year, SECTOR)?.total ?? null), text: n(sharePct(total, valuesFor(year, SECTOR)?.total ?? null), 1) }])],
                ]} /></div>
              {cur.deduite && <p className="mt-2 text-xs text-ink-2"><Badge variant="outline">!</Badge> {p.deduced}</p>}
            </>
          ) : <p className="text-sm text-ink-2" data-testid="branches-absent">{fill(p.absent, { y: year.annee })}</p>}
          {year.notes.length > 0 && (
            <details className="mt-2 text-xs text-ink-2">
              <summary className="cursor-pointer text-accent">{fill(p.notesTitle, { y: year.annee })}</summary>
              <ul className="mt-1 list-disc ps-5">{year.notes.map((t) => { const x = branchNote(t, locale); return <li key={t} lang={x.lang} dir="ltr" className="text-start">{x.text}</li>; })}</ul>
            </details>
          )}
          {cur && prevYear !== null && (
            <WhyLink locale={locale} label={who} subject={scope === SECTOR ? "s" : (() => { const id = companies.find((c) => c.cle === scope)?.company_id; return id != null ? `c${id}` : `f:${scope}`; })()} from={prevYear} to={year.annee} />
          )}
          <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(year.url, year.page)} page={year.page} calculated />
        </Card>
      </div>
      <p className="max-w-3xl text-xs text-ink-2">
        {p.control}{data.non_lus.length ? ` ${fill(p.gaps, { y: data.non_lus.map((g) => g.annee).join(", ") })}` : ""}
      </p>
    </section>
  );
}
