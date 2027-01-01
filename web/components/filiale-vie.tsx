"use client";

import { Info } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DataTable } from "./data-table";
import { DuelSources } from "./duel-board";
import { Badge } from "./ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { Segmented, Select } from "./ui/select";
import { label, type Benchmark } from "@/lib/benchmark";
import { fmtInd } from "@/lib/benchmark-format";
import { duelSources } from "@/lib/duel";
import { annees, capitalDepart, compagniesVie, effet, eligibles, type Tri } from "@/lib/filiale-vie";
import { fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getDuelDict } from "@/lib/i18n-duel";
import { FILIALE_TXT } from "@/lib/i18n-filiale";
import { fill } from "@/lib/i18n-plus";
import { PATHS, localeHref } from "@/lib/nav";
import { oneOf, useUrlState } from "@/lib/url-state";

const entier = (min: number, max: number) => (r: string) => { const n = Number(r); return r !== "" && Number.isInteger(n) && n >= min && n <= max ? n : undefined; };
const TETE = ["CA", "RT", "RN"] as const, POSTES = ["CA", "PA", "CS", "RT", "PM", "RN"] as const;

/** Une compagnie mixte sépare sa vie : avant, société mère, filiale. */
export function FilialeVie({ locale, data: bm }: { locale: SiteLocale; data: Benchmark }) {
  const t = FILIALE_TXT[locale], d = getDict(locale), u = unitM(locale);
  const pool = useMemo(() => eligibles(bm), [bm]);
  const [id, setId] = useUrlState<string>("soc", pool.find((e) => e.id === "c5")?.id ?? pool[0]!.id, oneOf(pool.map((e) => e.id)));
  const e = pool.find((x) => x.id === id)!, ys = annees(e);
  const [ry, setY] = useUrlState<string>("an", String(ys[0]), oneOf(bm.annees.map(String)));
  const y = ys.includes(Number(ry)) ? Number(ry) : ys[0]!;
  const [cap, setCap] = useState<number | null>(null);
  const [div, setDiv] = useUrlState("div", 0, entier(0, 100));
  const capital = cap ?? capitalDepart(e, y);
  const r = useMemo(() => effet(bm, e, y, { capital, dividende: div / 100 }), [bm, e, y, capital, div]);
  const n = (v: number | null, dg = 1) => fmtNumber(v, locale, dg) ?? d.na;
  const m = (v: number | null) => (v === null ? d.na : n(v / 1e6));
  const mu = (v: number | null) => (v === null ? d.na : `${n(v / 1e6)} ${u}`);
  const pct = (v: number, dg = 1) => `${n(v * 100, dg)}${pctSign(locale)}`;
  const noms = { avant: fill(t.before, { s: e.nom }), mere: fill(t.parent, { s: e.nom }), filiale: t.sub };
  const cols = (first: string) => [{ label: first }, { label: noms.avant, numeric: true }, { label: noms.mere, numeric: true }, { label: noms.filiale, numeric: true }];
  const line = (nom: string, v: Tri, f: (x: number | null) => string, est?: boolean) => [{ raw: nom, text: nom }, ...([v.avant, v.mere, v.filiale]).map((x, i) => ({ raw: x, text: f(x) + (est && i && x !== null ? " *" : "") }))];
  const perdu = r.montants.RT.filiale! < 0;
  const tile = (k: string, titre: string, valeur: string, sous: string) => (
    <Card key={k} data-testid={`filiale-${k}`}><p className="text-xs text-ink-2">{titre}</p><p className="mt-1 font-display text-2xl font-semibold tabular">{valeur}</p><p className="mt-1 text-xs text-ink-2">{sous}</p></Card>
  );
  const pairs = [...compagniesVie(bm, y).map((x) => ({ ...x, sim: false })), { id: "sim", nom: `${fill(t.subOf, { s: e.nom })} (${t.simulated})`, ca: r.montants.CA.filiale!, sp: r.ratios[0]!.v.filiale, rt: r.ratios[2]!.v.filiale, roe: r.ratios[5]!.v.filiale, sim: true }].sort((a, b) => b.ca - a.ca);
  const val = (i: number, v: number | null) => ({ raw: v, text: fmtInd(r.ratios[i]!.ind, v, locale) ?? d.na });
  const perteImpot = Math.abs(r.montants.RN.avant! - (r.montants.RN.mere! - r.dividende) - r.montants.RN.filiale!);
  return (
    <div className="space-y-6" data-testid="filiale" data-soc={e.id}>
      <p className="max-w-[75ch]">{t.intro}</p>
      <p role="note" className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm"><Info size={17} aria-hidden className="mt-0.5 shrink-0" />{t.warning}</p>
      <div className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-panel lg:grid-cols-2">
        <div className="space-y-3">
          <Select id="filiale-soc" label={t.company} value={e.id} onChange={(ev) => { setId(ev.target.value); setCap(null); }} data-testid="filiale-soc">{pool.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</Select>
          <Segmented label={t.year} value={String(y)} onChange={(v) => { setY(v); setCap(null); }} options={ys.map((x) => ({ value: String(x), label: String(x) }))} />
          <p className="text-xs text-ink-2">{t.only}</p>
        </div>
        <fieldset className="space-y-3"><legend className="text-sm font-semibold">{t.hyp}</legend>
          <label className="block text-sm"><span className="flex items-baseline justify-between gap-2"><span>{t.capital}</span><span className="tabular font-semibold">{n(capital, 0)} {u}</span></span>
            <input type="range" min={5} max={60} step={1} value={capital} onChange={(ev) => setCap(Number(ev.target.value))} aria-valuetext={`${n(capital, 0)} ${u}`} data-testid="filiale-capital" className="mt-1 w-full accent-[var(--accent)]" />
            <span className="block text-xs text-ink-2">{t.capitalHelp}</span></label>
          <label className="block text-sm"><span className="flex items-baseline justify-between gap-2"><span>{t.dividend}</span><span className="tabular font-semibold">{pct(div / 100, 0)}</span></span>
            <input type="range" min={0} max={100} step={10} value={div} onChange={(ev) => setDiv(Number(ev.target.value))} aria-valuetext={pct(div / 100, 0)} data-testid="filiale-dividende" className="mt-1 w-full accent-[var(--accent)]" />
            <span className="block text-xs text-ink-2">{t.dividendHelp}</span></label>
          <p className="text-xs text-ink-2">{fill(t.tax, { p: pct(r.taux), y })}</p>
        </fieldset>
      </div>
      <p className="font-display text-lg font-semibold" aria-live="polite" data-testid="filiale-resume">
        {r.poids.resultat !== null ? fill(t.summary, { p: pct(r.poids.primes), s: e.nom, y, r: pct(r.poids.resultat) }) : fill(t.summaryLoss, { p: pct(r.poids.primes), s: e.nom, y, v: m(r.montants.RT.filiale), u })}{" "}
        {fill(t.summaryNet, { a: m(r.montants.RT.avant), b: m(r.montants.RT.mere), u })}
      </p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 [&>*]:min-w-0">
        {tile("rt", t.tiles.rt, mu(r.montants.RT.mere), fill(t.left, { v: mu(r.montants.RT.avant) }))}
        {tile("rn", `${t.tiles.rn} (${t.estimate})`, mu(r.montants.RN.mere), fill(t.left, { v: mu(r.montants.RN.avant) }))}
        {tile("part", t.tiles.share, r.part ? pct(r.part.mere) : d.na, r.part ? fill(t.rank, { p: pct(r.part.avant), a: r.part.rang.mere, b: r.part.rang.avant }) : "")}
        {tile("solidite", t.tiles.cover, r.couverture === null ? d.na : fill(t.times, { n: n(r.couverture) }), r.couverture === null ? t.noMargin : fill(t.required, { c: n(capital, 0), e: m(r.marge.filiale), u }))}
      </div>
      <Card data-testid="filiale-partage">
        <CardHeader><div><CardTitle>{t.amounts}</CardTitle><CardDescription>{fill(t.amountsSub, { y })}</CardDescription></div></CardHeader>
        <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm"><li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm" style={{ background: "var(--accent)" }} />{noms.mere}</li><li className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-sm border border-accent bg-accent-soft" />{noms.filiale}</li></ul>
        <div className="mb-5 space-y-4">{TETE.map((k) => {
          const a = r.montants[k].mere!, b = r.montants[k].filiale!, max = Math.max(a, 0) + Math.max(b, 0) || 1, lo = Math.max(-a, 0) + Math.max(-b, 0);
          // une part négative n'entre pas dans la barre : elle est écrite
          return <div key={k}><p className="flex flex-wrap justify-between gap-x-3 text-sm"><span className="font-medium">{t.posts[k]}{k === "RN" && ` (${t.estimate})`}</span><span className="tabular text-ink-2">{m(a)} + {b < 0 ? `(${m(b)})` : m(b)} {u}</span></p>
            <span aria-hidden className="mt-1 flex h-4 gap-0.5">{a > 0 && <span className="rounded-s" style={{ width: `${(a / (max + lo)) * 100}%`, background: "var(--accent)" }} />}{b > 0 && <span className="rounded-e border border-accent bg-accent-soft" style={{ width: `${(b / (max + lo)) * 100}%` }} />}</span></div>;
        })}</div>
        <DataTable caption={t.amounts} exportLabel={d.exportLabel} filename="filiale-vie-comptes" columns={cols(`${t.item} (${u})`)} rows={[...POSTES.map((k) => line(t.posts[k], r.montants[k], m, k === "RN")), line(t.marge, r.marge, m)]} />
        <p className="mt-2 text-xs text-ink-2">* {t.estimate}</p>
        <p className="mt-3 text-sm" data-testid="filiale-net">{perdu ? fill(t.netLoss, { v: m(perteImpot), u }) : t.netUp}</p>
      </Card>
      <div className="space-y-5">
        <Card data-testid="filiale-ratios">
          <CardHeader><div><CardTitle>{t.ratios}</CardTitle><CardDescription>{t.ratiosSub}</CardDescription></div></CardHeader>
          <DataTable caption={t.ratios} exportLabel={d.exportLabel} filename="filiale-vie-ratios" columns={cols(t.indicator)} rows={r.ratios.map((x) => line(label(x.ind, locale), x.v, (v) => fmtInd(x.ind, v, locale) ?? d.na, ["ror", "roe"].includes(x.ind.code)))} />
          <p className="mt-2 text-xs text-ink-2">* {t.estimate}. {t.roeNote}</p>
        </Card>
        <Card data-testid="filiale-pairs">
          <CardHeader><div><CardTitle>{t.compare}</CardTitle><CardDescription>{fill(t.compareSub, { y })}</CardDescription></div></CardHeader>
          <DataTable caption={t.compare} exportLabel={d.exportLabel} filename="filiale-vie-compagnies" columns={[{ label: t.company }, { label: t.cols.ca, numeric: true }, { label: t.cols.sp, numeric: true }, { label: t.cols.rt, numeric: true }, { label: t.cols.roe, numeric: true }]}
            rows={pairs.map((x) => [{ raw: x.nom, text: x.nom }, { raw: x.ca / 1e6, text: m(x.ca) }, val(0, x.sp), val(2, x.rt), val(5, x.roe)])} />
        </Card>
      </div>
      <Card><CardHeader><CardTitle>{t.learn}</CardTitle></CardHeader><ul className="list-disc space-y-2 ps-5 text-sm marker:text-accent">{t.points.map((x) => <li key={x} className="max-w-[75ch]">{x}</li>)}</ul></Card>
      <p className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm"><Badge variant="calc">{d.calculated}</Badge>
        <Link href={`${localeHref(locale, PATHS.calendar)}?onglet=operations`} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2">{t.operation}</Link>
        <Link href={`${localeHref(locale, PATHS.merger)}?onglet=fusion`} className="inline-flex min-h-11 items-center text-accent underline underline-offset-2">{t.merger}</Link></p>
      <DuelSources locale={locale} items={duelSources(bm, [e], [...r.ratios.map((x) => x.ind), ...["sp_brut.nv", "sp_brut.vie", "taux_is", "part.total"].map((c) => bm.indicateurs.find((i) => i.code === c)!)], y)} t={getDuelDict(locale)} />
    </div>
  );
}
