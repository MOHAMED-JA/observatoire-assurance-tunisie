import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { FileText } from "lucide-react";
import { NoteChoix } from "@/components/note-reunion";
import { BRANCHES } from "@/lib/branches";
import { PageTitle } from "@/components/page-title";
import { PrintButton } from "@/components/print-button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { getAnalysis, getChanges, getCompanies, getMarket, getMeta, getNews, getRates } from "@/lib/data";
import { pctSign, fmtDate, fmtDateTime, fmtNumber, toNumber, type Locale } from "@/lib/format";
import { sectorHealth } from "@/lib/health";
import { getDict } from "@/lib/i18n";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { getLot2Dict } from "@/lib/i18n-lot2";
import { rateLabel, textLang } from "@/lib/data-labels";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const ARCHIVE_DIR = join(process.cwd(), "public", "rapports-mensuels");

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "report", getLot2Dict(locale).report.title);
}

/** Rapports PDF archivés (produits le 1er de chaque mois par le workflow « Rapport mensuel »), du plus récent au plus ancien. */
function archives(locale: Locale): { mois: string; href: string }[] {
  if (!existsSync(ARCHIVE_DIR)) return [];
  return readdirSync(ARCHIVE_DIR).map((f) => /^rapport-(\d{4}-\d{2})-(fr|ar|en)\.pdf$/.exec(f)).filter((m): m is RegExpExecArray => !!m && m[2] === locale)
    .map((m) => ({ mois: m[1]!, href: `${BASE}/rapports-mensuels/${m[0]}` })).sort((a, b) => b.mois.localeCompare(a.mois));
}

