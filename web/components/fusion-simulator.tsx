"use client";

import { Info, Swords } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { fmtInd } from "@/lib/benchmark-format";
import { DataTable } from "./data-table";
import { DuelPickers, DuelSources, duelStyle, useDuel } from "./duel-board";
import { SourceLink } from "./source-link";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { pageUrl } from "@/lib/analysis";
import { label, type Benchmark } from "@/lib/benchmark";
import { duelSources } from "@/lib/duel";
import { colon, fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { FUSION_BRANCHES, FUSION_RATIOS, fusionAmounts, fusionMarket, fusionRows, hhiLevel, type FusionRow } from "@/lib/fusion";
import { getDict } from "@/lib/i18n";
import { getDuelDict } from "@/lib/i18n-duel";
import { fill } from "@/lib/i18n-plus";
import { PATHS, localeHref } from "@/lib/nav";
import type { SectorShareYear } from "@/lib/types";
import { cn } from "@/lib/utils";

const POSTS = ["CA", "CS", "RT", "RN", "PLAC", "PT", "CP", "EFF"];

export function FusionSimulator({ locale, data: bm, parts, names }: { locale: SiteLocale; data: Benchmark; parts: SectorShareYear[]; names: Record<number, string> }) {
  const dict = getDuelDict(locale);
  const t = dict.fusion;
  const d = getDict(locale);
  const s = useDuel(bm, "societe");
  const { a, b, year } = s;
  const n = (v: number | null, dg = 1) => fmtNumber(v, locale, dg) ?? d.na;
  const pct = (v: number, dg = 2) => `${n(v, dg)}${pctSign(locale)}`;
  const m = useMemo(() => fusionMarket(parts.find((p) => p.annee === year), a.membres[0]!, b.membres[0]!, names), [parts, year, a, b, names]);
  if (year === null) return <><DuelPickers s={s} t={dict} prefix="fusion" noGroups /><p className="mt-4 text-sm text-ink-2">{dict.duel.noYear}</p></>;
  const ratios = fusionRows(bm, a, b, year, FUSION_RATIOS);
  const branches = fusionRows(bm, a, b, year, FUSION_BRANCHES.map((x) => `part.${x}`));
  const amounts = fusionAmounts(a, b, year, POSTS);
  const cols = (first: string) => [{ label: first }, { label: a.nom, numeric: true }, { label: b.nom, numeric: true }, { label: t.ensemble, numeric: true }];
  const line = (r: FusionRow, strip = false) => {
    const name = strip ? label(r.ind, locale).replace(/^.*? — /, "") : label(r.ind, locale) + (r.ind.estimation && !/estim|تقدير/i.test(label(r.ind, locale)) ? ` (${dict.duel.estimate})` : "");
    const c = (v: number | null) => ({ raw: v, text: fmtInd(r.ind, v, locale) ?? d.na });
    return [{ raw: name, text: name }, c(r.a), c(r.b), c(r.ensemble)];
  };
  const tile = (title: string, value: string, sub: string, id: string) => (
    <Card data-testid={`fusion-${id}`}><p className="text-xs text-ink-2">{title}</p><p className="mt-1 font-display text-2xl font-semibold tabular">{value}</p><p className="mt-1 text-xs text-ink-2">{sub}</p></Card>
  );
  const top = m ? Math.max(...m.classement.map((x) => x.part)) : 1;
  return (
    <div className="duel-scope space-y-6" style={duelStyle(a, b)} data-testid="fusion">
      <p role="note" className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm" data-testid="fusion-warning"><Info size={17} aria-hidden className="mt-0.5 shrink-0" />{t.warning}</p>
      <DuelPickers s={s} t={dict} prefix="fusion" noGroups />
      {m ? (
        <>
          <p className="font-display text-lg font-semibold" aria-live="polite" data-testid="fusion-summary">{fill(t.summary, { a: a.nom, b: b.nom, p: pct(m.ensemble.part), y: year, r: m.ensemble.rang, n: m.n })}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
            {tile(t.share, pct(m.ensemble.part), `${pct(m.a.part)} + ${pct(m.b.part)}`, "share")}
            {tile(t.rank, fill(t.rankOf, { r: m.ensemble.rang, n: m.n }), `${t.before}${colon(locale)} ${m.a.rang} · ${m.b.rang}`, "rank")}
            {tile(t.hhi, n(m.hhi.apres, 0), `${t.before}${colon(locale)} ${n(m.hhi.avant, 0)} (+${n(m.hhi.delta, 0)})`, "hhi")}
            {tile(t.top3, pct(m.top3.apres, 1), `${t.before}${colon(locale)} ${pct(m.top3.avant, 1)}`, "top3")}
          </div>
          <p className="text-sm">{fill(t.hhiText, { x: n(m.hhi.avant, 0), z: n(m.hhi.apres, 0), d: n(m.hhi.delta, 0), l: t.levels[hhiLevel(m.hhi.apres)] })} <span className="text-ink-2">{t.hhiHelp}</span></p>
          <Card>
            <CardHeader><div><CardTitle>{t.ranking}</CardTitle><CardDescription>{fill(t.rankingSub, { y: year })}</CardDescription></div></CardHeader>
            <ol className="space-y-1.5" data-testid="fusion-ranking">
              {m.classement.map((x) => {
                const us = x === m.ensemble;
                return (
                  <li key={x.nom} className={cn("grid grid-cols-[1.25rem_minmax(0,7.5rem)_minmax(0,1fr)_3.75rem] items-center gap-2 text-xs sm:grid-cols-[1.5rem_minmax(0,16rem)_minmax(0,1fr)_9rem]", us && "font-semibold")} data-ensemble={us || undefined}>
                    <span className="text-end tabular text-ink-2">{x.rang}</span><span className={us ? "break-words" : "truncate"} title={x.nom}>{x.nom}</span>
                    <span aria-hidden className="flex h-3">{us ? (
                      <><span className="rounded-s" style={{ width: `${(m.a.part / top) * 100}%`, background: "var(--duel-a)" }} /><span className="duel-hatch rounded-e" style={{ width: `${(m.b.part / top) * 100}%`, backgroundColor: "var(--duel-b)" }} /></>
                    ) : <span className="rounded" style={{ width: `${(x.part / top) * 100}%`, background: "var(--grid)" }} />}</span>
                    <span className="text-end tabular">{pct(x.part)} <span className="font-normal text-ink-2 max-sm:hidden">{n(x.primes, 0)} {unitM(locale)}</span></span>
                  </li>
                );
              })}
            </ol>
            <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(m.url, m.page)} page={m.page} calculated />
          </Card>
        </>
      ) : <p className="rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm" data-testid="fusion-noshare">{t.noShare}</p>}
      <div className="grid items-start gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        <div className="space-y-5">
        <Card data-testid="fusion-amounts">
          <CardHeader><div><CardTitle>{t.amounts}</CardTitle><CardDescription>{fill(t.amountsSub, { y: year })}</CardDescription></div></CardHeader>
          <DataTable caption={t.amounts} exportLabel={d.exportLabel} filename="fusion-comptes" columns={cols(t.item)}
            rows={amounts.map((x) => { const u = x.code === "EFF" ? t.unitEmp : unitM(locale), dg = x.code === "EFF" ? 0 : 1; const nm = `${t.posts[x.code]} (${u})`;
              return [{ raw: nm, text: nm }, ...[x.a, x.b, x.ensemble].map((v) => ({ raw: v, text: n(v, dg) }))]; })} />
        </Card>
        <Card data-testid="fusion-branches">
          <CardHeader><div><CardTitle>{t.branches}</CardTitle><CardDescription>{t.branchesSub}</CardDescription></div></CardHeader>
          <DataTable caption={t.branches} exportLabel={d.exportLabel} filename="fusion-branches" columns={cols(t.branch)} rows={branches.map((r) => line(r, true))} />
        </Card>
        </div>
        <Card data-testid="fusion-ratios">
          <CardHeader><div><CardTitle>{t.ratios}</CardTitle><CardDescription>{t.ratiosSub}</CardDescription></div></CardHeader>
          <DataTable caption={t.ratios} exportLabel={d.exportLabel} filename="fusion-ratios" columns={cols(t.indicator)} rows={ratios.map((r) => line(r))} />
          <p className="mt-2 text-xs text-ink-2">{t.solv}</p>
        </Card>
      </div>
      <p className="flex flex-wrap items-center gap-3 text-sm"><Badge variant="calc">{d.calculated}</Badge>
        <Link href={`${localeHref(locale, PATHS.duel)}?a=${a.id}&b=${b.id}&y=${year}`} className="inline-flex items-center gap-1.5 text-accent hover:underline"><Swords size={15} aria-hidden />{t.duel}</Link></p>
      <DuelSources locale={locale} items={duelSources(bm, [a, b], [...ratios, ...branches].map((r) => r.ind), year)} t={dict} />
    </div>
  );
}
