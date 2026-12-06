import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CompanyExplorer, type CompanyData } from "@/components/company-explorer";
import { DataTable } from "@/components/data-table";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { getActivity, getCompanies, getCompany, getMarket } from "@/lib/data";
import { fmtNumber, fmtPeriod, toNumber, type Locale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { companyBases } from "@/lib/series";

export function generateStaticParams() {
  return getCompanies().map((c) => ({ id: String(c.id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale; id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: getCompany(Number(id))?.nom ?? "" };
}

export default async function CompanyPage({ params }: { params: Promise<{ locale: Locale; id: string }> }) {
  const { locale, id } = await params;
  const company = getCompany(Number(id));
  if (!company) notFound();
  const d = getDict(locale);
  const activity = getActivity();
  const market = getMarket();
  const act = activity.societes[String(company.id)];

  let data: CompanyData | null = null;
  if (act) {
    const docs: CompanyData["documents"] = {};
    for (const pts of Object.values(act.indicateurs)) for (const p of pts) {
      const doc = activity.documents[p[2]];
      if (doc) docs[p[2]] = doc;
    }
    data = { indicateurs: act.indicateurs, documents: docs, bases: companyBases(activity, company.id) };
  }

  const cga = market.concentration.annees
    .map((a) => ({ annee: a.annee, part: a.parts.find((p) => p.company_id === company.id) }))
    .filter((r) => r.part);
  const others = company.alias.filter((a) => a !== company.nom);

  return (
    <>
      <Link href={`/${locale}/compagnies/`} className="mb-3 inline-flex items-center gap-1 text-sm text-accent hover:underline">
        <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden />{d.companyPage.back}
      </Link>
      <PageTitle title={company.nom}>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {company.type && <Badge>{d.companiesPage.types[company.type]}</Badge>}
          <Badge variant="outline">{d.companiesPage.listed} : {company.cotee === null ? d.companiesPage.listedUnknown : company.cotee ? "✓" : "—"}</Badge>
          {act?.dernier_trimestre && <Badge variant="outline">{d.companiesPage.lastQuarter} : {fmtPeriod(act.dernier_trimestre, locale)}</Badge>}
          {act?.documents && <Badge variant="outline">{t(d.companyPage.documents, { n: act.documents })}</Badge>}
          {others.length > 0 && <span className="text-ink-2">{d.companyPage.alsoKnown} : {others.join(", ")}</span>}
        </div>
      </PageTitle>

      {data && data.bases.length > 0 ? <CompanyExplorer locale={locale} data={data} /> : (
        <p className="rounded-xl border border-line bg-surface p-4 text-sm text-ink-2" data-testid="no-quarterly">{d.companyPage.noQuarterly}</p>
      )}

      {cga.length > 0 && (
        <Card className="mt-6">
          <CardHeader><CardTitle>{d.companyPage.annualCga}</CardTitle></CardHeader>
          <DataTable caption={d.companyPage.annualCga} exportLabel={d.exportLabel} filename={`primes-cga-${company.cle.toLowerCase().replace(/\s+/g, "-")}`}
            columns={[{ label: d.year }, { label: `${d.bases.primes_nettes_marche} (${d.unitMDT})`, numeric: true }, { label: `${d.share} (%)`, numeric: true }]}
            rows={cga.map((r) => [
              { raw: r.annee, text: String(r.annee) },
              { raw: toNumber(r.part!.valeur_mdt), text: fmtNumber(r.part!.valeur_mdt, locale, 1) ?? d.na },
              { raw: toNumber(r.part!.part_pct), text: fmtNumber(r.part!.part_pct, locale, 2) ?? d.na },
            ])} />
          <SourceNote locale={locale} sourceId="cga_stats" url={market.concentration.url_document} collected={market.concentration.date_collecte} />
        </Card>
      )}
    </>
  );
}
