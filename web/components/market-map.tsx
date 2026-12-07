import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { CompanyLogo } from "./company-logo";
import { fmtNumber, toNumber, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { squarify, type Rect } from "@/lib/treemap";
import type { Company, ConcentrationYear } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Carte du marché : une tuile par société d'assurance directe, d'aire proportionnelle à sa part des primes
 *  nettes publiées par la CGA. Deux pavages (large et portrait) pour garder des tuiles lisibles sur mobile. */
export function MarketMap({ locale, year, companies }: { locale: Locale; year: ConcentrationYear; companies: Company[] }) {
  const d = getDict(locale);
  const byId = new Map(companies.map((c) => [c.id, c]));
  const parts = [...year.parts].sort((a, b) => (toNumber(b.part_pct) ?? 0) - (toNumber(a.part_pct) ?? 0));
  const values = parts.map((p) => toNumber(p.part_pct) ?? 0);
  const max = Math.max(...values, 1);
  const wide = squarify(values, 160, 80);

  const tiles = (rects: Rect[], W: number, H: number, variant: "wide") => parts.map((p, i) => {
    const c = byId.get(p.company_id);
    const r = rects[i]!;
    const share = fmtNumber(p.part_pct, locale, 1);
    const fw = r.w / W;
    const fh = r.h / H;
    // ce qui tient dans la tuile : logo + nom + part, nom + part, ou rien (lien accessible quand même)
    const big = fw > 0.12 && fh > 0.3;
    const mid = fw > 0.085 && fh > 0.14;
    const nom = c?.nom ?? String(p.company_id);
    const court = c?.cle ?? nom;
    // intensité selon la part : du bleu nuit (petites parts) au bleu Sidi Bou Saïd (grandes parts)
    const mix = Math.round(12 + ((values[i] ?? 0) / max) * 52);
    return (
      <Link key={`${variant}-${p.company_id}`} href={`/${locale}/compagnies/${p.company_id}/`}
        title={`${nom} — ${share} %`}
        className="tile-in group absolute p-[2px] outline-none" style={{
          left: `${(r.x / W) * 100}%`, top: `${(r.y / H) * 100}%`, width: `${(r.w / W) * 100}%`, height: `${(r.h / H) * 100}%`,
          ["--i" as string]: i,
        }}>
        <span className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[10px] p-2 text-white ring-1 ring-white/10 transition-[transform,filter] duration-300 group-hover:brightness-125 group-focus-visible:ring-2 group-focus-visible:ring-white sm:p-3"
          style={{ background: `color-mix(in oklab, #3c7bff ${mix}%, #10224d)` }}>
          {big && c && <span aria-hidden className="self-start"><CompanyLogo nom={nom} cle={c.cle} logo={c.logo} size="sm" /></span>}
          <span className="sr-only">{t(d.ui.mapTile, { nom, part: share ?? d.na, y: year.annee })}</span>
          <span aria-hidden className={cn("min-w-0", !mid && "hidden")}>
            <span className={cn("block truncate font-medium leading-tight", big ? "text-sm" : "text-[11px]")}>{court}</span>
            <span className={cn("tabular block font-display leading-none", big ? "mt-1 text-xl sm:text-2xl" : "text-xs")}>
              {share}<span className="text-[0.6em] opacity-70"> %</span>
            </span>
          </span>
        </span>
      </Link>
    );
  });

  // Téléphone : classement lisible (nom complet, part, barre proportionnelle) au lieu d'un pavage trop serré.
  const row = (p: (typeof parts)[number], i: number) => {
    const c = byId.get(p.company_id);
    const nom = c?.nom ?? String(p.company_id);
    const share = fmtNumber(p.part_pct, locale, 1);
    return (
      <li key={p.company_id}>
        <Link href={`/${locale}/compagnies/${p.company_id}/`}
          className="group grid grid-cols-[1.25rem_auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-xl px-2 py-2.5 outline-none transition-colors hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-white">
          <span className="sr-only">{t(d.ui.mapTile, { nom, part: share ?? d.na, y: year.annee })}</span>
          <span aria-hidden className="tabular text-xs text-night-ink-2">{i + 1}</span>
          <span aria-hidden>{c && <CompanyLogo nom={nom} cle={c.cle} logo={c.logo} size="sm" />}</span>
          <span aria-hidden className="min-w-0 text-sm font-medium leading-snug text-white [overflow-wrap:anywhere]">{nom}</span>
          <span aria-hidden className="tabular text-end font-display text-base leading-none text-white">
            {share}<span className="text-[0.65em] text-night-ink-2"> %</span>
          </span>
          <span aria-hidden className="col-span-2 col-start-3 h-1.5 overflow-hidden rounded-full bg-white/10">
            <span className="block h-full rounded-full bg-gradient-to-r from-[#3c7bff] to-[#7fa6ff]"
              style={{ width: `${Math.max(2, ((values[i] ?? 0) / max) * 100)}%` }} />
          </span>
        </Link>
      </li>
    );
  };
  const TOP = 10;

  return (
    <div data-testid="market-map">
      <div className="relative hidden aspect-[2/1] w-full md:block" dir="ltr">{tiles(wide, 160, 80, "wide")}</div>
      <div className="md:hidden" data-testid="market-list">
        <ol className="-mx-2 space-y-0.5">{parts.slice(0, TOP).map(row)}</ol>
        {parts.length > TOP && (
          <details className="group -mx-2 mt-1">
            <summary className="flex cursor-pointer list-none items-center justify-center gap-1.5 rounded-xl px-2 py-3 text-sm font-medium text-white hover:bg-white/5 [&::-webkit-details-marker]:hidden">
              {t(d.ui.mapMore, { n: parts.length - TOP })}
              <ChevronDown size={16} aria-hidden className="transition-transform group-open:rotate-180" />
            </summary>
            <ol start={TOP + 1} className="space-y-0.5">{parts.slice(TOP).map((p, j) => row(p, TOP + j))}</ol>
          </details>
        )}
      </div>
    </div>
  );
}
