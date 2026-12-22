"use client";

import { Chart } from "./chart";
import { oneOf, useUrlState } from "@/lib/url-state";
import { ChartTable, DataTable, type Cell } from "./data-table";
import { SourceLink } from "./source-link";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Select } from "./ui/select";
import { fmtDate, fmtNumber, fmtPeriod, kToM, parsePeriod, periodKey, toNumber, type SiteLocale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import type { ActivityDocument, ActivityPoint } from "@/lib/types";

export interface CompanyData {
  indicateurs: Record<string, ActivityPoint[]>;
  documents: Record<number, ActivityDocument>;
  bases: string[];
}

export function CompanyExplorer({ locale, data }: { locale: SiteLocale; data: CompanyData }) {
  const d = getDict(locale);
  const [base, setBase] = useUrlState("indicateur", data.bases[0] ?? "primes_emises", oneOf(data.bases));
  const isCount = base === "nb_sinistres_declares";
  const unit = isCount ? d.unitCount : d.unitMDT;
  const unitLong = isCount ? d.unitCount : d.unitMDTLong;
  const digits = isCount ? 0 : 1;
  const conv = (v: string) => (isCount ? toNumber(v) : kToM(v));
  const label = d.bases[base] ?? base;

  const points = (code: string, kind: "trimestre" | "cumul" | "annee") =>
    (data.indicateurs[code] ?? [])
      .filter(([p]) => parsePeriod(p)?.kind === kind)
      .sort((a, b) => periodKey(a[0]) - periodKey(b[0]));

  const quarters = points(`${base}.total`, "trimestre");
  const annual = points(`${base}.total`, "annee");
  const lastCumul = points(`${base}.total`, "cumul").at(-1)?.[0];
  const branchCodes = Object.keys(data.indicateurs).filter((c) => c.startsWith(`${base}.`) && c !== `${base}.total`);
  const branches = lastCumul
    ? branchCodes
        .map((c) => ({ b: c.split(".")[1]!, p: data.indicateurs[c]!.find(([per]) => per === lastCumul) }))
        .filter((r): r is { b: string; p: ActivityPoint } => !!r.p)
        // les sous-totaux (non-vie, vie détaillée) ne se mélangent pas aux branches élémentaires
        .filter((r) => r.b !== "non_vie" && !(r.b === "vie" && branchCodes.includes(`${base}.vie_epargne`)))
        .sort((a, b) => (conv(b.p[1]) ?? 0) - (conv(a.p[1]) ?? 0))
    : [];

  const docCell = (p: ActivityPoint): Cell => {
    const doc = data.documents[p[2]];
    return { raw: doc?.url ?? null, text: `CMF${p[3] ? ` · ${d.page} ${p[3]}` : ""}`, href: doc?.url };
  };
  const latest = quarters.at(-1) ?? annual.at(-1);
  const latestDoc = latest ? data.documents[latest[2]] : undefined;

  const allRows: Cell[][] = Object.entries(data.indicateurs)
    .filter(([c]) => c.startsWith(`${base}.`))
    .flatMap(([c, pts]) => pts.map((p) => ({ c, p })))
    .sort((a, b) => periodKey(b.p[0]) - periodKey(a.p[0]) || a.p[0].localeCompare(b.p[0]) || a.c.localeCompare(b.c))
    .map(({ c, p }) => {
      const b = c.split(".")[1]!;
      const doc = data.documents[p[2]];
      return [
        { raw: p[0], text: fmtPeriod(p[0], locale) },
        { raw: d.branches[b] ?? b, text: d.branches[b] ?? b },
        { raw: conv(p[1]), text: fmtNumber(conv(p[1]), locale, isCount ? 0 : 3) ?? d.na },
        docCell(p),
        { raw: doc?.date_publication ?? null, text: fmtDate(doc?.date_publication, locale) ?? "" },
      ];
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-line bg-surface p-4 no-print">
        <Select id="indicateur" label={d.indicator} value={base} onChange={(e) => setBase(e.target.value)} data-testid="indicator-select">
          {data.bases.map((b) => <option key={b} value={b}>{d.bases[b] ?? b}</option>)}
        </Select>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <CardHeader><div><CardTitle>{t(d.companyPage.quarterTitle, { i: label })}</CardTitle><CardDescription>{t(d.companyPage.quarterSub, { u: unitLong })}</CardDescription></div></CardHeader>
          <Chart kind="bar" locale={locale} categories={quarters.map((p) => fmtPeriod(p[0], locale))} unit={unit} digits={digits}
            ariaLabel={t(d.companyPage.quarterTitle, { i: label })} series={[{ name: label, data: quarters.map((p) => conv(p[1])), slot: 0 }]} />
          <ChartTable summary={d.showTable} caption={t(d.companyPage.quarterTitle, { i: label })} exportLabel={d.exportLabel} filename={`${base}-trimestres`}
            columns={[{ label: d.period }, { label: `${label} (${unit})`, numeric: true }, { label: d.source }]}
            rows={quarters.map((p) => [{ raw: p[0], text: fmtPeriod(p[0], locale) }, { raw: conv(p[1]), text: fmtNumber(conv(p[1]), locale, digits) ?? d.na }, docCell(p)])} />
          <SourceLink locale={locale} sourceId="cmf_indic_trim" url={latestDoc?.url} published={latestDoc?.date_publication} collected={latestDoc?.date_collecte} page={latest?.[3]} />
        </Card>

        <Card>
          <CardHeader><div><CardTitle>{t(d.companyPage.annualTitle, { i: label })}</CardTitle><CardDescription>{unitLong}</CardDescription></div></CardHeader>
          <Chart kind="bar" locale={locale} categories={annual.map((p) => p[0])} unit={unit} digits={digits}
            ariaLabel={t(d.companyPage.annualTitle, { i: label })} series={[{ name: label, data: annual.map((p) => conv(p[1])), slot: 0 }]} />
          <ChartTable summary={d.showTable} caption={t(d.companyPage.annualTitle, { i: label })} exportLabel={d.exportLabel} filename={`${base}-exercices`}
            columns={[{ label: d.year }, { label: `${label} (${unit})`, numeric: true }, { label: d.source }]}
            rows={annual.map((p) => [{ raw: p[0], text: p[0] }, { raw: conv(p[1]), text: fmtNumber(conv(p[1]), locale, digits) ?? d.na }, docCell(p)])} />
        </Card>

        <Card>
          <CardHeader><div>
            <CardTitle>{lastCumul ? t(d.companyPage.branchTitle, { i: label, p: fmtPeriod(lastCumul, locale) }) : d.na}</CardTitle>
            <CardDescription>{t(d.companyPage.branchSub, { u: unitLong })}</CardDescription>
          </div></CardHeader>
          {branches.length > 0 ? (
            <>
              <Chart kind="hbar" locale={locale} categories={branches.map((r) => d.branches[r.b] ?? r.b)} unit={unit} digits={digits}
                height={Math.max(220, branches.length * 32)} ariaLabel={label}
                series={[{ name: label, data: branches.map((r) => conv(r.p[1])), slot: 0 }]} />
              <ChartTable summary={d.showTable} caption={label} exportLabel={d.exportLabel} filename={`${base}-branches`}
                columns={[{ label: d.branch }, { label: `${label} (${unit})`, numeric: true }, { label: d.source }]}
                rows={branches.map((r) => [{ raw: d.branches[r.b] ?? r.b, text: d.branches[r.b] ?? r.b }, { raw: conv(r.p[1]), text: fmtNumber(conv(r.p[1]), locale, digits) ?? d.na }, docCell(r.p)])} />
            </>
          ) : <p className="text-sm text-ink-2">{d.na}</p>}
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>{d.companyPage.allPoints} — {label}</CardTitle></CardHeader>
        <DataTable maxHeight={480} caption={label} exportLabel={d.exportLabel} filename={`${base}-toutes-valeurs`}
          columns={[{ label: d.period }, { label: d.branch }, { label: `${d.value} (${unit})`, numeric: true }, { label: d.source }, { label: d.published }]}
          rows={allRows} />
      </Card>
    </div>
  );
}