export default async function MonthlyReportPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const t = getLot2Dict(locale).report;
  const types = getPlusDict(locale).updates.type;
  const meta = getMeta();
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const sec = getMarket().secteur;
  const parts = sec?.parts ?? [];
  const last = parts.at(-1), prev = parts.find((p) => p.annee === (last?.annee ?? 0) - 1);
  const tot = toNumber(last?.total_dt ?? null), totPrev = toNumber(prev?.total_dt ?? null);
  const growth = tot !== null && totPrev ? (tot / totPrev - 1) * 100 : null;
  const pen = sec?.penetration.at(-1);
  const health = sectorHealth(getAnalysis().marche).filter((h) => h.indice !== null).at(-1);
  const rates = getRates();
  const rate = (code: string) => rates[code]?.derniere;
  const news = getNews().slice(0, 8);
  const changes = getChanges().evenements.slice(0, 8);
  const top = last ? [...last.societes].sort((a, b) => (toNumber(b.primes_dt) ?? 0) - (toNumber(a.primes_dt) ?? 0)).slice(0, 5) : [];
  const list = archives(locale);
  const kpi = (label: string, value: string, note?: string) => (
    <div className="rounded-2xl border border-line bg-surface p-3">
      <p className="text-xs text-ink-2">{label}</p>
      <p className="font-display text-xl font-semibold tabular">{value}</p>
      {note && <p className="text-xs text-ink-2">{note}</p>}
    </div>
  );
  return (
    <>
      <div className="no-print"><PageTitle locale={locale} title={t.title} intro={t.intro} /></div>
      <Card className="no-print mb-6">
        <CardHeader><CardTitle>{t.archive}</CardTitle></CardHeader>
        {list.length === 0 ? <p className="text-sm text-ink-2" data-testid="report-none">{t.none}</p> : (
          <ul className="space-y-1 text-sm" data-testid="report-archive">
            {list.map((a) => (
              <li key={a.mois}><a href={a.href} className="inline-flex items-center gap-1.5 text-accent hover:underline"><FileText size={14} aria-hidden />{a.mois}</a></li>
            ))}
          </ul>
        )}
      </Card>
      <div className="no-print mb-6">
        <NoteChoix locale={locale} compagnies={getCompanies().map((c): [string, string] => [String(c.id), c.nom]).sort((a, b) => a[1].localeCompare(b[1], "fr"))}
          branches={BRANCHES.map((b) => [b, (getPlusDict(locale).branches.labels as Record<string, string>)[b] ?? b])} />
      </div>
      <article className="space-y-6" data-testid="report">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">{fill(t.heading, { d: fmtDate(meta.genere_le, locale) ?? "" })}</h2>
          <PrintButton label={t.print} />
        </div>
        <section>
          <h3 className="mb-2 font-display text-base font-semibold">{t.sections.market}</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {kpi(fill(t.kpi.primes, { y: last?.annee ?? "" }), tot === null ? d.na : `${fmtNumber(tot / 1e6, locale, 1)} ${d.unitMDT}`,
              growth === null ? undefined : `${growth > 0 ? "+" : ""}${fmtNumber(growth, locale, 1)}${pctSign(locale)} / ${prev?.annee}`)}
            {kpi(fill(t.kpi.pen, { y: pen?.annee ?? "" }), pen ? `${fmtNumber(toNumber(pen.valeur), locale, 2)}${pctSign(locale)}` : d.na)}
            {kpi(fill(t.kpi.hhi, { y: last?.annee ?? "" }), last ? fmtNumber(toNumber(last.hhi), locale, 0)! : d.na, last ? `CR3 ${fmtNumber(toNumber(last.cr3_pct), locale, 1)}${pctSign(locale)}` : undefined)}
          </div>
          {top.length > 0 && (
            <ol className="mt-3 list-decimal space-y-0.5 ps-5 text-sm">
              {top.map((s) => <li key={s.cle}>{(s.company_id !== null ? names.get(s.company_id) : null) ?? s.libelle} — {fmtNumber((toNumber(s.primes_dt) ?? 0) / 1e6, locale, 1)} {d.unitMDT} ({fmtNumber(toNumber(s.part_pct), locale, 1)}{pctSign(locale)})</li>)}
            </ol>
          )}
        </section>
        <section>
          <h3 className="mb-2 font-display text-base font-semibold">{t.sections.health}</h3>
          <p className="text-sm">{health ? fill(t.kpi.health, { y: health.annee, v: fmtNumber(health.indice, locale, 0) ?? "" }) : d.na}</p>
        </section>
        <section>
          <h3 className="mb-2 font-display text-base font-semibold">{t.sections.rates}</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {(["TAUX_DIRECTEUR", "TMM", "IPC_GLISSEMENT"] as const).map((c) => {
              const r = rate(c);
              return <div key={c}>{kpi(rateLabel(c, rates[c], locale), r ? `${fmtNumber(toNumber(r.valeur), locale, 2)}${pctSign(locale)}` : d.na, r ? fmtDate(r.date, locale) ?? undefined : undefined)}</div>;
            })}
          </div>
        </section>
        <section>
          <h3 className="mb-2 font-display text-base font-semibold">{t.sections.news}</h3>
          <ul className="space-y-1 text-sm">
            {news.map((n) => <li key={n.url}><a href={n.url} className="hover:underline" lang={textLang(n.titre)}>{n.titre}</a>{n.date ? ` — ${fmtDate(n.date, locale)}` : ""}</li>)}
          </ul>
        </section>
        <section>
          <h3 className="mb-2 font-display text-base font-semibold">{t.sections.updates}</h3>
          <ul className="space-y-1 text-sm">
            {changes.map((c, i) => (
              <li key={`${c.url}-${i}`}>
                <a href={c.url} className="hover:underline">{(c.company_id !== null ? names.get(c.company_id) : null) ?? c.source_id} — {types[c.type] ?? c.type} {c.annee ?? ""}{c.trimestre ? ` ${locale === "en" ? "Q" : "T"}${c.trimestre}` : ""}</a>
                {c.date ? ` (${fmtDate(c.date, locale)})` : ""}
              </li>
            ))}
          </ul>
        </section>
        <p className="text-xs text-ink-2">{fill(t.generated, { d: fmtDateTime(meta.genere_le, locale) ?? "" })}</p>
      </article>
    </>
  );
}
