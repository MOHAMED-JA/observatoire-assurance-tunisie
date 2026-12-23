"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Activity as ActivityIcon, AlertTriangle, CalendarRange, HeartPulse, RotateCcw, Trophy, Pin } from "lucide-react";
import { Chart } from "./chart";
import { ChartTable, DataTable, type Cell, type Column } from "./data-table";
import { Select } from "./ui/select";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { ViewPanel, ViewTabs } from "./view-tabs";
import { detectSignals, quarterValues, rolling12, scoreCompanies, type Criterion } from "@/lib/dashboards";
import { fmtTarget, colon, pctSign, fmtDate, fmtNumber, fmtPeriod, pctChange, toNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import type { ActivityPoint, EfDocument } from "@/lib/types";
import { intIn, oneOf, useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";
import { MIN_COMPONENTS, type HealthComponent, type HealthYear } from "@/lib/health";
import { ratioLabel, trLabel } from "@/lib/data-labels";

export interface DashCompany { id: number; nom: string }
export interface DashData {
  semestres: Pick<EfDocument, "company_id" | "annee" | "url" | "chiffres" | "date_publication">[];
  /** états au 30/06 publiés mais dont la lecture n'a pas passé les contrôles (aucun chiffre repris) */
  semestresNonLus: Pick<EfDocument, "company_id" | "annee" | "url" | "date_publication">[];
  /** trimestres seuls par société et par indicateur (milliers de dinars) */
  trimestres: Record<string, Record<string, ActivityPoint[]>>;
  documents: string[];
  indicateurs: { code: string; fr: string; ar: string }[];
  /** ratios par exercice et par société */
  ratios: Record<string, Record<string, Record<string, number | null>>>;
  criteres: { code: string; fr: string; ar: string; higherIsBetter: boolean; poids: number }[];
  /** indice de santé du secteur par exercice (calcul de l'observatoire) */
  sante: HealthYear[];
  santeRatios: (HealthComponent & { fr: string; ar: string; cibleTexte: string })[];
}

const TABS = ["semestre", "trimestres", "signaux", "notation", "sante", "epingles"] as const;
type Tab = (typeof TABS)[number];
const ICONS = { semestre: CalendarRange, trimestres: ActivityIcon, signaux: AlertTriangle, notation: Trophy, sante: HeartPulse, epingles: Pin };

export function Dashboards({ locale, data, companies, pins }: { locale: Locale; data: DashData; companies: DashCompany[]; pins: ReactNode }) {
  const d = getDict(locale);
  const t = getPlusDict(locale).dash;
  const names = useMemo(() => new Map(companies.map((c) => [c.id, c.nom])), [companies]);
  const nm = (id: number | null) => (id != null ? names.get(id) ?? String(id) : d.na);
  const [tab, setTab] = useUrlState<Tab>("vue", "semestre", oneOf(TABS));
  const mdt = (v: number | null, digits = 1) => (v === null ? d.na : `${fmtNumber(v, locale, digits)} ${d.unitMDT}`);
  const pct = (v: number | null) => (v === null ? d.na : `${v > 0 ? "+" : ""}${fmtNumber(v, locale, 1)}${pctSign(locale)}`);
  const docCell = (i: number, page: number | null): Cell => {
    const url = data.documents[i];
    return url ? { text: page ? `PDF p. ${page}` : "PDF", href: url, raw: url } : { text: d.na, raw: "" };
  };
  const indLabel = (code: string) => { const i = data.indicateurs.find((x) => x.code === code); return i ? trLabel(i, locale) : code; };

  // --- 1er semestre
  const s1Years = [...new Set([...data.semestres, ...data.semestresNonLus].map((s) => s.annee)
    .filter((a): a is number => a != null))].sort((a, b) => b - a);
  const [s1Year, setS1Year] = useUrlState<number>("s1", s1Years[0] ?? 0, intIn(s1Years));
  const s1 = data.semestres.filter((s) => s.annee === s1Year && s.company_id != null)
    .map((s) => {
      const prev = data.semestres.find((p) => p.company_id === s.company_id && p.annee === s1Year - 1);
      const pe = toNumber(s.chiffres.primes_emises), pp = toNumber(prev?.chiffres.primes_emises);
      return { s, pe: pe === null ? null : pe / 1e6, vs: pctChange(pe, pp), rt: toNumber(s.chiffres.resultat_technique), rn: toNumber(s.chiffres.resultat_net) };
    })
    .sort((a, b) => (b.pe ?? -1) - (a.pe ?? -1));
  // primes non lues (réassureur au format propre, état technique illisible) : hors du graphique, dans le tableau
  const s1Chart = s1.filter((r) => r.pe !== null);
  const s1NoPrimes = s1.filter((r) => r.pe === null).map((r) => nm(r.s.company_id));
  const shownIds = new Set(s1.map((r) => r.s.company_id));
  const s1Unread = data.semestresNonLus.filter((s) => s.annee === s1Year && s.company_id != null && !shownIds.has(s.company_id))
    .sort((a, b) => nm(a.company_id).localeCompare(nm(b.company_id), "fr"));
  const s1Cols: Column[] = [{ label: t.s1Cols.societe }, { label: `${t.s1Cols.primes} (${d.unitMDT})`, numeric: true },
    { label: fill(t.s1Cols.vs, { a: s1Year - 1 }), numeric: true }, { label: `${t.s1Cols.rt} (${d.unitMDT})`, numeric: true },
    { label: `${t.s1Cols.rn} (${d.unitMDT})`, numeric: true }, { label: t.s1Cols.doc }];
  const s1Rows: Cell[][] = s1.map(({ s, pe, vs, rt, rn }) => [
    { text: nm(s.company_id), raw: nm(s.company_id) },
    { text: pe === null ? d.na : fmtNumber(pe, locale, 1)!, raw: pe },
    { text: pct(vs), raw: vs },
    { text: rt === null ? d.na : fmtNumber(rt / 1e6, locale, 1)!, raw: rt === null ? null : rt / 1e6 },
    { text: rn === null ? d.na : fmtNumber(rn / 1e6, locale, 1)!, raw: rn === null ? null : rn / 1e6 },
    { text: fmtDate(s.date_publication, locale) ?? "PDF", href: s.url, raw: s.url },
  ]);

  // --- trimestres seuls et 12 mois glissants
  const qCompanies = Object.keys(data.trimestres).map(Number).sort((a, b) => nm(a).localeCompare(nm(b), "fr"));
  const [qCid, setQCid] = useUrlState<number>("societe", qCompanies[0] ?? 0, intIn(qCompanies));
  const qCodes = data.indicateurs.map((i) => i.code);
  const [qCode, setQCode] = useUrlState<string>("indicateur", qCodes[0] ?? "", oneOf(qCodes));
  const rows = useMemo(() => rolling12(quarterValues(data.trimestres[String(qCid)]?.[qCode])), [data.trimestres, qCid, qCode]);
  const shown = rows.slice(-16);
  const k2m = (v: number | null) => (v === null ? null : v / 1000);
  const rollCols: Column[] = [{ label: t.rollingCols.periode }, { label: `${t.rollingCols.trim} (${d.unitMDT})`, numeric: true },
    { label: `${t.rollingCols.glissant} (${d.unitMDT})`, numeric: true }, { label: t.rollingCols.var, numeric: true }, { label: d.source }];
  const rollRows: Cell[][] = [...rows].reverse().map((r) => [
    { text: fmtPeriod(r.periode, locale), raw: r.periode },
    { text: fmtNumber(k2m(r.valeur), locale, 1) ?? d.na, raw: k2m(r.valeur) },
    { text: r.glissant === null ? d.na : fmtNumber(k2m(r.glissant), locale, 1)!, raw: k2m(r.glissant) },
    { text: pct(r.variation), raw: r.variation },
    docCell(r.doc, null),
  ]);

  // --- signaux
  const signals = useMemo(() => Object.entries(data.trimestres).flatMap(([cid, inds]) =>
    Object.entries(inds).flatMap(([code, pts]) => detectSignals(quarterValues(pts)).map((s) => ({ ...s, cid: Number(cid), code }))))
    .sort((a, b) => b.periode.localeCompare(a.periode) || nm(a.cid).localeCompare(nm(b.cid), "fr")),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [data.trimestres]);
  const sigCols: Column[] = [{ label: t.sigCols.societe }, { label: t.sigCols.indicateur }, { label: t.sigCols.periode },
    { label: `${t.sigCols.valeur} (${d.unitMDT})`, numeric: true }, { label: `${t.sigCols.attendu} (${d.unitMDT})`, numeric: true },
    { label: t.sigCols.motif }, { label: t.sigCols.doc }];
  const sigRows: Cell[][] = signals.map((s) => [
    { text: nm(s.cid), raw: nm(s.cid) },
    { text: indLabel(s.code), raw: s.code },
    { text: fmtPeriod(s.periode, locale), raw: s.periode },
    { text: fmtNumber(s.valeur / 1000, locale, 1)!, raw: s.valeur / 1000 },
    { text: fmtNumber(s.attendu / 1000, locale, 1)!, raw: s.attendu / 1000 },
    { text: s.motif === "z" ? fill(t.sigZ, { z: fmtNumber(s.z, locale, 1) ?? "" }) + (s.pct !== null ? ` · ${fill(t.sigYoy, { p: pct(s.pct) })}` : "")
      : s.motif === "yoy" ? fill(t.sigYoy, { p: pct(s.pct) }) : "< 0", raw: s.motif },
    docCell(s.doc, s.page),
  ]);

  // --- notation pondérée
  const rYears = Object.keys(data.ratios).map(Number).filter((y) => Object.keys(data.ratios[String(y)] ?? {}).length >= 5).sort((a, b) => b - a);
  const [rYear, setRYear] = useUrlState<number>("exercice", rYears[0] ?? 0, intIn(rYears));
  const defaults = Object.fromEntries(data.criteres.map((c) => [c.code, c.poids]));
  const [weights, setWeights] = useState<Record<string, number>>(defaults);
  const criteria: Criterion[] = data.criteres.map((c) => ({ code: c.code, higherIsBetter: c.higherIsBetter }));
  const scores = useMemo(() => {
    const vals = new Map(Object.entries(data.ratios[String(rYear)] ?? {}).map(([id, r]) => [Number(id), r]));
    return scoreCompanies(vals, criteria, weights);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.ratios, rYear, weights]);
  const critLabel = (code: string) => { const c = data.criteres.find((x) => x.code === code)!; return ratioLabel(c, locale); };
  const scoreCols: Column[] = [{ label: t.scoreCols.rang, numeric: true }, { label: t.scoreCols.societe }, { label: t.scoreCols.score, numeric: true },
    ...data.criteres.map((c) => ({ label: critLabel(c.code), numeric: true }))];
  const scoreRows: Cell[][] = scores.map((s, i) => [
    { text: String(i + 1), raw: i + 1 }, { text: nm(s.id), raw: nm(s.id) }, { text: fmtNumber(s.score, locale, 0)!, raw: Math.round(s.score) },
    ...data.criteres.map((c) => { const v = s.parts[c.code]; return { text: v == null ? d.na : fmtNumber(v, locale, 0)!, raw: v == null ? null : Math.round(v) }; }),
  ]);

  // --- indice de santé du secteur
  const hYears = data.sante.filter((h) => h.indice !== null);
  const hLast = hYears.at(-1) ?? null;
  const hLabel = (code: string) => { const c = data.santeRatios.find((x) => x.code === code); return c ? ratioLabel(c, locale) : code; };
  const pctV = (v: number | null) => (v === null ? d.na : `${fmtNumber(v * 100, locale, 1)}${pctSign(locale)}`);
  const hCols: Column[] = [{ label: t.health.year }, { label: t.health.index, numeric: true },
    ...data.santeRatios.map((c) => ({ label: `${hLabel(c.code)} (${fmtTarget(c.cibleTexte, locale)})`, numeric: true }))];
  const hRows: Cell[][] = [...data.sante].reverse().filter((h) => h.disponibles > 0).map((h) => [
    { text: String(h.annee), raw: h.annee },
    { text: h.indice === null ? fill(t.health.notEnough, { n: h.disponibles, m: MIN_COMPONENTS }) : fmtNumber(h.indice, locale, 0)!, raw: h.indice === null ? null : Math.round(h.indice) },
    ...data.santeRatios.map((c) => {
      const p = h.parts.find((x) => x.code === c.code)!;
      return p.note === null ? { text: d.na, raw: null }
        : { text: `${pctV(p.valeur)} → ${fmtNumber(p.note, locale, 0)} (${fill(t.health.n, { n: p.societes })})`, raw: Math.round(p.note) };
    }),
  ]);

  return (
    <div>
      <ViewTabs id="tb" bleed="-mx-4 px-4" label={t.tabsLabel} value={tab} locale={locale} onChange={setTab}
        options={TABS.map((v) => ({ value: v, label: v === "epingles" ? getSpacesDict(locale).tabs.epingles! : t.tabs[v], icon: ICONS[v] }))} />

      {tab === "semestre" && (
        <ViewPanel id="tb" value="semestre" hint={t.hints.semestre}>
          <div className="mb-4"><Select id="tb-s1-year" label={t.year} value={s1Year} onChange={(e) => setS1Year(Number(e.target.value))} className="w-40">
            {s1Years.map((y) => <option key={y} value={y}>{y}</option>)}
          </Select></div>
          <p className="mb-4 max-w-3xl text-sm text-ink-2" data-testid="s1-scope">{t.s1Scope}</p>
          {s1.length === 0 ? <p className="text-sm text-ink-2">{t.s1None}</p> : (
            <>
              <h2 className="mb-3 font-display text-lg font-semibold">{fill(t.s1Rank, { a: s1Year })}</h2>
              {s1Chart.length > 0 && (
                <Chart kind="hbar" locale={locale} unit={d.unitMDT} height={Math.max(160, s1Chart.length * 44)}
                  ariaLabel={`${fill(t.s1Rank, { a: s1Year })} – ${t.s1Cols.primes}`}
                  categories={s1Chart.map((r) => nm(r.s.company_id))} series={[{ name: t.s1Cols.primes, data: s1Chart.map((r) => r.pe) }]} />
              )}
              {s1NoPrimes.length > 0 && (
                <p className="mt-2 text-sm text-ink-2" data-testid="s1-no-primes">{fill(t.s1NoPrimes, { s: s1NoPrimes.join(", ") })}</p>
              )}
              <div className="mt-4"><DataTable columns={s1Cols} rows={s1Rows} filename={`semestre-${s1Year}`} caption={fill(t.s1Rank, { a: s1Year })} exportLabel={d.exportLabel} /></div>
            </>
          )}
          {s1Unread.length > 0 && (
            <section className="mt-6" data-testid="s1-unread">
              <h3 className="mb-2 font-display text-base font-semibold">{fill(t.s1UnreadTitle, { a: s1Year })}</h3>
              <ul className="space-y-1 text-sm">
                {s1Unread.map((u) => (
                  <li key={u.url}>
                    <span className="font-medium">{nm(u.company_id)}</span>
                    {" — "}{t.s1UnreadReason}{" · "}
                    <a href={u.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-accent">
                      {fmtDate(u.date_publication, locale) ? fill(t.s1UnreadPdf, { d: fmtDate(u.date_publication, locale)! }) : "PDF"}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </ViewPanel>
      )}

      {tab === "trimestres" && (
        <ViewPanel id="tb" value="trimestres" hint={t.hints.trimestres}>
          <div className="mb-4 flex flex-wrap gap-3">
            <Select id="tb-q-company" label={t.company} value={qCid} onChange={(e) => setQCid(Number(e.target.value))} className="w-72">
              {qCompanies.map((id) => <option key={id} value={id}>{nm(id)}</option>)}
            </Select>
            <Select id="tb-q-ind" label={t.indicator} value={qCode} onChange={(e) => setQCode(e.target.value)} className="w-64">
              {data.indicateurs.map((i) => <option key={i.code} value={i.code}>{trLabel(i, locale)}</option>)}
            </Select>
          </div>
          {shown.length === 0 ? <p className="text-sm text-ink-2">{t.rollingNone}</p> : (
            <div className="grid gap-6 lg:grid-cols-2">
              <section>
                <h2 className="mb-2 font-display text-base font-semibold">{t.quarterAlone}</h2>
                <Chart kind="bar" locale={locale} unit={d.unitMDT} ariaLabel={`${nm(qCid)} – ${indLabel(qCode)} – ${t.quarterAlone}`}
                  categories={shown.map((r) => fmtPeriod(r.periode, locale))} series={[{ name: t.quarterAlone, data: shown.map((r) => k2m(r.valeur)) }]} />
              </section>
              <section>
                <h2 className="mb-2 font-display text-base font-semibold">{t.rolling}</h2>
                <Chart kind="line" locale={locale} unit={d.unitMDT} ariaLabel={`${nm(qCid)} – ${indLabel(qCode)} – ${t.rolling}`}
                  categories={shown.map((r) => fmtPeriod(r.periode, locale))} series={[{ name: t.rolling, data: shown.map((r) => k2m(r.glissant)), slot: 1 }]} />
              </section>
            </div>
          )}
          {rows.length > 0 && (
            <ChartTable summary={d.showTable} columns={rollCols} rows={rollRows} filename={`trimestres-12-mois-${qCid}-${qCode}`}
              caption={`${nm(qCid)} – ${indLabel(qCode)}`} exportLabel={d.exportLabel} maxHeight={480} />
          )}
        </ViewPanel>
      )}

      {tab === "signaux" && (
        <ViewPanel id="tb" value="signaux" hint={t.hints.signaux}>
          <p className="mb-3 text-sm text-ink-2" data-testid="signals-count">{signals.length ? fill(t.sigCount, { n: signals.length }) : t.sigNone}</p>
          {signals.length > 0 && <DataTable columns={sigCols} rows={sigRows} filename="signaux" caption={t.tabs.signaux} exportLabel={d.exportLabel} maxHeight={640} />}
        </ViewPanel>
      )}

      {tab === "notation" && (
        <ViewPanel id="tb" value="notation" hint={t.hints.notation}>
          <div className="grid gap-6 lg:grid-cols-[19rem_minmax(0,1fr)]">
            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start" aria-label={t.weights}>
              <Select id="tb-r-year" label={t.year} value={rYear} onChange={(e) => setRYear(Number(e.target.value))} className="w-full">
                {rYears.map((y) => <option key={y} value={y}>{y}</option>)}
              </Select>
              <fieldset className="rounded-2xl border border-line bg-surface p-4">
                <legend className="px-1 text-sm font-medium">{t.weights}</legend>
                <div className="space-y-3">
                  {data.criteres.map((c) => (
                    <label key={c.code} className="block text-sm">
                      <span className="flex items-center justify-between gap-2">
                        <span className="min-w-0">{critLabel(c.code)}{c.higherIsBetter ? "" : " ↓"}</span>
                        <span className="tabular text-xs text-ink-2">{weights[c.code] ? `× ${weights[c.code]}` : t.weightOff}</span>
                      </span>
                      <input type="range" min={0} max={5} step={1} value={weights[c.code] ?? 0} data-testid={`weight-${c.code}`}
                        onChange={(e) => setWeights((w) => ({ ...w, [c.code]: Number(e.target.value) }))}
                        className="mt-1 w-full accent-[var(--accent)]" aria-valuetext={weights[c.code] ? `× ${weights[c.code]}` : t.weightOff} />
                    </label>
                  ))}
                </div>
                <button type="button" onClick={() => setWeights(defaults)}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-sm hover:border-accent cursor-pointer">
                  <RotateCcw size={14} aria-hidden />{t.reset}
                </button>
              </fieldset>
            </aside>
            <div className="min-w-0">
              <ol className="mb-4 space-y-2" data-testid="score-list">
                {scores.slice(0, 20).map((s, i) => (
                  <li key={s.id} className="flex items-center gap-3 text-sm">
                    <span className="w-6 text-end tabular text-ink-2">{i + 1}</span>
                    <span className="w-48 min-w-0 truncate font-medium sm:w-64">{nm(s.id)}</span>
                    <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden>
                      <span className="absolute inset-y-0 start-0 rounded-full bg-accent" style={{ width: `${Math.max(2, s.score)}%` }} />
                    </span>
                    <span className={cn("w-10 text-end tabular font-medium")}>{fmtNumber(s.score, locale, 0)}</span>
                  </li>
                ))}
              </ol>
              <p className="mb-4 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2">{t.scoreNote}</p>
              <DataTable columns={scoreCols} rows={scoreRows} filename={`notation-${rYear}`} caption={t.tabs.notation} exportLabel={d.exportLabel} />
            </div>
          </div>
        </ViewPanel>
      )}

      {tab === "sante" && (
        <ViewPanel id="tb" value="sante" hint={t.hints.sante}>
          <p className="mb-4 rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2" data-testid="health-warning">{t.health.warning}</p>
          {hLast === null ? <p className="text-sm text-ink-2">{d.na}</p> : (
            <>
              <div className="mb-6 flex flex-wrap items-end gap-6" data-testid="health-last">
                <div>
                  <p className="text-sm text-ink-2">{fill(t.health.lastTitle, { y: hLast.annee })}</p>
                  <p className="font-display text-5xl font-semibold tabular">{fmtNumber(hLast.indice, locale, 0)}<span className="text-xl text-ink-2"> /100</span></p>
                </div>
                <ul className="flex flex-wrap gap-2 text-xs">
                  {hLast.parts.map((p) => (
                    <li key={p.code} className="rounded-full border border-line px-3 py-1">
                      {hLabel(p.code)}{colon(locale)} <span className="tabular font-medium">{p.note === null ? d.na : fmtNumber(p.note, locale, 0)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <h2 className="mb-2 font-display text-base font-semibold">{t.health.chartTitle}</h2>
              <Chart kind="line" locale={locale} unit="/100" ariaLabel={t.health.chartTitle}
                categories={data.sante.map((h) => String(h.annee))} series={[{ name: t.health.index, data: data.sante.map((h) => h.indice === null ? null : Math.round(h.indice * 10) / 10) }]} />
            </>
          )}
          <section className="mt-6 max-w-3xl text-sm" data-testid="health-formula">
            <h3 className="mb-2 font-display text-base font-semibold">{t.health.formulaTitle}</h3>
            <ul className="list-disc space-y-1 ps-5">
              <li>{t.health.formulaUp}</li>
              <li>{t.health.formulaDown}</li>
              <li>{fill(t.health.formulaMean, { m: MIN_COMPONENTS, k: data.santeRatios.length })}</li>
              <li>{t.health.formulaScope}</li>
            </ul>
            <p className="mt-2 text-ink-2">{data.santeRatios.map((c) => `${hLabel(c.code)}${colon(locale)} ${fmtTarget(c.cibleTexte, locale)}`).join(" · ")}</p>
          </section>
          <div className="mt-6"><DataTable columns={hCols} rows={hRows} filename="indice-sante-secteur" caption={t.health.chartTitle} exportLabel={d.exportLabel} /></div>
        </ViewPanel>
      )}
      {tab === "epingles" && <ViewPanel id="tb" value="epingles">{pins}</ViewPanel>}
    </div>
  );
}
