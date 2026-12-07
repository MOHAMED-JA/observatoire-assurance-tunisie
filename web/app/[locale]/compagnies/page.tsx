import type { Metadata } from "next";
import { DataTable, type Cell } from "@/components/data-table";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card } from "@/components/ui/card";
import { getActivity, getCompanies, getMarket } from "@/lib/data";
import { fmtDate, fmtNumber, fmtPeriod, toNumber, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).companiesPage.title };
}

export default async function CompaniesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const activity = getActivity();
  const market = getMarket();
  const conc = market.concentration.annees.at(-1);
  // Primes nettes par société (CGA) : lues dans le tableau des parts de marché (assurance directe).
  const shareOf = new Map((conc?.parts ?? []).map((p) => [p.company_id, p]));
  const companies = [...getCompanies()].sort((a, b) =>
    (toNumber(shareOf.get(b.id)?.valeur_mdt) ?? -1) - (toNumber(shareOf.get(a.id)?.valeur_mdt) ?? -1) || a.nom.localeCompare(b.nom));
  const columns = [
    { label: d.company }, { label: d.companiesPage.type },
    { label: `${t(d.companiesPage.primes2025, { y: conc?.annee ?? "" })} (${d.unitMDT})`, numeric: true },
    { label: `${d.share} (%)`, numeric: true },
    { label: d.companiesPage.lastQuarter }, { label: d.companiesPage.listed },
  ];
  const listedAt = companies.find((c) => c.cotee_verifiee_le);
  const rows: Cell[][] = companies.map((c) => {
    const s = shareOf.get(c.id);
    const q = activity.societes[String(c.id)]?.dernier_trimestre;
    const type = c.type ? d.companiesPage.types[c.type] ?? c.type : d.na;
    return [
      { raw: c.nom, text: c.nom, href: `/${locale}/compagnies/${c.id}/`, internal: true },
      { raw: type, text: type },
      { raw: toNumber(s?.valeur_mdt), text: fmtNumber(s?.valeur_mdt, locale, 1) ?? (c.type === "reassurance" ? "—" : d.na) },
      { raw: toNumber(s?.part_pct), text: fmtNumber(s?.part_pct, locale, 2) ?? "—" },
      { raw: q ?? null, text: q ? fmtPeriod(q, locale) : d.companiesPage.noQuarterly },
      { raw: c.cotee === null ? null : c.cotee ? 1 : 0, text: c.cotee === null ? d.companiesPage.listedUnknown : c.cotee ? "✓" : "—" },
    ];
  });
  return (
    <>
      <PageTitle title={d.companiesPage.title} intro={d.companiesPage.intro} />
      <Card>
        <DataTable columns={columns} rows={rows} filename="compagnies" caption={d.companiesPage.title} exportLabel={d.exportLabel} />
        <SourceNote locale={locale} sourceId="cga_stats" url={market.concentration.url_document} collected={market.concentration.date_collecte} />
        {listedAt && (
          <p className="mt-1 text-xs text-ink-2">
            <a href={listedAt.cotee_url ?? undefined} target="_blank" rel="noopener" className="hover:underline">
              {t(d.companiesPage.listedSource, { date: fmtDate(listedAt.cotee_verifiee_le, locale) ?? "" })}
            </a>
          </p>
        )}
      </Card>
    </>
  );
}
