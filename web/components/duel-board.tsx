"use client";

import { IndHint } from "./ind-hint";
import { ArrowLeftRight, Combine, FileDown, Minus, Trophy } from "lucide-react";
import Link from "next/link";
import { useMemo, type CSSProperties } from "react";
import { fmtInd } from "@/lib/benchmark-format";
import { Chart } from "./chart";
import { CompanyLogo } from "./company-logo";
import { ChartTable } from "./data-table";
import { ReadAloud } from "./speech";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { label, top5, unitFormat, valueOf, type Benchmark, type Entite, type Indicateur } from "@/lib/benchmark";
import { buildDuel, duelColors, duelSources, duelYears, overlaps, verdict, wins, type Duel, type DuelRow } from "@/lib/duel";
import { colon, fmtNumber, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getDuelDict, type DuelDict } from "@/lib/i18n-duel";
import { fill } from "@/lib/i18n-plus";
import { PATHS, localeHref } from "@/lib/nav";
import { oneOf, useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";

export const duelStyle = (a: Entite, b: Entite): CSSProperties => {
  const c = duelColors(a, b);
  return { "--duel-a-clair": c.clair[0], "--duel-b-clair": c.clair[1], "--duel-a-sombre": c.sombre[0], "--duel-b-sombre": c.sombre[1] } as CSSProperties;
};

/** Les deux camps et l'exercice, lus dans l'adresse (?a=…&b=…&y=…) : la page, sa feuille PDF et le copilote les partagent. */
export function useDuel(bm: Benchmark, only?: "societe") {
  const pool = useMemo(() => (only ? bm.entites.filter((e) => e.type === only) : bm.entites), [bm, only]);
  const last = Math.max(...bm.annees);
  const lead = top5(bm, last);
  const ids = pool.map((e) => e.id);
  const [ia, setA] = useUrlState<string>("a", lead[0]?.id ?? ids[0]!, oneOf(ids));
  const [ib, setB] = useUrlState<string>("b", lead[1]?.id ?? ids[1]!, oneOf(ids));
  const [y, setY] = useUrlState<string>("y", String(last), oneOf(bm.annees.map(String)));
  const a = pool.find((e) => e.id === ia) ?? pool[0]!;
  let b = pool.find((e) => e.id === ib) ?? pool[1]!;
  // un lien « STAR contre STAR » garde la première et prend la suivante du classement
  if (overlaps(a, b)) b = [...lead, ...pool].find((e) => pool.includes(e) && !overlaps(a, e))!;
  const years = duelYears(bm, a, b);
  const year = years.includes(Number(y)) ? Number(y) : years[0] ?? null;
  return { pool, a, b, year, years, setA, setB, setYear: setY, swap: () => { const x = a.id; setA(b.id); setB(x); } };
}

export function DuelPickers({ s, t, prefix, noGroups }: { s: ReturnType<typeof useDuel>; t: DuelDict; prefix: string; noGroups?: boolean }) {
  const options = (other: Entite) => {
    const opt = (e: Entite) => <option key={e.id} value={e.id} disabled={overlaps(e, other)}>{e.nom}</option>;
    const soc = s.pool.filter((e) => e.type === "societe"), grp = s.pool.filter((e) => e.type === "groupe");
    return noGroups || !grp.length ? soc.map(opt) : (
      <><optgroup label={t.duel.companies}>{soc.map(opt)}</optgroup><optgroup label={t.duel.groups}>{grp.map(opt)}</optgroup></>
    );
  };
  return (
    <div className="grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-panel md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto] md:items-end">
      <Select id={`${prefix}-a`} label={t.duel.a} value={s.a.id} onChange={(e) => s.setA(e.target.value)} data-testid={`${prefix}-a`}>{options(s.b)}</Select>
      <button type="button" onClick={s.swap} aria-label={t.duel.swap} title={t.duel.swap} data-testid={`${prefix}-swap`}
        className="grid size-10 place-items-center justify-self-center rounded-full border border-line bg-surface text-ink-2 hover:border-accent hover:text-ink cursor-pointer">
        <ArrowLeftRight size={16} aria-hidden className="max-md:rotate-90" />
      </button>
      <Select id={`${prefix}-b`} label={t.duel.b} value={s.b.id} onChange={(e) => s.setB(e.target.value)} data-testid={`${prefix}-b`}>{options(s.a)}</Select>
      {s.years.length > 0 && <Segmented label={t.duel.year} value={String(s.year)} onChange={s.setYear} options={s.years.map((y) => ({ value: String(y), label: String(y) }))} />}
    </div>
  );
}

/** Barres en miroir : la première compagnie d'un côté, la seconde de l'autre, à la même échelle. */
export function MirrorBar({ r, compact }: { r: DuelRow; compact?: boolean }) {
  const max = Math.max(Math.abs(r.a ?? 0), Math.abs(r.b ?? 0), 1e-9);
  const bar = (v: number | null, side: "a" | "b") => (
    <span className={cn("flex h-full w-1/2", side === "a" ? "justify-end" : "justify-start")}>
      {v !== null && <span className={cn("h-full", side === "a" ? "rounded-s" : "rounded-e duel-hatch", v < 0 && "opacity-40")}
        style={{ width: `${Math.max(1.5, (Math.abs(v) / max) * 100)}%`, backgroundColor: `var(--duel-${side})` }} />}
    </span>
  );
  return <span aria-hidden className={cn("flex w-full gap-0.5", compact ? "h-2" : "h-3")}>{bar(r.a, "a")}{bar(r.b, "b")}</span>;
}

function Value({ v, ind, win, locale, na, compact }: { compact?: boolean; v: number | null; ind: Indicateur; win: boolean; locale: SiteLocale; na: string }) {
  const s = fmtInd(ind, v, locale);
  return s === null ? <span className={cn("text-ink-2", compact ? "whitespace-nowrap text-[9px]" : "text-xs")}>{na}</span>
    : <span className={cn("tabular whitespace-nowrap", win ? "font-semibold text-ink" : "text-ink-2")} dir="ltr">{s}</span>;
}

export function DuelRows({ rows, a, b, locale, t, compact, strip }: { rows: DuelRow[]; a: Entite; b: Entite; locale: SiteLocale; t: DuelDict; compact?: boolean; strip?: boolean }) {
  const na = getDict(locale).na;
  return (
    <ul className={compact ? "space-y-1" : "divide-y divide-line"}>
      {rows.map((r) => {
        const name = strip ? label(r.ind, locale).replace(/^.*? — /, "") : label(r.ind, locale);
        const lead = r.winner === "a" ? a.nom : r.winner === "b" ? b.nom : null;
        return (
          <li key={r.ind.code} data-testid={`duel-row-${r.ind.code}`} data-winner={r.winner ?? "na"} className={compact ? "" : "py-3"}>
            <p className={cn("text-center text-ink", compact ? "text-[10px] leading-tight" : "mb-1 text-sm")}>
              {name}{r.ind.estimation && !/estim|تقدير/i.test(name) && <span className="text-ink-2"> ({t.duel.estimate})</span>}
              {!compact && !strip && <IndHint code={r.ind.code} name={name} locale={locale} />}
            </p>
            <div className={cn("grid items-center gap-2", compact ? "grid-cols-[4.2rem_minmax(0,1fr)_4.2rem] text-[11px]" : "grid-cols-[4.75rem_minmax(0,1fr)_4.75rem] sm:grid-cols-[7rem_minmax(0,1fr)_7rem]")}>
              <span className="inline-flex items-center justify-end gap-1 text-end">{r.winner === "a" && !compact && <Trophy size={13} aria-hidden className="shrink-0 text-good-ink" />}<Value v={r.a} ind={r.ind} win={r.winner === "a"} locale={locale} na={na} compact={compact} /></span>
              <MirrorBar r={r} compact={compact} />
              <span className="inline-flex items-center gap-1"><Value v={r.b} ind={r.ind} win={r.winner === "b"} locale={locale} na={na} compact={compact} />{r.winner === "b" && !compact && <Trophy size={13} aria-hidden className="shrink-0 text-good-ink" />}</span>
            </div>
            <span className="sr-only">{lead ? `${t.duel.leader}${colon(locale)} ${lead}` : r.winner === "tie" ? t.duel.tie : t.duel.none}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function DuelSources({ items, t, locale }: { items: ReturnType<typeof duelSources>; t: DuelDict; locale: SiteLocale }) {
  return (
    <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-2" data-testid="duel-sources">
      <span>{t.duel.sources}{colon(locale)}</span>
      {items.map((s) => <a key={s.url} href={pageUrl(s.url, s.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{s.nom} ({s.noms.join(", ")})</a>)}
    </p>
  );
}

export function DuelBoard({ locale, data: bm }: { locale: SiteLocale; data: Benchmark }) {
  const t = getDuelDict(locale);
  const d = getDict(locale);
  const s = useDuel(bm);
  const { a, b, year } = s;
  const duel = useMemo(() => (year === null ? null : buildDuel(bm, a, b, year)), [bm, a, b, year]);
  const inds = useMemo(() => duel?.themes.flatMap((x) => x.rows.map((r) => r.ind)) ?? [], [duel]);
  const [code, setCode] = useUrlState<string>("i", "part.total", oneOf(bm.indicateurs.map((i) => i.code)));
  const sel = inds.find((i) => i.code === code) ?? inds[0];
  const query = `?a=${a.id}&b=${b.id}&y=${year}`;
  const card = (e: Entite, side: "a" | "b") => (
    <div className={cn("min-w-0 rounded-2xl border-2 bg-surface p-4 shadow-panel", side === "b" && "text-end")} style={{ borderColor: `var(--duel-${side})` }} data-testid={`duel-card-${side}`}>
      <div className={cn("flex flex-wrap items-center gap-3", side === "b" && "flex-row-reverse")}>
        <CompanyLogo nom={e.nom} cle={e.cle} logo={e.logo} size="md" />
        <p className="min-w-0 flex-1 basis-24 break-words font-display text-sm font-semibold leading-tight sm:text-base">
          {e.type === "societe" ? <Link href={`/${locale}/compagnies/${e.membres[0]}/`} className="hover:underline">{e.nom}</Link> : e.nom}
        </p>
      </div>
      <p className="mt-3 font-display text-4xl font-semibold tabular" data-testid={`duel-score-${side}`}>{duel?.score[side]}</p>
      <p className="text-xs text-ink-2">{t.duel.count}</p>
    </div>
  );

  return (
    <div className="duel-scope space-y-6" style={duelStyle(a, b)} data-testid="duel" data-a={a.id} data-b={b.id}>
      <DuelPickers s={s} t={t} prefix="duel" />
      {!duel || year === null ? <p className="text-sm text-ink-2">{t.duel.noYear}</p> : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-5">{card(a, "a")}{card(b, "b")}</div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-display text-lg font-semibold" data-testid="duel-verdict" aria-live="polite">{verdict(duel, a, b, t)}</p>
            <ReadAloud locale={locale} lang={locale} getParts={() => [
              `${fill(t.duel.sheet, { a: a.nom, b: b.nom, y: year })}. ${verdict(duel, a, b, t)}.`,
              ...([["a", a], ["b", b]] as const).flatMap(([side, e]) => { const w = wins(duel, side, locale); return w.length ? [`${e.nom}${colon(locale)} ${w.join(", ")}.`] : []; }),
            ]} />
            <span className="ms-auto flex flex-wrap gap-2">
              {a.type === "societe" && b.type === "societe" && (
                <Link href={`${localeHref(locale, PATHS.merger)}${query}`} data-testid="duel-fusion" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm hover:border-accent"><Combine size={15} aria-hidden />{t.duel.fusion}</Link>
              )}
              <Link href={`${localeHref(locale, PATHS.duel)}fiche/${query}`} data-testid="duel-pdf" className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-medium text-accent-ink hover:opacity-90"><FileDown size={15} aria-hidden />{t.duel.pdf}</Link>
            </span>
          </div>
          <p className="text-sm text-ink-2">
            {[duel.score.a !== duel.score.b && fill(t.duel.other, duel.score.a > duel.score.b ? { nom: b.nom, n: duel.score.b } : { nom: a.nom, n: duel.score.a }),
              duel.score.tie > 0 && fill(t.duel.tied, { n: duel.score.tie }),
              duel.score.total > duel.score.comparable && fill(t.duel.missing, { n: duel.score.total - duel.score.comparable })].filter(Boolean).join(" ")}
          </p>
          {a.categorie !== b.categorie && a.type === "societe" && b.type === "societe" && (
            <p role="note" className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm" data-testid="duel-categories">
              {fill(t.duel.categories, { a: `${a.nom} : ${t.duel.cat[a.categorie] ?? a.categorie}`, b: `${b.nom} : ${t.duel.cat[b.categorie] ?? b.categorie}` })}
            </p>
          )}
          <div className="grid gap-5 lg:grid-cols-2 [&>*]:min-w-0">
            {duel.themes.map((x) => (
              <Card key={x.id}>
                <CardHeader><CardTitle>{t.duel.themes[x.id]}</CardTitle></CardHeader>
                <DuelRows rows={x.rows} a={a} b={b} locale={locale} t={t} />
              </Card>
            ))}
            <Card>
              <CardHeader><div><CardTitle>{t.duel.branches}</CardTitle><CardDescription>{t.duel.branchesSub}</CardDescription></div></CardHeader>
              <DuelRows rows={duel.branches} a={a} b={b} locale={locale} t={t} strip />
            </Card>
            {sel && (
              <Card>
                <CardHeader><CardTitle>{t.duel.evolution}</CardTitle></CardHeader>
                <div className="mb-3"><Select id="duel-ind" label={t.duel.evolutionPick} value={sel.code} onChange={(e) => setCode(e.target.value)} data-testid="duel-ind">
                  {inds.map((i) => <option key={i.code} value={i.code}>{label(i, locale)}</option>)}
                </Select></div>
                <Evolution bm={bm} a={a} b={b} ind={sel} locale={locale} na={d.na} />
              </Card>
            )}
          </div>
          <p className="max-w-3xl text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge> {t.duel.rule}</p>
          <DuelSources locale={locale} items={duelSources(bm, [a, b], [...inds, ...duel.branches.map((r) => r.ind)], year)} t={t} />
        </>
      )}
    </div>
  );
}

function Evolution({ bm, a, b, ind, locale, na }: { bm: Benchmark; a: Entite; b: Entite; ind: Indicateur; locale: SiteLocale; na: string }) {
  const d = getDict(locale);
  const f = unitFormat(ind.unite, locale);
  const years = [...bm.annees].sort((x, y) => x - y);
  const series = ([[a, "--duel-a"], [b, "--duel-b"]] as const).map(([e, color], i) => ({
    name: e.nom, color, hatched: i === 1,
    data: years.map((y) => { const v = valueOf(e, ind.code, y); return v === null ? null : Math.round(v * f.scale * 100) / 100; }),
  }));
  return (
    <>
      <Chart kind="bar" locale={locale} categories={years.map(String)} series={series} unit={f.suffix} digits={f.digits} height={260} ariaLabel={`${label(ind, locale)} — ${a.nom}, ${b.nom}`} />
      <ChartTable summary={d.showTable} caption={label(ind, locale)} exportLabel={d.exportLabel} filename={`duel-${ind.code}`}
        columns={[{ label: d.year }, ...series.map((x) => ({ label: x.name, numeric: true }))]}
        rows={years.map((y, j) => [{ raw: y, text: String(y) }, ...series.map((x) => ({ raw: x.data[j] ?? null, text: fmtNumber(x.data[j] ?? null, locale, f.digits) ?? na }))])} />
    </>
  );
}
