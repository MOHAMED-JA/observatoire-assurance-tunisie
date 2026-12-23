"use client";

import { useEffect, useState } from "react";
import { Pager } from "./ui/pager";
import { ExternalLink, Fingerprint, Info } from "lucide-react";
import Link from "next/link";
import { Badge } from "./ui/badge";
import { Select } from "./ui/select";
import { pageUrl } from "@/lib/analysis";
import { RULES, type Case, type Clue } from "@/lib/detective";
import { fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { fill } from "@/lib/i18n-plus";
import { PATHS, localeHref } from "@/lib/nav";
import { oneOf, useUrlState } from "@/lib/url-state";

/** Affaires par page. */
const PAGE = 4;

export function MarketDetective({ locale, cases, names, labels, branches }: { locale: SiteLocale; cases: Case[]; names: Record<number, string>; labels: Record<string, string>; branches: Record<string, string> }) {
  const t = getLab2Dict(locale).detective;
  const years = [...new Set(cases.map((c) => c.year))], ids = [...new Set(cases.map((c) => c.company))].sort((a, b) => names[a]!.localeCompare(names[b]!));
  const rulesUsed = RULES.filter((r) => cases.some((c) => c.rule === r)), quiet = RULES.filter((r) => !rulesUsed.includes(r));
  const [y, setY] = useUrlState<string>("y", "tous", oneOf(["tous", ...years.map(String)]));
  const [rule, setRule] = useUrlState<string>("indice", "tous", oneOf(["tous", ...rulesUsed]));
  const [cid, setCid] = useUrlState<string>("c", "tous", oneOf(["tous", ...ids.map(String)]));
  const list = cases.filter((c) => (y === "tous" || String(c.year) === y) && (rule === "tous" || c.rule === rule) && (cid === "tous" || String(c.company) === cid));
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [y, rule, cid]);
  // un lien vers une affaire (#…) ouvre la page de la liste où elle se trouve
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const i = id ? cases.findIndex((c) => c.id === id) : -1;
    if (i < 0) return;
    setPage(Math.floor(i / PAGE));
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 50);
  }, [cases]);
  const n = (v: number, dg = 1) => fmtNumber(v, locale, dg)!;
  const pct = (v: number, dg = 0) => `${n(v, dg)}${pctSign(locale)}`;
  const signed = (v: number, dg = 0) => `${v > 0 ? "+" : "−"}${pct(Math.abs(v), dg)}`;
  const head = (c: Case) => {
    const f = c.facts, pts = f.d === undefined ? "" : fill(Math.abs(f.d) < 1.95 ? t.point : t.points, { d: `${f.d > 0 ? "+" : "−"}${n(Math.abs(f.d))}` });
    const v = { nom: names[c.company]!, y: c.year, p: c.year - 1, b: c.branch ? branches[c.branch]! : "" };
    const x: Record<string, string> = c.rule === "opposite" ? { g: signed(f.g!), r: signed(f.r!) } : c.rule === "against" ? { g: pct(Math.abs(f.g!), 1), m: pct(f.m!, 1) } : c.rule === "branch" ? { s0: pct(f.s0!), s1: pct(f.s1!) }
      : c.rule === "rescued" ? { c: pct(f.c!, 1) } : c.rule === "tax" ? { t: pct(f.t!) } : c.rule === "share" || c.rule === "costs" ? { d: pts } : { d: signed(f.d!, 1) };
    return fill(t.heads[c.rule]!, { ...v, ...x });
  };
  const clueName = (k: Clue) => `${t.labels[k.label] ?? labels[k.label] ?? k.label}${k.branch ? `, ${branches[k.branch]}` : ""}`;
  const val = (k: Clue) => (k.unit === "%" ? pct(k.value, 1) : `${n(k.value / 1e6)} ${unitM(locale)}`);
  const all = <option value="tous">{t.all}</option>;
  return (
    <div className="space-y-6" data-testid="detective">
      <p role="note" className="flex items-start gap-2 rounded-xl border border-line bg-surface-2 px-4 py-3 text-sm"><Info size={17} aria-hidden className="mt-0.5 shrink-0" />{t.warning}</p>
      <div className="grid gap-3 rounded-2xl border border-line bg-surface p-4 shadow-panel sm:grid-cols-3">
        <Select id="det-y" label={t.year} value={y} onChange={(e) => setY(e.target.value)} data-testid="det-y">{all}{years.map((v) => <option key={v} value={v}>{v}</option>)}</Select>
        <Select id="det-r" label={t.rule} value={rule} onChange={(e) => setRule(e.target.value)} data-testid="det-r">{all}{rulesUsed.map((r) => <option key={r} value={r}>{t.rules[r]}</option>)}</Select>
        <Select id="det-c" label={t.company} value={cid} onChange={(e) => setCid(e.target.value)} data-testid="det-c">{all}{ids.map((i) => <option key={i} value={i}>{names[i]}</option>)}</Select>
      </div>
      <p className="font-medium" role="status" data-testid="det-count">{list.length === 0 ? t.none : list.length === 1 ? t.one : fill(t.count, { n: list.length })}</p>
      <ol id="det-list" className="scroll-mt-24 grid items-start gap-5 lg:grid-cols-2 [&>*]:min-w-0">
        {list.map((c, i) => (
          <li key={c.id} id={c.id} hidden={Math.floor(i / PAGE) !== page} data-testid="det-case" data-rule={c.rule} className="relative scroll-mt-24 rounded-2xl border border-line bg-surface p-5 pt-6 shadow-panel">
            <p className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2">
              <span className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wide"><Fingerprint size={16} aria-hidden className="text-accent" />{fill(t.file, { n: cases.indexOf(c) + 1 })}</span>
              <Badge>{t.rules[c.rule]}</Badge>
            </p>
            <h2 className="mt-3 text-lg font-semibold leading-snug">{head(c)}</h2>
            <p className="mt-4 text-xs font-semibold text-ink-2">{t.clues}</p>
            <ul className="mt-1 divide-y divide-line text-sm">
              {c.clues.map((k, j) => (
                <li key={j} className="flex flex-wrap items-baseline justify-between gap-x-3 py-1.5">
                  <span>{clueName(k)} <span className="text-ink-2">{k.year}</span></span>
                  <span className="inline-flex items-baseline gap-2"><strong className="tabular"><bdi>{val(k)}</bdi></strong>
                    {k.url && <a href={pageUrl(k.url, k.page)} target="_blank" rel="noopener" className="inline-flex items-center gap-0.5 text-xs text-accent hover:underline">{k.src}{k.page ? ` p. ${k.page}` : ""}{k.calc ? ` (${t.calc})` : ""}<ExternalLink size={11} aria-hidden /></a>}</span>
                </li>
              ))}
            </ul>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-medium text-accent">{t.innocent}</summary>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-ink-2">{t.why[c.rule]!.map((x) => <li key={x}>{x}</li>)}</ul>
            </details>
          </li>
        ))}
      </ol>
      <Pager locale={locale} page={page} pages={Math.ceil(list.length / PAGE)} onPage={setPage} anchor="det-list" />
      {quiet.length > 0 && <p className="text-sm text-ink-2">{fill(t.quiet, { n: quiet.map((r) => t.rules[r]).join(", ") })}</p>}
      <p className="max-w-3xl text-xs text-ink-2">{t.method} <Link href={localeHref(locale, PATHS.dashboards)} className="text-accent hover:underline">{t.dash}</Link></p>
    </div>
  );
}
