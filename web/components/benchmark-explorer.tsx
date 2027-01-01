"use client";

import { PageTab, PageTabs } from "./page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { IndHint } from "./ind-hint";
import { ArrowDownRight, ArrowUpRight, Check, CircleAlert, ExternalLink, Minus, ShieldCheck, Sparkles, TriangleAlert } from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { Chart } from "./chart";
import { CompanyLogo } from "./company-logo";
import { ChartTable } from "./data-table";
import { BenchmarkCession } from "./benchmark-cession";
import { BenchmarkExport } from "./benchmark-export";
import { BenchmarkFichier } from "./benchmark-fichier";
import { BenchmarkFormules } from "./benchmark-formules";
import { BenchmarkPreuve } from "./benchmark-preuve";
import { Badge } from "./ui/badge";
import { Select, Segmented } from "./ui/select";
import {
  aggregate, attentionPoints, favorable, gap, indicatorsOf, inkOn, label, peerSet, rankOf, SECTIONS, sourcesOf, top5, unitFormat, valueOf, yearsOf,
  type Attention, type Benchmark, type Entite, type Indicateur, type Mode, type Section, MODES, motifAbsence,
} from "@/lib/benchmark";
import { pageUrl } from "@/lib/analysis";
import { fmtInd, suffixed } from "@/lib/benchmark-format";
import { getRapportDict } from "@/lib/rapport-textes";
import { appliquer, DEFAUT, ecrireChoix, FORMULES_TXT, lireChoix, type Choix } from "@/lib/benchmark-formules";
import { PREUVE_TXT } from "@/lib/benchmark-preuve";
import { colon, fmtNumber, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getBenchDict, NOTES_AR, type BenchDict } from "@/lib/i18n-benchmark";
import { NOTES_EN, SOLV_EN } from "@/lib/i18n-benchmark-en";
import { fill } from "@/lib/i18n-plus";
import { oneOf, useUrlState } from "@/lib/url-state";
import { cn } from "@/lib/utils";


/** Écart signé : en points pour un pourcentage, dans l'unité de l'indicateur sinon. */
export function fmtGap(ind: Indicateur, g: number | null, locale: SiteLocale, pt: string): string | null {
  if (g === null) return null;
  const s = g > 0 ? "+" : g < 0 ? "−" : "";
  const f = unitFormat(ind.unite, locale);
  const suffix = ind.unite === "%" ? pt : f.suffix;
  return `${s}${fmtNumber(Math.abs(g * f.scale), locale, f.digits)}${suffixed(suffix, locale)}`;
}

function sourceName(url: string): string {
  // les rapports annuels 2023 et suivants du CGA sont publiés par le CGA via des liens Google Drive
  return /ftusa/.test(url) ? "FTUSA" : /cmf\.tn/.test(url) ? "CMF" : /cga\.gov\.tn|drive\.google\.com/.test(url) ? "CGA" : "source";
}

function Sources({ b, e, ind, year, t }: { b: Benchmark; e: Entite; ind: Indicateur; year: number; t: BenchDict }) {
  const s = sourcesOf(b, e, ind, year);
  if (!s.length) return <span className="text-ink-2">—</span>;
  return (
    <span className="flex flex-wrap gap-x-2 gap-y-0.5">
      {s.slice(0, 4).map((r) => (
        <a key={`${r.url}#${r.page}`} href={pageUrl(r.url, r.page)} target="_blank" rel="noopener"
          className="inline-flex items-center gap-0.5 whitespace-nowrap text-accent hover:underline" data-testid="bm-source">
          {sourceName(r.url)}{r.page ? ` · ${fill(t.page, { p: r.page })}` : ""}<ExternalLink size={11} aria-hidden />
        </a>
      ))}
    </span>
  );
}

/** Pourquoi une valeur manque, en toutes lettres : sans objet, non publié par la compagnie, ou non disponible. */
const absence = (e: Entite, code: string, year: number, locale: SiteLocale) => {
  const m = motifAbsence(e, code, year);
  return m === "nd" ? getBenchDict(locale).na : getRapportDict(locale).ui[m];
};

