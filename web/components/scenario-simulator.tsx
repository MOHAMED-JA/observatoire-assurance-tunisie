"use client";

import { RotateCcw } from "lucide-react";
import { DataTable, type Cell, type Column } from "./data-table";
import { colon, pctSign, fmtNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getLot2Dict } from "@/lib/i18n-lot2";
import { measures, simulate, type SimBase, type SimHyp } from "@/lib/simulator";
import { useUrlState } from "@/lib/url-state";

type Key = keyof SimHyp;
const RANGES: Record<Key, [number, number, number]> = {
  croissance: [-20, 30, 0.5], inflation: [0, 25, 0.5], choc: [-20, 40, 1], tmm: [-5, 5, 0.25], repercussion: [0, 100, 5], frais: [-20, 30, 0.5],
};
const num = (r: string) => (/^-?\d+(\.\d+)?$/.test(r) ? Number(r) : undefined);

export function ScenarioSimulator({ locale, base, defaults, ipcDate }: { locale: Locale; base: SimBase; defaults: SimHyp; ipcDate: string }) {
  const d = getDict(locale);
  const t = getLot2Dict(locale).sim;
  const hooks = {
    croissance: useUrlState("croissance", defaults.croissance, num),
    inflation: useUrlState("inflation", defaults.inflation, num),
    choc: useUrlState("choc", defaults.choc, num),
    tmm: useUrlState("tmm", defaults.tmm, num),
    repercussion: useUrlState("repercussion", defaults.repercussion, num),
    frais: useUrlState("frais", defaults.frais, num),
  };
  const hyp = Object.fromEntries(Object.entries(hooks).map(([k, [v]]) => [k, v])) as unknown as SimHyp;
  const b = measures(base);
  const s = simulate(base, hyp);
  const labels: Record<Key, string> = { croissance: t.growth, inflation: t.inflation, choc: t.lossShock, tmm: t.tmm, repercussion: t.passThrough, frais: t.expenses };
  const mdt = (v: number) => fmtNumber(v / 1e6, locale, 1)!;
  const pct = (v: number) => `${fmtNumber(v * 100, locale, 1)}${pctSign(locale)}`;
  const signedPts = (v: number) => `${v > 0 ? "+" : ""}${fmtNumber(v * 100, locale, 1)} pt`;
  const signedMdt = (v: number) => `${v > 0 ? "+" : ""}${fmtNumber(v / 1e6, locale, 1)}`;
  const lines: { k: keyof typeof t.items; kind: "mdt" | "pct" }[] = [
    { k: "pa", kind: "mdt" }, { k: "cs", kind: "mdt" }, { k: "fg", kind: "mdt" }, { k: "sp", kind: "pct" }, { k: "combine", kind: "pct" },
    { k: "rendement", kind: "pct" }, { k: "rplac", kind: "mdt" }, { k: "res", kind: "mdt" },
  ];
  const cols: Column[] = [{ label: t.col.item }, { label: fill(t.col.base, { y: base.annee }), numeric: true },
    { label: fill(t.col.sim, { y: base.annee + 1 }), numeric: true }, { label: t.col.delta, numeric: true }];
  const rows: Cell[][] = lines.map(({ k, kind }) => {
    const bv = b[k as keyof typeof b], sv = s[k as keyof typeof s];
    const unitLabel = kind === "mdt" ? ` (${d.unitMDT})` : "";
    return [
      { text: `${t.items[k]}${unitLabel}`, raw: t.items[k] },
      { text: kind === "mdt" ? mdt(bv) : pct(bv), raw: kind === "mdt" ? bv / 1e6 : bv * 100 },
      { text: kind === "mdt" ? mdt(sv) : pct(sv), raw: kind === "mdt" ? sv / 1e6 : sv * 100 },
      { text: kind === "mdt" ? signedMdt(sv - bv) : signedPts(sv - bv), raw: kind === "mdt" ? (sv - bv) / 1e6 : (sv - bv) * 100 },
    ];
  });
  const reset = () => (Object.keys(hooks) as Key[]).forEach((k) => hooks[k][1](defaults[k]));
  return (
    <div className="space-y-6">
      <p className="rounded-xl border border-line bg-surface-2 px-3 py-2 text-xs text-ink-2" data-testid="sim-warning">{t.warning}</p>
      <p className="text-sm">{fill(t.base, { y: base.annee, n: base.societes })}</p>
      <div className="grid gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <fieldset className="space-y-4 rounded-2xl border border-line bg-surface p-4">
          <legend className="px-1 text-sm font-medium">{t.hyp}</legend>
          {(Object.keys(RANGES) as Key[]).map((k) => {
            const [min, max, step] = RANGES[k];
            const unit = k === "tmm" ? " pt" : " %";
            const v = hyp[k];
            return (
              <label key={k} className="block text-sm">
                <span className="flex items-center justify-between gap-2">
                  <span>{labels[k]}</span>
                  <span className="tabular text-xs font-medium">{v > 0 && k !== "repercussion" ? "+" : ""}{fmtNumber(v, locale, 2)}{unit}</span>
                </span>
                <input type="range" min={min} max={max} step={step} value={v} data-testid={`sim-${k}`}
                  onChange={(e) => hooks[k][1](Number(e.target.value))} className="mt-1 w-full accent-[var(--accent)]"
                  aria-valuetext={`${fmtNumber(v, locale, 2)}${unit}`} />
              </label>
            );
          })}
          <button type="button" onClick={reset} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 text-sm hover:border-accent cursor-pointer">
            <RotateCcw size={14} aria-hidden />{t.reset}
          </button>
          <p className="text-xs text-ink-2">{fill(t.defaults, { d: ipcDate })}</p>
        </fieldset>
        <div className="min-w-0">
          <h2 className="mb-3 font-display text-lg font-semibold">{t.results}</h2>
          <div className="mb-4 grid gap-3 sm:grid-cols-3" data-testid="sim-kpis">
            {(["combine", "sp", "res"] as const).map((k) => (
              <div key={k} className="rounded-2xl border border-line bg-surface p-3">
                <p className="text-xs text-ink-2">{t.items[k]}</p>
                <p className="font-display text-2xl font-semibold tabular">{k === "res" ? `${mdt(s[k])} ${d.unitMDT}` : pct(s[k])}</p>
                <p className="text-xs text-ink-2 tabular">{fill(t.col.base, { y: base.annee })}{colon(locale)} {k === "res" ? mdt(b[k]) : pct(b[k])}</p>
              </div>
            ))}
          </div>
          <DataTable columns={cols} rows={rows} filename="simulation" caption={t.results} exportLabel={d.exportLabel} />
          <section className="mt-6 text-sm" data-testid="sim-formulas">
            <h3 className="mb-2 font-display text-base font-semibold">{t.formulas}</h3>
            <ul className="list-disc space-y-1 ps-5">{t.f.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        </div>
      </div>
    </div>
  );
}
