import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { CompanyLogo } from "./company-logo";
import { fmtNumber, toNumber, type SiteLocale, pctSign } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { squarify, type Rect } from "@/lib/treemap";
import type { Company, ConcentrationYear } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Carte du marché : une tuile par société d'assurance directe, d'aire proportionnelle à sa part des primes
 *  nettes publiées par la CGA. Deux pavages (large et portrait) pour garder des tuiles lisibles sur mobile. */
export function MarketMap({ locale, year, companies }: { locale: SiteLocale; year: ConcentrationYear; companies: Company[] }) {
  const d = getDict(locale);
  const byId = new Map(companies.map((c) => [c.id, c]));
  const parts = [...year.parts].sort((a, b) => (toNumber(b.part_pct) ?? 0) - (toNumber(a.part_pct) ?? 0));
  const values = parts.map((p) => toNumber(p.part_pct) ?? 0);
  const max = Math.max(...values, 1);
  // En dessous de 2 % la tuile serait trop petite pour être lue : ces sociétés sont regroupées dans une tuile
  // « Autres » et nommées une à une sous la carte.
  const SMALL = 2;
  let shown = parts.filter((_, i) => (values[i] ?? 0) >= SMALL).length;
  if (parts.length - shown === 1) shown = parts.length; // regrouper une seule société n'a pas de sens
  const small = parts.slice(shown);
  const smallTotal = values.slice(shown).reduce((a, b) => a + b, 0);
  const wide = small.length ? squarify([...values.slice(0, shown), smallTotal], 160, 80, shown) : squarify(values, 160, 80);

  const tiles = (rects: Rect[], W: number, H: number, variant: "wide") => parts.slice(0, shown).map((p, i) => {
    const c = byId.get(p.company_id);
    const r = rects[i]!;
    const share = fmtNumber(p.part_pct, locale, 1);
    const fw = r.w / W;
    const fh = r.h / H;
    // ce qui tient dans la tuile : logo + nom + part, nom + part, ou rien (lien accessible quand même)
    const big = fw > 0.1 && fh > 0.34;
    const mid = fw > 0.06 && fh > 0.12;
    // tuile basse : nom et part sur une seule ligne pour que la part ne soit pas coupée
    const flat = mid && !big && fh < 0.15;
    // tuile moyenne assez haute : logo en haut ; sinon logo sur la ligne de la part (le nom reste dans le titre
    // et le texte lu par les lecteurs d'écran, et s'affiche à côté quand la tuile est assez large)
    const logoTop = mid && !big && !flat && fh > 0.2;
    const inline = mid && !big && !logoTop;
    // carte d'au moins ~700 px de large : logo (36) + part (40) + marges (28) + ~7 px par lettre du nom
    const inlineName = inline && fw * 700 >= 104 + 7 * (c?.cle ?? String(p.company_id)).length;
    const nom = c?.nom ?? String(p.company_id);
    const court = c?.cle ?? nom;
    // intensité selon la part : du bleu nuit (petites parts) au bleu Sidi Bou Saïd (grandes parts)
    const mix = Math.round(12 + ((values[i] ?? 0) / max) * 52);
    return (
      <Link key={`${variant}-${p.company_id}`} href={`/${locale}/compagnies/${p.company_id}/`}
        title={`${nom} — ${share}${pctSign(locale)}`}
        className="tile-in group absolute p-[2px] outline-none" style={{
          left: `${(r.x / W) * 100}%`, top: `${(r.y / H) * 100}%`, width: `${(r.w / W) * 100}%`, height: `${(r.h / H) * 100}%`,
          ["--i" as string]: i,
        }}>
        <span className={cn("relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[10px] p-2 text-white ring-1 ring-white/10 transition-[transform,filter] duration-300 group-hover:brightness-125 group-focus-visible:ring-2 group-focus-visible:ring-white", flat ? "justify-center" : inline ? "justify-end" : "sm:p-3")}
          style={{ background: `color-mix(in oklab, #3c7bff ${mix}%, #10224d)` }}>
          {c && (big || logoTop) && (
            <span aria-hidden className="self-start"><CompanyLogo nom={nom} cle={c.cle} logo={c.logo} size={big ? "sm" : "xs"} /></span>
          )}
          <span className="sr-only">{t(d.ui.mapTile, { nom, part: share ?? d.na, y: year.annee })}</span>
          <span aria-hidden className={cn("min-w-0", !mid && "hidden", inline && "flex items-center gap-1.5")}>
            {inline && c && <CompanyLogo nom={nom} cle={c.cle} logo={c.logo} size="xs" />}
            {(!inline || inlineName) && <span className={cn("block min-w-0 truncate font-medium leading-tight", big ? "text-sm" : "text-[11px] sm:text-xs")}>{court}</span>}
            <span className={cn("tabular block whitespace-nowrap font-display leading-none", big ? "mt-1 text-xl sm:text-2xl" : inline ? "shrink-0 text-sm" : "mt-0.5 text-sm")}>
              {share}<span className="text-[0.6em] opacity-70">{pctSign(locale)}</span>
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
            {share}<span className="text-[0.65em] text-night-ink-2">{pctSign(locale)}</span>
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
      <div className="relative hidden aspect-[2/1] w-full md:block" dir="ltr">
        {tiles(wide, 160, 80, "wide")}
        {small.length > 0 && (() => {
          const r = wide[shown]!;
          return (
            <a href="#autres-societes" className="tile-in group absolute p-[2px] outline-none" title={t(d.ui.mapOthers, { n: small.length })}
              style={{ left: `${(r.x / 160) * 100}%`, top: `${(r.y / 80) * 100}%`, width: `${(r.w / 160) * 100}%`, height: `${(r.h / 80) * 100}%`, ["--i" as string]: shown }}>
              <span className="flex h-full w-full flex-col justify-end overflow-hidden rounded-[10px] border border-dashed border-white/30 bg-white/5 p-2 text-white transition-colors group-hover:bg-white/10 group-focus-visible:ring-2 group-focus-visible:ring-white">
                <span className="block truncate text-[11px] font-medium leading-tight sm:text-xs">{t(d.ui.mapOthersShort, { n: small.length })}</span>
                <span className="tabular mt-0.5 block whitespace-nowrap font-display text-sm leading-none">
                  {fmtNumber(smallTotal, locale, 1)}<span className="text-[0.6em] opacity-70">{pctSign(locale)}</span>
                </span>
              </span>
            </a>
          );
        })()}
      </div>
      {small.length > 0 && (
        <div id="autres-societes" className="mt-3 hidden scroll-mt-28 md:block" data-testid="market-others">
          <p className="mb-2 text-xs text-night-ink-2">{t(d.ui.mapOthersList, { n: small.length, s: fmtNumber(SMALL, locale, 0) ?? "2" })}</p>
          <ul className="flex flex-wrap gap-2">
            {small.map((p) => {
              const c = byId.get(p.company_id);
              const nom = c?.nom ?? String(p.company_id);
              const share = fmtNumber(p.part_pct, locale, 1);
              return (
                <li key={p.company_id}>
                  <Link href={`/${locale}/compagnies/${p.company_id}/`}
                    className="inline-flex items-center gap-2 rounded-full bg-white/10 py-1 ps-1 pe-3 text-xs text-white outline-none transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white">
                    {c && <CompanyLogo nom={nom} cle={c.cle} logo={c.logo} size="sm" />}
                    <span className="font-medium">{nom}</span>
                    <span className="tabular font-display">{share}{pctSign(locale)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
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
