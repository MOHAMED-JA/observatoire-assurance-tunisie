"use client";

import { useMemo } from "react";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { ReadAloud } from "./speech";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getDuelDict } from "@/lib/i18n-duel";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { whySentences } from "@/lib/why-text";
import { oneOf, useUrlState } from "@/lib/url-state";
import { MEASURES, SECTOR_SUBJECT, bysFor, cascade, decompose, subjectYears, type By, type Measure, type WhyData } from "@/lib/why";
import { cn } from "@/lib/utils";

export function WhyExplorer({ locale, data }: { locale: SiteLocale; data: WhyData }) {
  const t = getDuelDict(locale).why;
  const d = getDict(locale);
  const branchLabels = getPlusDict(locale).branches.labels as Record<string, string>;
  const bl = (k: string) => (k === "acceptations" ? t.acceptations : branchLabels[k] ?? k);
  const [measure, setMeasure] = useUrlState<Measure>("m", "primes", oneOf(MEASURES));
  const pts = data[measure];
  const companies = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of data.primes) for (const [k, c] of Object.entries(p.parSociete)) m.set(k, c.nom);
    return [...m].sort((a, b) => a[1].localeCompare(b[1], "fr"));
  }, [data]);
  const branches = useMemo(() => [...new Set(data.primes.flatMap((p) => Object.keys(p.parBranche)))], [data]);
  const subjects = [SECTOR_SUBJECT, ...branches.map((b) => `b:${b}`), ...companies.map(([k]) => k)];
  const [rawSubject, setSubject] = useUrlState<string>("s", SECTOR_SUBJECT, oneOf(subjects));
  const subject = measure === "primes" ? rawSubject : SECTOR_SUBJECT;
  const bys = bysFor(measure, subject);
  const [rawBy, setBy] = useUrlState<By>("d", "branche", oneOf(["branche", "societe"] as const));
  const by = bys.includes(rawBy) ? rawBy : bys[0]!;
  const years = subjectYears(pts, subject);
  const inYears = (r: string) => (/^\d{4}$/.test(r) ? r : undefined);
  const [ry1, setY1] = useUrlState<string>("a", "", inYears);   // arrivée
  const [ry0, setY0] = useUrlState<string>("de", "", inYears);  // départ
  const y1 = years.includes(Number(ry1)) ? Number(ry1) : years.at(-1)!;
  const y0 = years.includes(Number(ry0)) ? Number(ry0) : years[years.indexOf(y1) - 1] ?? years[0]!;
  const w = useMemo(() => decompose(pts, subject, by, y0, y1), [pts, subject, by, y0, y1]);
  const who = subject === SECTOR_SUBJECT ? t.sector : subject.startsWith("b:") ? bl(subject.slice(2)) : companies.find(([k]) => k === subject)?.[1] ?? "";
  const n = (v: number, dg = 1) => fmtNumber(v, locale, dg) ?? d.na;
  const signed = (v: number, dg = 1) => { const s = n(Math.abs(v), dg); return /^[0.,٠٫]+$/.test(s) ? s : `${v > 0 ? "+" : "−"}${s}`; };
  const name = (key: string, nom?: string) => (by === "branche" ? bl(key) : nom ?? key);
  const steps = w ? cascade(w) : [];
  const lo = Math.min(0, ...steps.flatMap((s) => [s.start, s.end])), hi = Math.max(0, ...steps.flatMap((s) => [s.start, s.end]));
  const span = hi - lo || 1;
  const x = (v: number) => ((v - lo) / span) * 100;
  const p1 = pts.find((p) => p.annee === y1), p0 = pts.find((p) => p.annee === y0);
  const sentences = w ? whySentences({ w, measure, who, y0, y1, locale, name }) : [];
  const missing: number[] = [];
  const all = pts.map((p) => p.annee);
  for (let y = all[0]!; y <= all.at(-1)!; y++) if (!all.includes(y)) missing.push(y);

  return (
    <div className="space-y-6" data-testid="why">
      <div className="grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-panel sm:grid-cols-2 lg:grid-cols-[auto_minmax(0,1fr)_auto_auto] lg:items-end">
        <Segmented label={t.measure} value={measure} onChange={setMeasure} options={MEASURES.filter((m) => data[m].length > 1).map((m) => ({ value: m, label: t.measures[m] }))} />
        <Select id="why-subject" label={t.subject} value={subject} disabled={measure !== "primes"} onChange={(e) => setSubject(e.target.value)} data-testid="why-subject">
          <option value={SECTOR_SUBJECT}>{t.sector}</option>
          <optgroup label={t.branchesGroup}>{branches.map((b) => <option key={b} value={`b:${b}`}>{bl(b)}</option>)}</optgroup>
          <optgroup label={t.companiesGroup}>{companies.map(([k, nom]) => <option key={k} value={k}>{nom}</option>)}</optgroup>
        </Select>
        <Select id="why-from" label={t.from} value={String(y0)} onChange={(e) => setY0(e.target.value)} data-testid="why-from">{[...years].reverse().map((y) => <option key={y} value={y}>{y}</option>)}</Select>
        <Select id="why-to" label={t.to} value={String(y1)} onChange={(e) => { setY0(String(y0)); setY1(e.target.value); }} data-testid="why-to">{[...years].reverse().map((y) => <option key={y} value={y}>{y}</option>)}</Select>
        {bys.length > 1 && <div className="sm:col-span-2 lg:col-span-4"><Segmented label={t.by} value={by} onChange={setBy} options={bys.map((v) => ({ value: v, label: t.bys[v] }))} /></div>}
      </div>
      {!w ? <p className="text-sm text-ink-2" role="status" data-testid="why-invalid">{t.invalid}</p> : (
        <>
          <div aria-live="polite" data-testid="why-text">
            {sentences.map((s, i) => <p key={i} className={i === 0 ? "max-w-3xl font-display text-lg font-semibold leading-snug" : "mt-1 text-[15px]"}>{s}</p>)}
            {locale !== "en" && <ReadAloud key={sentences.join()} locale={locale} lang={locale} className="mt-3" getParts={() => sentences} />}
          </div>
          <Card>
            <CardHeader><div><CardTitle>{t.cascade}</CardTitle><CardDescription>{fill(t.cascadeSub, { u: unitM(locale) })}</CardDescription></div></CardHeader>
            <ol className="space-y-1" data-testid="why-cascade">
              {steps.map((s, i) => {
                const label = s.kind === "total" ? t.total : s.kind === "others" ? fill(t.others, { n: s.n ?? 0 }) : s.kind === "residual" ? t.residual : name(s.key, s.label);
                const l = x(Math.min(s.start, s.end)), wd = Math.abs(x(s.end) - x(s.start));
                const next = steps[i + 1];
                return (
                  <li key={s.key} data-testid={`why-step-${s.key}`} data-delta={s.delta} title={s.item ? `${label} : ${n(s.item.from)} → ${n(s.item.to)} ${unitM(locale)}` : undefined}
                    className={cn("grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)_4.5rem] items-center gap-2 text-xs sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_7rem] sm:text-sm", s.kind === "total" && "border-t border-line pt-2 font-semibold")}>
                    <span className="break-words leading-tight">{label}</span>
                    <span aria-hidden dir="ltr" className="relative block h-6">
                      <span className="absolute inset-y-0 w-px bg-[var(--axis,var(--line))]" style={{ left: `${x(0)}%` }} />
                      <span className="absolute inset-y-1 rounded-[3px]" style={{ left: `${l}%`, width: `max(2px, ${wd}%)`, background: s.kind === "total" ? "var(--ink)" : s.delta >= 0 ? "var(--series-1)" : "var(--series-2)" }} />
                      {next && next.kind !== "total" && <span className="absolute top-5 h-3 w-px bg-ink-2/60" style={{ left: `${x(s.end)}%` }} />}
                    </span>
                    <span className="text-end tabular" dir="ltr">{signed(s.delta)}</span>
                  </li>
                );
              })}
            </ol>
            <ChartTable summary={t.table} caption={fill(t.tableCaption, { a: y0, b: y1 })} exportLabel={d.exportLabel} filename={`variation-${measure}-${y0}-${y1}`}
              columns={[{ label: t.line }, { label: `${y0} (${unitM(locale)})`, numeric: true }, { label: `${y1} (${unitM(locale)})`, numeric: true }, { label: `${t.delta} (${unitM(locale)})`, numeric: true }, { label: t.points, numeric: true }, { label: t.share, numeric: true }]}
              rows={[...w.items.map((i) => { const nm = name(i.key, i.nom) + (i.entree ? ` (${fill(t.entry, { y: y0 })})` : i.sortie ? ` (${fill(t.entry, { y: y1 })})` : "");
                return [{ raw: nm, text: nm }, { raw: i.from, text: n(i.from) }, { raw: i.to, text: n(i.to) }, { raw: i.delta, text: signed(i.delta) },
                  { raw: i.points, text: i.points === null ? d.na : signed(i.points, 2) }, { raw: i.share, text: i.share === null ? d.na : `${n(i.share)}${pctSign(locale)}` }]; }),
              [{ raw: t.total, text: t.total }, { raw: w.from, text: n(w.from) }, { raw: w.to, text: n(w.to) }, { raw: w.delta, text: signed(w.delta) }, { raw: w.growth, text: w.growth === null ? d.na : signed(w.growth, 2) }, { raw: 100, text: `100${pctSign(locale)}` }]]} />
            {[p0, p1].filter((p, i, l) => p && l.findIndex((q) => q?.url === p.url && q.page === p.page) === i).map((p) => p && <SourceLink key={p.annee} locale={locale} sourceId={measure === "primes" ? "ftusa_secteur" : "cga_stats"} url={pageUrl(p.url, p.page)} page={p.page} calculated />)}
          </Card>
          <p className="max-w-3xl text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge> {t.limit}</p>
          <p className="max-w-3xl text-xs text-ink-2">{measure === "primes" ? fill(t.noteFtusa, { y: missing.join(", ") || "—" }) : t.noteCga}</p>
        </>
      )}
    </div>
  );
}