function GapBadge({ ind, g, locale, t }: { ind: Indicateur; g: number | null; locale: SiteLocale; t: BenchDict }) {
  const ok = favorable(ind, g);
  const text = fmtGap(ind, g, locale, t.ptsUnit);
  if (text === null) return <span className="text-ink-2">—</span>;
  const Icon = ok === null ? Minus : ok ? ArrowUpRight : ArrowDownRight;
  const title = ok === null ? t.neutral : ok ? t.better : t.worse;
  return (
    <span title={title} data-good={ok === null ? "na" : String(ok)}
      className={cn("tabular inline-flex items-center gap-0.5 whitespace-nowrap font-medium",
        ok === null ? "text-ink-2" : ok ? "text-good-ink" : "text-critical-ink")}>
      <Icon size={14} aria-hidden className={cn(ok === false && "rtl:-scale-x-100", ok && "rtl:-scale-x-100")} />{text}
      <span className="sr-only"> ({title})</span>
    </span>
  );
}

/** Bande de positionnement : chaque société de l'ensemble, la référence pondérée et la compagnie choisie. */
function Strip({ b, e, ind, members, year, refv: ref }: { b: Benchmark; e: Entite; ind: Indicateur; members: Entite[]; year: number; refv: number | null }) {
  const own = valueOf(e, ind.code, year);
  const pts = members.filter((m) => m.id !== e.id).map((m) => valueOf(m, ind.code, year)).filter((v): v is number => v !== null);
  const all = [...pts, ...(own !== null ? [own] : []), ...(ref !== null ? [ref] : [])];
  if (all.length < 2 || own === null) return <span aria-hidden className="block h-6" />;
  // bornes robustes : les valeurs extrêmes (petites sociétés) sont ramenées au bord, marquées d'un chevron
  const sorted = [...all].sort((x, y) => x - y);
  const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.round(p * (sorted.length - 1))))]!;
  let lo = Math.min(q(0.05), own, ref ?? own), hi = Math.max(q(0.95), own, ref ?? own);
  if (hi - lo < 1e-9) { lo -= 0.01; hi += 0.01; }
  const W = 160, pad = 6;
  const x = (v: number) => pad + ((Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * (W - 2 * pad);
  return (
    <span dir="ltr" className="block"><svg viewBox={`0 0 ${W} 24`} width={W} height={24} aria-hidden className="block overflow-visible" data-testid="bm-strip">
      <line x1={pad} x2={W - pad} y1={12} y2={12} stroke="var(--grid)" strokeWidth={2} strokeLinecap="round" />
      {pts.map((v, i) => <circle key={i} cx={x(v)} cy={12} r={3} fill="var(--ink-2)" opacity={0.45} />)}
      {ref !== null && <line x1={x(ref)} x2={x(ref)} y1={3} y2={21} stroke="var(--ink)" strokeWidth={2} strokeLinecap="round" />}
      <circle cx={x(own)} cy={12} r={6.5} fill="var(--brand)" stroke="var(--surface)" strokeWidth={2} className="bm-rise" />
    </svg></span>
  );
}

/** Valeur d'un ratio, qui ouvre la preuve de son calcul. */
function Valeur({ ind, v, locale, na, onProof }: { ind: Indicateur; v: number | null; locale: SiteLocale; na: string; onProof: (code: string) => void }) {
  const text = fmtInd(ind, v, locale);
  if (text === null) return <span className="font-normal text-ink-2">{na}</span>;
  return (
    <button type="button" data-testid={`proof-${ind.code}`} title={PREUVE_TXT[locale].open} onClick={(ev) => { ev.stopPropagation(); onProof(ind.code); }}
      className="-my-1 cursor-pointer rounded-md py-1 underline decoration-accent decoration-dotted decoration-2 underline-offset-4 hover:text-accent">
      {text}<span className="sr-only"> ({PREUVE_TXT[locale].open}{colon(locale)} {label(ind, locale)})</span>
    </button>
  );
}

function SectionCard({ b, e, s, members, year, locale, t, mode, onProof }: {
  onProof: (code: string) => void; b: Benchmark; e: Entite; s: Section; members: Entite[]; year: number; locale: SiteLocale; t: BenchDict; mode: Mode;
}) {
  const d = getDict(locale);
  const inds = indicatorsOf(b, s);
  const [pick, setPick] = useState(0);
  const rows = inds.map((ind) => {
    const own = valueOf(e, ind.code, year);
    const agg = aggregate(b, ind, members, year);
    // une part de marché n'a pas de « norme » : la référence est la part de l'ensemble, sans écart
    return { ind, own, agg, g: ind.section === "parts" ? null : gap(own, agg.value), rank: rankOf(e, ind, members, year) };
  });
  const sel = inds[Math.min(pick, inds.length - 1)];
  const series = useMemo(() => {
    if (!sel) return [];
    const k = unitFormat(sel.unite, locale).scale;
    const round = (v: number | null) => (v === null ? null : Math.round(v * k * 100) / 100);
    return [
      { name: e.nom, data: b.annees.map((y) => round(valueOf(e, sel.code, y))), color: "--brand" },
      { name: `${t.reference}${colon(locale)} ${t.modes[mode]}`, data: b.annees.map((y) => round(aggregate(b, sel, peerSet(b, e, mode, y, members.map((m) => m.id)), y).value)), color: "--ink-2", hatched: true },
    ];
  }, [b, e, sel, mode, members, t, locale]);
  const uf = sel ? unitFormat(sel.unite, locale) : null;
  return (
    <section id={`bm-${s}`} className="bm-rise scroll-mt-24 rounded-2xl border border-line bg-surface p-5 shadow-panel" data-testid={`bm-section-${s}`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-semibold">{t.sections[s]}</h3>
        {s === "solvabilite" && <Badge variant="calc">{t.estimate}</Badge>}
      </div>
      <div className="relative mt-3 overflow-x-auto">
        <table className="tbl w-full min-w-[720px] text-sm">
          <caption className="sr-only">{t.sections[s]} — {e.nom} {year}</caption>
          <thead>
            <tr className="text-start text-xs text-ink-2">
              <th scope="col" className="py-2 text-start font-medium">{t.indicator}</th>
              <th scope="col" className="whitespace-nowrap px-2 py-2 text-end font-medium">{t.own}</th>
              <th scope="col" className="whitespace-nowrap px-2 py-2 text-end font-medium">{t.reference}</th>
              <th scope="col" className="whitespace-nowrap px-2 py-2 text-end font-medium">{t.gap}</th>
              <th scope="col" className="whitespace-nowrap px-2 py-2 text-end font-medium">{t.rank}</th>
              <th scope="col" className="py-2 ps-4 text-start font-medium"><span className="sr-only">{t.positioning}</span></th>
              <th scope="col" className="py-2 ps-2 text-start font-medium">{t.sources}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ ind, own, agg, g, rank }, i) => (
              <tr key={ind.code} data-testid={`bm-row-${ind.code}`} data-value={own ?? "na"}
                className={cn("cursor-pointer border-t border-line", i === pick && "bg-[var(--brand-soft)]")} onClick={() => setPick(i)}>
                <th scope="row" className="min-w-[200px] py-2 pe-3 text-start font-normal">
                  <button type="button" className="text-start hover:underline" aria-pressed={i === pick} onClick={() => setPick(i)}>
                    {label(ind, locale)}
                  </button>
                  {ind.estimation && <span className="ms-1 text-xs text-ink-2">({t.estimate})</span>}
                  {ind.variante && <span className="ms-1 text-xs font-medium text-accent">({FORMULES_TXT[locale].why})</span>}
                  <IndHint code={ind.code} name={label(ind, locale)} locale={locale} />
                </th>
                <td className="tabular whitespace-nowrap px-2 py-2 text-end font-semibold"><Valeur ind={ind} v={own} locale={locale} na={absence(e, ind.code, year, locale)} onProof={onProof} /></td>
                <td className="tabular whitespace-nowrap px-2 py-2 text-end text-ink-2" title={fill(t.counted, { n: agg.n, t: agg.total })}>{fmtInd(ind, agg.value, locale) ?? t.na}</td>
                <td className="whitespace-nowrap px-2 py-2 text-end">{ind.section === "parts" ? <span className="text-ink-2">—</span> : <GapBadge ind={ind} g={g} locale={locale} t={t} />}</td>
                <td className="tabular whitespace-nowrap px-2 py-2 text-end text-ink-2">{rank ? fill(t.rankOf, { r: rank.rank, n: rank.of }) : "—"}</td>
                <td className="py-2 ps-4"><Strip b={b} e={e} ind={ind} members={members} year={year} refv={agg.value} /></td>
                <td className="py-2 ps-2 text-xs"><Sources b={b} e={e} ind={ind} year={year} t={t} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sel && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-medium">{t.evolution} — {label(sel, locale)}</p>
          <Chart kind="bar" locale={locale} categories={b.annees.map(String)} unit={uf!.suffix} digits={uf!.digits}
            series={series} height={220} ariaLabel={`${label(sel, locale)} — ${e.nom}`} />
          <ChartTable summary={d.showTable} caption={label(sel, locale)} exportLabel={d.exportLabel} filename={`benchmark-${e.cle}-${sel.code}`}
            columns={[{ label: d.year }, ...series.map((x) => ({ label: x.name, numeric: true }))]}
            rows={b.annees.map((y, j) => [{ raw: y, text: String(y) }, ...series.map((x) => ({ raw: x.data[j] ?? null, text: fmtNumber(x.data[j] ?? null, locale, uf!.digits) ?? d.na }))])} />
          {sel.note && <p className="mt-2 text-xs text-ink-2">{locale === "ar" ? (NOTES_AR[sel.note] ?? "") : locale === "en" ? (NOTES_EN[sel.note] ?? <span lang="fr">{sel.note}</span>) : sel.note}</p>}
          {s === "salaries" && <p className="mt-2 flex items-start gap-2 text-xs text-ink-2" data-testid="bm-salaries-note"><CircleAlert size={14} aria-hidden className="mt-0.5 shrink-0" />{t.salariesNa}</p>}
        </div>
      )}
    </section>
  );
}

