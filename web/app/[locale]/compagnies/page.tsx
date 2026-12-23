import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { CompanyLogo } from "@/components/company-logo";
import { DataTable, type Cell } from "@/components/data-table";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card } from "@/components/ui/card";
import { getActivity, getCompanies, getMarket } from "@/lib/data";
import { fmtDate, fmtNumber, fmtPeriod, toNumber, type SiteLocale, pctSign } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "companies", getDict(locale).companiesPage.title);
}

export default async function CompaniesPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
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
  // Réassureurs : absents des parts de marché de l'assurance directe (CGA) ; on indique leurs primes acceptées
  // publiées au CMF pour le même exercice, avec un lien vers leur fiche.
  const reinsurers = companies.filter((c) => c.type === "reassurance" && !shareOf.has(c.id)).map((c) => {
    const serie = activity.societes[String(c.id)]?.indicateurs["primes_emises.total"] ?? [];
    const v = serie.find(([p]) => p === String(conc?.annee));
    return { c, mdt: v ? Number(v[1]) / 1000 : null };
  });
  const rows: Cell[][] = companies.map((c) => {
    const s = shareOf.get(c.id);
    const q = activity.societes[String(c.id)]?.dernier_trimestre;
    const type = c.type ? d.companiesPage.types[c.type] ?? c.type : d.na;
    return [
      { raw: c.nom, text: c.nom, href: `/${locale}/compagnies/${c.id}/`, internal: true },
      { raw: type, text: type },
      { raw: toNumber(s?.valeur_mdt), text: fmtNumber(s?.valeur_mdt, locale, 1) ?? (c.type === "reassurance" ? d.companiesPage.reinsuranceCell : d.na) },
      { raw: toNumber(s?.part_pct), text: fmtNumber(s?.part_pct, locale, 2) ?? "—" },
      { raw: q ?? null, text: q ? fmtPeriod(q, locale) : d.companiesPage.noQuarterly },
      { raw: c.cotee === null ? null : c.cotee ? 1 : 0, text: c.cotee === null ? d.companiesPage.listedUnknown : c.cotee ? "✓" : "—" },
    ];
  });
  const sp = getSpacesDict(locale).tabs;
  return (
    <>
      <PageTitle locale={locale} title={d.companiesPage.title} intro={d.companiesPage.intro} />
      <PageTabs locale={locale} tabs={[{ id: "cartes", label: sp.cartes! }, { id: "tableau", label: sp.tableau! }]}>
        <PageTab id="cartes">
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="company-grid">
            {companies.map((c, i) => {
              const s = shareOf.get(c.id);
              return (
                <li key={c.id} className="tile-in" style={{ ["--i" as string]: Math.min(i, 12) }}>
                  <Link href={`/${locale}/compagnies/${c.id}/`}
                    className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 shadow-panel transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-accent/50">
                    <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} size="md" />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-medium leading-tight group-hover:text-accent">{c.nom}</span>
                      <span className="mt-0.5 block text-xs text-ink-2">
                        {c.type ? d.companiesPage.types[c.type] ?? c.type : d.na}{c.cotee ? ` · ${d.ui.listed}` : ""}
                      </span>
                    </span>
                    {s && (
                      <span className="text-end">
                        <span className="tabular block font-display text-lg leading-none">{fmtNumber(s.part_pct, locale, 1)}<span className="text-xs text-ink-2">{pctSign(locale)}</span></span>
                        <span className="text-[11px] text-ink-2">{conc?.annee}</span>
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </PageTab>
        <PageTab id="tableau">
          <Card>
            <DataTable columns={columns} rows={rows} filename="compagnies" caption={d.companiesPage.title} exportLabel={d.exportLabel} />
            <SourceNote locale={locale} sourceId="cga_stats" url={market.concentration.url_document} collected={market.concentration.date_collecte} />
            {reinsurers.map(({ c, mdt }) => (
              <p key={c.id} className="mt-1 text-xs text-ink-2" data-testid="reinsurance-note">
                {t(d.companiesPage.reinsuranceNote, { nom: c.nom })}{" "}
                {mdt !== null && (
                  <Link href={`/${locale}/compagnies/${c.id}/`} className="text-accent underline underline-offset-2">
                    {t(d.companiesPage.reinsurancePremiums, { nom: c.nom, y: conc?.annee ?? "", v: fmtNumber(mdt, locale, 1) ?? "" })}
                  </Link>
                )}
              </p>
            ))}
            {listedAt && (
              <p className="mt-1 text-xs text-ink-2">
                <a href={listedAt.cotee_url ?? undefined} target="_blank" rel="noopener" className="hover:underline">
                  {t(d.companiesPage.listedSource, { date: fmtDate(listedAt.cotee_verifiee_le, locale) ?? "" })}
                </a>
              </p>
            )}
          </Card>
        </PageTab>
      </PageTabs>
    </>
  );
}
