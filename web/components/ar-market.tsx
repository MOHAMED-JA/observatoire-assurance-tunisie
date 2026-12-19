"use client";

import { Box, Download, Smartphone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChartTable } from "./data-table";
import { SourceLink } from "./source-link";
import { Card } from "./ui/card";
import { pageUrl } from "@/lib/analysis";
import { barTop, type ArLayout } from "@/lib/ar-model";
import { fmtNumber, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { fill } from "@/lib/i18n-plus";
import { getRaDict } from "@/lib/i18n-ra";
import { useUrlState } from "@/lib/url-state";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export interface ArYear { annee: number; bars: ArLayout[]; url: string; page: number | null; total: number | null }

export function ArMarket({ locale, years, sourceId }: { locale: Locale; years: ArYear[]; sourceId: string }) {
  const t = getRaDict(locale);
  const d = getDict(locale);
  const list = years.map((y) => y.annee);
  const [year, setYear] = useUrlState<number>("annee", list.at(-1)!, (raw) => (list.includes(Number(raw)) ? Number(raw) : undefined));
  const [ready, setReady] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [canAr, setCanAr] = useState<boolean | null>(null);
  const ref = useRef<HTMLElement>(null);
  const y = years.find((x) => x.annee === year) ?? years.at(-1)!;
  const top = y.bars[0]!;
  const n = (v: number | null, dg = 1) => fmtNumber(v, locale, dg) ?? d.na;
  const src = `${BASE}/modeles/marche-${y.annee}.glb`;

  // la bibliothèque (servie par le site) n'est chargée que sur cette page
  useEffect(() => {
    let alive = true;
    import("@google/model-viewer").then(() => { if (alive) setReady(true); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    const el = ref.current;
    if (!el || !ready) return;
    setLoaded(false);
    const onLoad = () => { setLoaded(true); setCanAr(Boolean((el as unknown as { canActivateAR?: boolean }).canActivateAR)); };
    el.addEventListener("load", onLoad);
    return () => el.removeEventListener("load", onLoad);
  }, [ready, src]);

  return (
    <div className="space-y-5" data-testid="ar-market">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm">
          <span className="text-ink-2">{t.year}</span>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} data-testid="ar-year"
            className="rounded-lg border border-line bg-surface px-3 py-2 text-sm">
            {[...list].reverse().map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <p className="text-sm text-ink-2">{t.total} {y.annee} : <strong className="text-ink tabular-nums">{n(y.total, 0)} MDT</strong></p>
        <a href={src} download className="ms-auto inline-flex items-center gap-1.5 text-sm text-accent hover:underline" data-testid="ar-download">
          <Download size={16} aria-hidden />{t.download}
        </a>
      </div>

      <Card className="relative overflow-hidden p-0">
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_70%,color-mix(in_oklab,var(--accent)_18%,transparent),transparent_70%)]" />
        {ready ? (
          <model-viewer ref={ref} key={src} dir="ltr" src={src} alt={fill(t.alt, { y: y.annee, n: y.bars.length, top: top.nom, p: n(top.part) })}
            ar ar-modes="webxr scene-viewer quick-look" ar-scale="auto" ar-placement="floor" camera-controls="" touch-action="pan-y"
            auto-rotate="" auto-rotate-delay="1500" rotation-per-second="18deg" camera-orbit="0deg 58deg 82%" field-of-view="auto" min-camera-orbit="auto auto 0.3m"
            max-camera-orbit="auto 88deg 2m" shadow-intensity="1" shadow-softness="0.8" exposure="1.05" environment-image="neutral"
            interaction-prompt="none" data-testid="ar-viewer" class="relative block h-[440px] w-full bg-transparent sm:h-[min(70vh,560px)]"
            style={{ "--poster-color": "transparent" } as React.CSSProperties}>
            {y.bars.slice(0, 6).map((b, i) => {
              const [px, py, pz] = barTop(b);
              return (
                <div key={b.key} dir="ltr" slot={`hotspot-${i}`} data-position={`${px}m ${py}m ${pz}m`} data-normal="0m 1m 0m"
                  className="pointer-events-none whitespace-nowrap rounded-full border border-line bg-surface/90 px-2 py-0.5 text-[11px] font-medium text-ink shadow-sm backdrop-blur">
                  {b.nom} · {n(b.part)} %
                </div>
              );
            })}
            <button slot="ar-button" type="button" data-testid="ar-button"
              className="absolute bottom-4 left-1/2 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-ink shadow-lg">
              <Smartphone size={18} aria-hidden />{t.ar}
            </button>
          </model-viewer>
        ) : null}
        {!loaded && (
          <p className="absolute inset-0 grid place-items-center text-sm text-ink-2" data-testid="ar-loading">
            <span className="inline-flex items-center gap-2"><Box size={18} className="motion-safe:animate-spin [animation-duration:3s]" aria-hidden />{t.loading}</span>
          </p>
        )}
        {!ready && <div className="h-[440px] sm:h-[min(70vh,560px)]" />}
      </Card>
      {canAr === false && <p className="rounded-lg border border-line bg-surface-2 px-4 py-3 text-sm" data-testid="ar-no-ar" role="status">{t.noAr}</p>}

      <p className="text-xs text-ink-2">{fill(t.legend, { y: y.annee })}</p>
      <SourceLink locale={locale} sourceId={sourceId} url={pageUrl(y.url, y.page)} page={y.page} />

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-2 font-semibold">{t.how}</h2>
          <ol className="list-decimal space-y-1.5 ps-5 text-sm">{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        </Card>
        <Card className="p-4"><p className="text-sm text-ink-2">{t.devices}</p></Card>
      </div>

      <ChartTable summary={t.table} caption={fill(t.tableCaption, { y: y.annee })} exportLabel={d.exportLabel} filename={`parts-${y.annee}`}
        columns={[{ label: t.rank, numeric: true }, { label: t.company }, { label: t.share, numeric: true }]}
        rows={y.bars.map((b) => [{ raw: b.rang, text: String(b.rang) }, { raw: b.nom, text: b.nom }, { raw: b.part, text: `${n(b.part)} %` }])} />
    </div>
  );
}