function AttentionList({ items, b, locale, t, good }: { items: Attention[]; b: Benchmark; locale: SiteLocale; t: BenchDict; good: boolean }) {
  if (!items.length) return <p className="text-sm text-ink-2">{t.none}</p>;
  return (
    <ul className="space-y-2">
      {items.map((a, i) => {
        const ind = b.indicateurs.find((x) => x.code === a.code)!;
        return (
          <li key={a.code} className="bm-rise flex items-start gap-3 rounded-xl border border-line bg-surface-2/50 p-3" style={{ animationDelay: `${i * 60}ms` }} data-testid="bm-attention">
            {good ? <ShieldCheck size={18} aria-hidden className="mt-0.5 shrink-0 text-good-ink" /> : <TriangleAlert size={18} aria-hidden className="mt-0.5 shrink-0 text-critical-ink" />}
            <div className="min-w-0">
              <p className="font-medium">{label(ind, locale)}</p>
              <p className="tabular text-sm text-ink-2">
                {fmtInd(ind, a.own, locale)} · {t.reference} {fmtInd(ind, a.ref, locale)} · <GapBadge ind={ind} g={a.gap} locale={locale} t={t} />
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export function BenchmarkExplorer({ locale, data }: { locale: SiteLocale; data: Benchmark }) {
  const d = getDict(locale);
  const sp = getSpacesDict(locale).tabs;
  const t = getBenchDict(locale);
  const [choix, setChoix] = useUrlState<Choix>("f", DEFAUT, lireChoix, ecrireChoix);
  const b = useMemo(() => appliquer(data, choix), [data, choix]);
  const [proof, setProof] = useState<string | null>(null);
  const last = Math.max(...b.annees);
  const ids = b.entites.map((x) => x.id);
  const defaultId = top5(b, last)[0]?.id ?? b.entites[0]!.id;
  const [id, setId] = useUrlState<string>("e", defaultId, oneOf(ids));
  const e = b.entites.find((x) => x.id === id) ?? b.entites[0]!;
  const years = yearsOf(b, e);
  const [yearRaw, setYear] = useUrlState<string>("y", String(last), oneOf(b.annees.map(String)));
  const year = Number(yearRaw);
  const [mode, setMode] = useUrlState<Mode>("m", "marche", oneOf(MODES));
  const [pairsRaw, setPairs] = useUrlState<string>("p", "", (r) => r.split(",").filter((x) => ids.includes(x)).join(","));
  const pairs = pairsRaw ? pairsRaw.split(",") : top5(b, year).filter((x) => x.id !== e.id).slice(0, 3).map((x) => x.id);
  const members = useMemo(() => peerSet(b, e, mode, year, pairs), [b, e, mode, year, pairs.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const att = useMemo(() => attentionPoints(b, e, members, year), [b, e, members, year]);
  const brand = {
    "--brand-clair": e.couleur.clair, "--brand-sombre": e.couleur.sombre,
    "--brand-ink-clair": inkOn(e.couleur.clair), "--brand-ink-sombre": inkOn(e.couleur.sombre),
    ...(e.couleur.secondaire ? { "--brand2-clair": e.couleur.secondaire.clair, "--brand2-sombre": e.couleur.secondaire.sombre } : {}),
  } as CSSProperties;
  const yv = e.annees[String(year)];
  const nAvail = Object.keys(yv?.ratios ?? {}).length;
  const primes = yv?.v["F.total"] ?? null;
  const kpis = indicatorsOf(b, "synthese");
  const societes = b.entites.filter((x) => x.type === "societe");
  const groupes = b.entites.filter((x) => x.type === "groupe");
  const togglePeer = (pid: string) => {
    const cur = new Set(pairs);
    if (cur.has(pid)) cur.delete(pid); else cur.add(pid);
    setPairs([...cur].join(","));
  };

  return (
    <div className="brand-scope" style={brand} data-testid="benchmark" data-entity={e.id}>
      {/* Choix : compagnie, exercice, référence */}
      <div className="grid gap-4 rounded-2xl border border-line bg-surface p-4 shadow-panel md:grid-cols-[minmax(0,1.2fr)_auto] md:items-end">
        <Select id="bm-entity" label={t.entity} value={e.id} onChange={(ev) => setId(ev.target.value)} data-testid="bm-entity">
          <optgroup label={t.companies}>{societes.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</optgroup>
          <optgroup label={t.groups}>{groupes.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}</optgroup>
        </Select>
        <Segmented label={t.year} value={String(year)} onChange={setYear}
          options={[...b.annees].sort((x, y) => y - x).map((y) => ({ value: String(y), label: String(y) }))} />
        <div className="md:col-span-2">
          <Segmented label={t.versus} value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m, label: t.modes[m] }))} />
          <p className="mt-1.5 text-xs text-ink-2">{t.modeHelp[mode]}</p>
          {mode === "pairs" && (
            <fieldset className="mt-3" data-testid="bm-peers">
              <legend className="mb-1.5 text-xs font-medium text-ink-2">{t.pickPeers}</legend>
              <div className="flex flex-wrap gap-1.5">
                {b.entites.filter((x) => x.id !== e.id).map((x) => {
                  const on = pairs.includes(x.id);
                  return (
                    <button key={x.id} type="button" aria-pressed={on} onClick={() => togglePeer(x.id)}
                      className={cn("inline-flex min-h-8 items-center gap-1 rounded-full border px-3 text-xs transition active:scale-[0.96] cursor-pointer",
                        on ? "border-[var(--brand)] bg-[var(--brand-soft)] font-medium text-ink" : "border-line text-ink-2 hover:border-accent hover:text-ink")}>
                      {on && <Check size={12} aria-hidden />}{x.nom}
                    </button>
                  );
                })}
              </div>
              {!members.length && <p className="mt-2 text-xs text-critical-ink">{t.noPeers}</p>}
            </fieldset>
          )}
        </div>
      </div>

      <BenchmarkFormules b={data} e={data.entites.find((x) => x.id === e.id)!} year={year} locale={locale} choix={choix} onChange={setChoix} />
      <BenchmarkFichier b={data} e={data.entites.find((x) => x.id === e.id)!} year={year} locale={locale} choix={choix} onChoix={setChoix} />

      <PageTabs locale={locale} className="mt-4 scroll-mt-16" tabs={[{ id: "essentiel", label: sp.essentiel! }, ...SECTIONS.map((s) => ({ id: s, label: t.sections[s] })), { id: "methode", label: sp.methode! }]}>
      <PageTab id="essentiel">
      {/* En-tête de la compagnie */}
      <section key={`${e.id}-${year}`} className="relative overflow-hidden rounded-3xl border border-[var(--brand-line)] bg-surface p-5 shadow-panel md:p-7" data-testid="bm-hero">
        <div aria-hidden className="bm-glow pointer-events-none absolute inset-0" />
        <div aria-hidden className="bm-grid pointer-events-none absolute inset-0 opacity-60" />
        <div aria-hidden className="bm-band pointer-events-none absolute inset-x-0 top-0 h-1" data-testid="bm-band" />
        <div className="relative flex flex-wrap items-center gap-4">
          <CompanyLogo nom={e.nom} cle={e.cle} logo={e.logo} size="lg" className="bm-pulse" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--brand2)]">{t.categories[e.categorie] ?? e.categorie} · {year}</p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight md:text-3xl" data-testid="bm-name">{e.nom}</h2>
            {e.type === "groupe" && (
              <p className="mt-1 text-sm text-ink-2">{t.members}{colon(locale)} {e.membres.map((m) => b.entites.find((x) => x.id === `c${m}`)?.nom ?? m).join(" + ")}</p>
            )}
            <p className="mt-1 text-xs text-ink-2">{fill(t.coverage, { n: nAvail, t: b.indicateurs.length })}</p>
          </div>
          <div className="basis-full text-start sm:basis-auto sm:text-end">
            <p className="text-xs text-ink-2">{t.primes}</p>
            <p className="tabular font-display text-3xl font-semibold" data-testid="bm-primes">
              {primes === null ? <span className="text-base font-normal text-ink-2">{t.na}</span> : <>{fmtNumber(primes / 1e6, locale, 1)}<span className="ms-1 text-sm text-ink-2">{d.unitMDT}</span></>}
            </p>
          </div>
        </div>
        {!nAvail && <p className="relative mt-4 text-sm text-ink-2">{t.emptyYear}</p>}
        <ul className="relative mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label={t.kpiTitle}>
          {kpis.map((ind, i) => {
            const own = valueOf(e, ind.code, year);
            const share = ind.section === "parts";
            const ref = aggregate(b, ind, members, year).value;
            const rk = share ? rankOf(e, ind, members, year) : null;
            const max = Math.max(Math.abs(own ?? 0), Math.abs(ref ?? 0)) || 1;
            return (
              <li key={ind.code} className="bm-rise rounded-2xl border border-line bg-surface/80 p-4 backdrop-blur-sm" style={{ animationDelay: `${i * 50}ms` }} data-testid={`bm-kpi-${ind.code}`}>
                <p className="line-clamp-2 min-h-[2.5em] text-xs text-ink-2">{label(ind, locale)}</p>
                <p className="tabular mt-1 font-display text-2xl font-semibold" data-value={own ?? "na"}>
                  {own === null ? <span className="text-base font-normal text-ink-2">{absence(e, ind.code, year, locale)}</span> : <Valeur ind={ind} v={own} locale={locale} na={t.na} onProof={setProof} />}
                </p>
                <div className="mt-2 space-y-1" aria-hidden>
                  <div className="h-1.5 rounded-full bg-surface-2"><div className="bm-grow h-1.5 rounded-full bg-[var(--brand)]" style={{ width: `${(Math.abs(own ?? 0) / max) * 100}%` }} /></div>
                  <div className="h-1.5 rounded-full bg-surface-2"><div className="bm-grow h-1.5 rounded-full bg-ink-2/60" style={{ width: `${(Math.abs(ref ?? 0) / max) * 100}%`, animationDelay: "120ms" }} /></div>
                </div>
                {share ? (
                  <p className="mt-2 text-xs text-ink-2">{t.rank}{colon(locale)} <span className="tabular font-medium text-ink">{rk ? fill(t.rankOf, { r: rk.rank, n: rk.of }) : t.na}</span></p>
                ) : (
                  <p className="mt-2 flex flex-wrap items-center justify-between gap-1 text-xs text-ink-2">
                    <span>{t.reference} {fmtInd(ind, ref, locale) ?? t.na}</span>
                    <GapBadge ind={ind} g={gap(own, ref)} locale={locale} t={t} />
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Points d'attention (même contenu que la diapositive « Points d'attention » de l'export) */}
      <section className="mt-6 rounded-2xl border border-line bg-surface p-5 shadow-panel" data-testid="bm-attention-panel">
        <h3 className="flex items-center gap-2 font-display text-lg font-semibold"><Sparkles size={18} aria-hidden className="text-[var(--brand)]" />{t.attention}</h3>
        <p className="mt-1 text-xs text-ink-2">{t.attentionHelp}</p>
        <div className="mt-4 grid gap-5 md:grid-cols-2">
          <div><p className="mb-2 text-sm font-semibold text-good-ink">{t.strengths}</p><AttentionList items={att.forces} b={b} locale={locale} t={t} good /></div>
          <div><p className="mb-2 text-sm font-semibold text-critical-ink">{t.watch}</p><AttentionList items={att.vigilances} b={b} locale={locale} t={t} good={false} /></div>
        </div>
      </section>

      <BenchmarkExport locale={locale} b={b} e={e} year={year} mode={mode} members={members} formules={ecrireChoix(choix)} />
      </PageTab>

      {/* Une partie par rubrique du classeur de référence, dans le même ordre */}
      {SECTIONS.map((s) => (
        <PageTab key={s} id={s}>
          {s === "cession" && <BenchmarkCession key={e.id} b={b} e={e} year={year} locale={locale} />}
          <p className="mb-3 text-xs text-ink-2">{t.positioningHelp}</p>
          <SectionCard key={`${s}-${e.id}`} b={b} e={e} s={s} members={members} year={year} locale={locale} t={t} mode={mode} onProof={setProof} />
        </PageTab>
      ))}

      <PageTab id="methode">
      {/* Méthode */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-panel" data-testid="bm-solv-method">
          <h3 className="font-display text-lg font-semibold">{t.solvTitle}</h3>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink-2">
            {(locale === "en" ? SOLV_EN : b.solvabilite_methode[locale]).map((x) => <li key={x}>{x}</li>)}
          </ul>
          <p className="mt-3 text-xs"><a className="inline-flex items-center gap-1 text-accent hover:underline" href={b.solvabilite_methode.source} target="_blank" rel="noopener">{t.solvArticles}<ExternalLink size={12} aria-hidden /></a></p>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-panel">
          <h3 className="font-display text-lg font-semibold">{t.method}</h3>
          <ul className="mt-3 list-disc space-y-2 ps-5 text-sm leading-relaxed text-ink-2">
            {t.methodItems.map((x) => <li key={x}>{x}</li>)}
            <li>{t.groupNote}</li>
          </ul>
          <p className="mt-3 flex items-center gap-2 text-xs text-ink-2">
            <span aria-hidden className="inline-block size-3 rounded-full bg-[var(--brand)]" />
            {e.couleur.secondaire && <span aria-hidden className="-ms-1.5 inline-block size-3 rounded-full bg-[var(--brand2)]" />}
            {t.colors}{colon(locale)} {t.colorsMethod} ({[e.couleur.logo, e.couleur.secondaire?.logo].filter(Boolean).join(" + ")})
          </p>
        </div>
      </section>
      </PageTab>
      </PageTabs>
      {proof && <BenchmarkPreuve b={b} e={e} ind={b.indicateurs.find((i) => i.code === proof)!} year={year} locale={locale} onClose={() => setProof(null)} />}
      {years.length === 0 && <p className="mt-4 text-sm text-ink-2">{t.emptyYear}</p>}
    </div>
  );
}
