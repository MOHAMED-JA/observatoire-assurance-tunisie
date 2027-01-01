"use client";

import { Info } from "lucide-react";
import { useMemo } from "react";
import { fmtInd } from "@/lib/benchmark-format";
import { Chart } from "./chart";
import { ChartTable, DataTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { label, sourcesOf, unitFormat, type Benchmark } from "@/lib/benchmark";
import { colon, fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { GOALS, goalYear, levers, pathToRank, pathToShare, runners, type Pace } from "@/lib/goal";
import { getDict } from "@/lib/i18n";
import { getLabDict } from "@/lib/i18n-lab";
import { fill } from "@/lib/i18n-plus";
import type { SectorShareYear } from "@/lib/types";
import { oneOf, useUrlState } from "@/lib/url-state";

const numIn = (a: number, b: number) => (r: string) => { const n = Number(r); return r !== "" && n >= a && n <= b ? n : undefined; };
const round = (v: number, d: number) => Math.round(v * 10 ** d) / 10 ** d;

export function GoalSeeker({ locale, data: bm, parts, names }: { locale: SiteLocale; data: Benchmark; parts: SectorShareYear[]; names: Record<number, string> }) {
  const t = getLabDict(locale).goal, d = getDict(locale);
  const f = useMemo(() => runners(parts, names), [parts, names]);
  const pool = f.list.filter((r) => r.id !== null && bm.entites.some((e) => e.id === `c${r.id}`));
  const [cid, setCid] = useUrlState<string>("c", `c${(pool[1] ?? pool[0]!).id}`, oneOf(pool.map((r) => `c${r.id}`)));
  const [kind, setKind] = useUrlState<"rank" | "share" | "ratio">("but", "rank", oneOf(["rank", "share", "ratio"] as const));
  const [rank, setRank] = useUrlState("rang", 1, numIn(1, pool.length));
  const [share, setShare] = useUrlState("part", 10, numIn(0.1, 90));
  const [years, setYears] = useUrlState("ans", 5, numIn(1, 15));
  const [pace, setPace] = useUrlState<Pace>("rythme", "past", oneOf(["past", "market", "flat"] as const));
  const [code, setCode] = useUrlState<string>("ind", "combine.nv", oneOf(Object.keys(GOALS)));
  const [goalRaw, setGoal] = useUrlState<string>("val", "", (r) => (/^-?\d+(\.\d+)?$/.test(r) ? r : undefined));
  const me = pool.find((r) => `c${r.id}` === cid) ?? pool[0]!, e = bm.entites.find((x) => x.id === cid)!;
  const n = (v: number | null, dg = 1) => fmtNumber(v, locale, dg) ?? d.na;
  const pct = (v: number, dg = 1) => `${v > 0 ? "+" : ""}${n(v * 100, dg)}${pctSign(locale)}`;
  const p = kind === "rank" ? pathToRank(f.list, me, rank, years, pace, f.annee) : kind === "share" ? pathToShare(f.list, me, share / 100, years, pace, f.annee) : null;

  const usable = Object.keys(GOALS).filter((c) => goalYear(bm, e, c) !== null && bm.indicateurs.some((i) => i.code === c));
  const ind = bm.indicateurs.find((i) => i.code === (usable.includes(code) ? code : usable[0]));
  const y = ind ? goalYear(bm, e, ind.code) : null;
  const cur = ind && y !== null ? e.annees[String(y)]!.ratios[ind.code]! : null;
  const u = ind ? unitFormat(ind.unite, locale) : null;
  // objectif proposé : 5 % mieux que la valeur actuelle, dans le sens favorable
  const goal = goalRaw !== "" ? Number(goalRaw) : cur !== null && u ? round(cur * (ind!.sens === "down" ? 0.95 : 1.05) * u.scale, u.digits) : 0;
  const lv = ind && y !== null && u ? levers(ind, e.annees[String(y)]!.v, goal / u.scale)?.filter((l) => GOALS[ind.code]!.includes(l.key)) ?? null : null;
  const met = ind && cur !== null && u ? (ind.sens === "down" ? cur <= goal / u.scale : cur >= goal / u.scale) : false;
  const input = "h-10 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink tabular hover:border-accent focus-visible:border-accent";
  const field = "flex min-w-0 flex-col gap-1 text-xs font-medium text-ink-2";
  return (
    <div className="space-y-6" data-testid="goal">
      <p role="note" className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm"><Info size={17} aria-hidden className="mt-0.5 shrink-0" />{t.warning}</p>
      <Card className="space-y-4">
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
          <Select id="goal-c" label={t.company} value={cid} onChange={(x) => { setCid(x.target.value); setGoal(""); }} data-testid="goal-c">{pool.map((r) => <option key={r.key} value={`c${r.id}`}>{r.nom}</option>)}</Select>
          <Segmented label={t.kind} value={kind} onChange={setKind} options={(["rank", "share", "ratio"] as const).map((k) => ({ value: k, label: t.kinds[k]! }))} />
        </div>
        {kind === "ratio" ? (ind && u ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Select id="goal-ind" label={t.indicator} value={ind.code} onChange={(x) => { setCode(x.target.value); setGoal(""); }} data-testid="goal-ind">{usable.map((c) => <option key={c} value={c}>{label(bm.indicateurs.find((i) => i.code === c)!, locale)}</option>)}</Select>
            <label className={field} htmlFor="goal-val">{t.target2}{u.suffix && ` (${u.suffix})`}<input id="goal-val" type="number" step="any" value={goal} onChange={(x) => setGoal(x.target.value)} className={input} data-testid="goal-val" /></label>
          </div>) : null
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
            {kind === "rank"
              ? <Select id="goal-rank" label={t.rank} value={rank} onChange={(x) => setRank(Number(x.target.value))} data-testid="goal-rank">{f.list.slice(0, 15).map((_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}</Select>
              : <label className={field} htmlFor="goal-share">{t.share}<input id="goal-share" type="number" min={0.1} max={90} step={0.5} value={share} onChange={(x) => { const v = Number(x.target.value); if (v > 0 && v <= 90) setShare(v); }} className={input} data-testid="goal-share" /></label>}
            <Select id="goal-years" label={t.years} value={years} onChange={(x) => setYears(Number(x.target.value))} data-testid="goal-years">{[1, 2, 3, 4, 5, 7, 10, 15].map((k) => <option key={k} value={k}>{fill(k === 1 ? t.yearN : t.yearsN, { n: k })}</option>)}</Select>
            <Segmented label={t.pace} value={pace} onChange={setPace} options={(["past", "market", "flat"] as const).map((k) => ({ value: k, label: t.paces[k]! }))} />
          </div>
        )}
      </Card>
      {p && (
        <>
          <div aria-live="polite" data-testid="goal-answer">
            <p className="font-display text-2xl font-semibold tabular md:text-3xl">{p.taux >= 0 ? fill(t.need, { g: pct(p.taux) }) : fill(t.needDown, { nom: me.nom, g: pct(p.taux) })}</p>
            <p className="mt-2 max-w-3xl">{fill(t.needSub, { nom: me.nom, x: n(p.depart, 0), z: n(p.cible, 0), u: unitM(locale), a: f.annee, b: f.annee + years, d: `${p.gain > 0 ? "+" : ""}${n(p.gain, 0)} ${unitM(locale)}` })} {p.devant && fill(t.ahead, { b: f.annee + years, c: p.devant })}</p>
            <p className="mt-1 text-sm text-ink-2">{me.passe !== null && f.depuis !== null ? fill(t.pastPace, { a: f.depuis, g: pct(me.passe) }) : t.pastNone} {me.passe !== null && me.passe > 0.005 && p.taux > 0 && fill(t.ratioTimes, { x: n(p.taux / me.passe, 1) })}</p>
          </div>
          <Card>
            <CardHeader><div><CardTitle>{t.chart}</CardTitle><CardDescription>{fill(t.chartSub, { u: unitM(locale) })}</CardDescription></div></CardHeader>
            <Chart kind="line" trend={false} locale={locale} categories={p.points.map((x) => String(x.annee))} unit={unitM(locale)} digits={0} height={280} ariaLabel={`${t.chart} — ${me.nom}`}
              series={[{ name: fill(t.me, { nom: me.nom }), data: p.points.map((x) => round(x.moi, 1)), estimate: true }, { name: p.devant ?? t.target, data: p.points.map((x) => round(x.seuil, 1)), estimate: true }]} />
            <ChartTable summary={d.showTable} caption={t.chart} exportLabel={d.exportLabel} filename="calcul-a-rebours" columns={[{ label: t.year }, { label: fill(t.me, { nom: me.nom }), numeric: true }, { label: p.devant ?? t.target, numeric: true }]}
              rows={p.points.map((x) => [{ text: String(x.annee), raw: x.annee }, { text: n(x.moi), raw: x.moi }, { text: n(x.seuil), raw: x.seuil }])} />
            <SourceLink locale={locale} sourceId="ftusa_secteur" url={pageUrl(f.url, f.page)} page={f.page} calculated />
          </Card>
        </>
      )}
      {kind === "ratio" && (ind && y !== null && cur !== null ? (
        <Card data-testid="goal-levers">
          <CardHeader><div><CardTitle>{t.levers}</CardTitle><CardDescription>{fill(t.leversSub, { y })}</CardDescription></div></CardHeader>
          <p className="mb-3 font-medium">{label(ind, locale)}. {fill(t.now, { y, v: fmtInd(ind, cur, locale) ?? d.na })}</p>
          {met ? <p data-testid="goal-met">{t.reached}</p> : lv?.length ? (
            <DataTable caption={t.levers} exportLabel={d.exportLabel} filename="leviers" columns={[{ label: t.post }, { label: `${t.from} (${unitM(locale)})`, numeric: true }, { label: `${t.to} (${unitM(locale)})`, numeric: true }, { label: t.change, numeric: true }]}
              rows={lv.map((l) => [{ text: t.posts[l.key]!, raw: t.posts[l.key]! }, { text: n(l.depuis / 1e6), raw: l.depuis / 1e6 }, { text: n(l.vers / 1e6), raw: l.vers / 1e6 }, { text: pct(l.pct), raw: l.pct * 100 }])} />
          ) : <p className="text-sm text-ink-2">{t.noLever}</p>}
          <p className="mt-3 flex flex-wrap gap-x-4 text-xs">{sourcesOf(bm, e, ind, y).map((x) => <a key={`${x.url}${x.page}`} href={pageUrl(x.url, x.page)} target="_blank" rel="noopener" className="text-accent hover:underline">{d.source}{colon(locale)} CMF, {e.nom} {y}{x.page ? ` (p. ${x.page})` : ""}</a>)}</p>
        </Card>
      ) : <p className="text-sm text-ink-2">{t.noRatio}</p>)}
      <p className="max-w-3xl text-xs text-ink-2"><Badge variant="calc">{d.calculated}</Badge> {fill(t.rules, { a: f.depuis ?? "", b: f.annee })}</p>
    </div>
  );
}
