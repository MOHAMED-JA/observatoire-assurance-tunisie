"use client";

import dynamic from "next/dynamic";
import { BadgeCheck, Camera, CircleHelp, ExternalLink, Lock, XCircle } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "./ui/button";
import { Card, CardHeader, CardTitle } from "./ui/card";
import type { Kb } from "@/lib/assistant";
import { posteLabel, ratioLabel } from "@/lib/data-labels";
import { checkText, countVerdicts, factIndex, type Claim, type Extra, type Fact, type Verdict } from "@/lib/factcheck";
import { colon, fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { getPhotoDict } from "@/lib/i18n-photo";
import { fill } from "@/lib/i18n-plus";
import { pageUrl } from "@/lib/analysis";
import { cn } from "@/lib/utils";

// lecture d'une photo : chargée seulement si le visiteur l'ouvre
const PhotoReader = dynamic(() => import("./photo-reader"), { ssr: false });
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const ICON: Record<Verdict, typeof BadgeCheck> = { match: BadgeCheck, differs: XCircle, unknown: CircleHelp };
const TONE: Record<Verdict, string> = { match: "text-good-ink", differs: "text-critical-ink", unknown: "text-ink-2" };
const MARK: Record<Verdict, string> = { match: "border-b-2 border-solid border-good-ink bg-good/15", differs: "border-b-2 border-double border-critical-ink bg-critical/15", unknown: "border-b-2 border-dotted border-ink-2 bg-surface-2" };
let cache: Promise<{ kb: Kb; index: Map<string, Fact[]> }> | null = null;
const loadFacts = () => (cache ??= Promise.all(["assistant.json", "verif.json"].map((f) => fetch(`${BASE}/donnees/${f}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); })))
  .then(([kb, extra]) => ({ kb: kb as Kb, index: factIndex(kb as Kb, extra as Extra) })).catch((e) => { cache = null; throw e; }));

export function FactChecker({ locale, branches }: { locale: SiteLocale; branches: Record<string, string> }) {
  const t = getLab2Dict(locale).factcheck;
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState(false);
  const [data, setData] = useState<Awaited<ReturnType<typeof loadFacts>> | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const [done, setDone] = useState<{ text: string; claims: Claim[]; demo: boolean } | null>(null);
  const out = useRef<HTMLDivElement>(null);
  useEffect(() => { if (done) out.current?.focus({ preventScroll: true }); }, [done]);
  const run = async (s: string, demo: boolean) => {
    if (!s.trim()) return;
    let d = data;
    if (!d) {
      setState("loading");
      try { d = await loadFacts(); setData(d); setState("idle"); } catch { setState("failed"); return; }
    }
    setDone({ text: s, claims: checkText(s.slice(0, 40000), d.kb, d.index, locale === "en"), demo });
  };
  const n = (v: number, dg = 0) => fmtNumber(v, locale, dg)!;
  const names = useMemo(() => new Map((data?.kb.companies ?? []).map((c) => [c.id, c.nom])), [data]);
  const metric = (c: Claim) => {
    if (!c.metric) return "";
    const [k, code] = c.metric.split(":") as [string, string];
    const kb = data!.kb;
    const base = t.metrics[c.metric] ?? (k === "ef" ? posteLabel(code, kb.postes[code], locale) : k === "r" ? ratioLabel(kb.ratios.find((r) => r.code === code), locale) : k === "rate" ? (locale === "ar" ? kb.taux.find((x) => x.code === code)?.ar : kb.taux.find((x) => x.code === code)?.fr) : code) ?? "";
    return `${base}${c.branch && branches[c.branch] ? `, ${branches[c.branch]}` : ""}${c.kind === "growth" ? ` (${t.growth})` : c.kind === "rank" ? ` (${t.rank})` : ""}`;
  };
  const who = (c: Claim) => (c.company !== null ? names.get(c.company) ?? "" : c.metric && !c.metric.startsWith("rate:") ? t.sector : "");
  const value = (f: Fact) => f.m === "rank" ? fill(t.rankOf, { n: f.v }) : f.u === "DT" ? (Math.abs(f.v) >= 1e6 ? `${n(f.v / 1e6, 2)} ${unitM(locale)}` : n(f.v, 3)) : f.u === "%" ? `${n(f.v, 2)}${pctSign(locale)}` : f.u === "DT_HAB" ? `${n(f.v, 0)} ${t.inhabitant}` : n(f.v, f.u === "x" ? 2 : 0);
  const shown = (c: Claim) => (c.kind === "growth" && c.fact && c.prev ? `${signed(c.value - c.gap!)}${pctSign(locale)} (${value(c.prev)} → ${value(c.fact)})` : c.fact ? value(c.fact) : "");
  const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${n(Math.abs(v), 1)}`;
  const gap = (c: Claim) => (c.gap === undefined || c.verdict !== "differs" ? "" : c.kind === "rank" ? "" : c.kind === "growth" || c.fact?.u === "%" ? fill(t.points, { d: signed(c.gap) }) : `${signed(c.gap * 100)}${pctSign(locale)}`);
  const counts = done && countVerdicts(done.claims);
  const pieces = useMemo(() => {
    if (!done) return [];
    const out: { s: string; i?: number }[] = [];
    let at = 0;
    done.claims.forEach((c, i) => { if (c.start < at) return; out.push({ s: done.text.slice(at, c.start) }, { s: done.text.slice(c.start, c.end), i }); at = c.end; });
    out.push({ s: done.text.slice(at) });
    return out;
  }, [done]);
  return (
    <div className="space-y-6" data-testid="factcheck">
      <Card>
        <label htmlFor="fc-text" className="text-sm font-medium">{t.label}</label>
        <textarea id="fc-text" dir="auto" rows={7} maxLength={40000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t.placeholder} data-testid="fc-text"
          className="mt-2 w-full rounded-xl border border-line bg-surface p-3 text-base leading-relaxed text-ink placeholder:text-ink-2 hover:border-accent focus-visible:border-accent" />
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button onClick={() => run(text, text === t.sampleText)} disabled={!text.trim() || state === "loading"} data-testid="fc-run" className="h-10 px-4"><BadgeCheck size={16} aria-hidden />{t.check}</Button>
          <Button variant="outline" className="h-10" onClick={() => { setText(t.sampleText); void run(t.sampleText, true); }} data-testid="fc-sample">{t.sample}</Button>
          <Button variant="outline" className="h-10" aria-expanded={photo} onClick={() => setPhoto(!photo)} data-testid="photo-open"><Camera size={16} aria-hidden />{getPhotoDict(locale).open}</Button>
          {(text || done) && <Button variant="ghost" className="h-10" onClick={() => { setText(""); setDone(null); }}>{t.clear}</Button>}
        </div>
        {photo && <PhotoReader locale={locale} check={t.check} onText={(s) => { setText(s); setDone(null); }} />}
        <p className="mt-3 flex items-start gap-1.5 text-xs text-ink-2"><Lock size={13} aria-hidden className="mt-0.5 shrink-0" />{t.privacy}</p>
        <p role="status" className="text-sm">{state === "loading" ? t.loading : state === "failed" ? t.failed : ""}</p>
      </Card>
      {done && data && (
        <div ref={out} tabIndex={-1} className="space-y-6 outline-none">
          <p className="text-lg font-medium" role="status" data-testid="fc-summary">{done.claims.length ? fill(t.summary, { n: done.claims.length, a: counts!.match, b: counts!.differs, c: counts!.unknown }) : t.empty}</p>
          {done.claims.length > 0 && (
            <>
              <Card>
                <CardHeader><CardTitle>{t.marked}</CardTitle></CardHeader>
                {done.demo && <p className="mb-2 text-xs text-ink-2">{t.demo}</p>}
                <p dir="auto" className="whitespace-pre-wrap leading-loose" data-testid="fc-marked">
                  {pieces.map((p, k) => p.i === undefined ? <span key={k}>{p.s}</span> : <a key={k} href={`#fc-${p.i}`} title={t.verdict[done.claims[p.i]!.verdict]} className={cn("rounded-t px-0.5 text-ink", MARK[done.claims[p.i]!.verdict])}>{p.s}<span className="sr-only"> ({t.verdict[done.claims[p.i]!.verdict]})</span></a>)}
                </p>
                <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">{(["match", "differs", "unknown"] as const).map((v) => { const I = ICON[v]; return <span key={v} className={cn("inline-flex items-center gap-1", TONE[v])}><I size={14} aria-hidden />{t.verdict[v]}</span>; })}</p>
              </Card>
              <section>
                <h2 className="mb-3 font-display text-lg font-semibold">{t.details}</h2>
                <ol className="grid gap-3 md:grid-cols-2">
                  {done.claims.map((c, i) => {
                    const I = ICON[c.verdict], g = gap(c);
                    return (
                      <li key={i} id={`fc-${i}`} data-testid="fc-claim" data-verdict={c.verdict} className="scroll-mt-24 rounded-2xl border border-line bg-surface p-4 text-sm shadow-panel">
                        <p className={cn("flex items-center gap-1.5 font-semibold", TONE[c.verdict])}><I size={17} aria-hidden />{t.verdict[c.verdict]}</p>
                        <p className="mt-2 text-lg font-semibold text-ink"><bdi>{c.raw}</bdi></p>
                        <p className="text-ink-2">{[who(c), metric(c), c.fact && fill(t.forYear, { y: c.fact.y })].filter(Boolean).join(" · ")}</p>
                        {c.fact && <p className="mt-2">{t.published}{colon(locale)} <strong className="tabular"><bdi>{shown(c)}</bdi></strong>{g && <span className="text-ink-2"> · {t.gap}{colon(locale)} <bdi>{g}</bdi></span>}</p>}
                        {c.verdict === "unknown" && c.why && <p className="mt-2">{t.why[c.why]}</p>}
                        {c.fact && c.year === null && <p className="mt-1 text-xs text-ink-2">{fill(c.verdict === "match" ? t.older : t.latest, { y: c.fact.y })}</p>}
                        {c.assumed && c.fact && <p className="mt-1 text-xs text-ink-2">{t.assumed}</p>}
                        {c.fact?.calc && c.metric?.startsWith("r:") && <p className="mt-1 text-xs text-ink-2">{t.calc}</p>}
                        {c.fact?.url && <a href={pageUrl(c.fact.url, c.fact.page ?? null)} target="_blank" rel="noopener" className="mt-2 inline-flex items-center gap-1 text-xs text-accent hover:underline">{t.source}{colon(locale)} {c.fact.src}, {c.fact.y}{c.fact.page ? ` (p. ${c.fact.page})` : ""}<ExternalLink size={12} aria-hidden /></a>}
                      </li>
                    );
                  })}
                </ol>
              </section>
            </>
          )}
        </div>
      )}
      <p className="max-w-3xl text-xs text-ink-2">{t.rules}</p>
    </div>
  );
}
