import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BellRing, BriefcaseBusiness, FileText, Globe, SlidersHorizontal } from "lucide-react";
import { CompanyLogo } from "@/components/company-logo";
import { CompanyExplorer, type CompanyData } from "@/components/company-explorer";
import { DataTable } from "@/components/data-table";
import { PageTitle } from "@/components/page-title";
import { OwnProfile } from "@/components/company-profiles";
import { PinCompanyButton } from "@/components/pin-button";
import { SectorBranchesView } from "@/components/sector-branches";
import { UnderstandCompany } from "@/components/understand-company";
import { SourceNote } from "@/components/source-note";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { getActivity, getAnalysis, getBenchmark, getChanges, getCompanies, getCompany, getMarket, getNews } from "@/lib/data";
import { fmtDate, fmtNumber, fmtPeriod, newsYear, toNumber, type SiteLocale, colon } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import { NoteBouton } from "@/components/note-reunion";
import { getDossierDict } from "@/lib/i18n-dossier";
import { getFicheDict } from "@/lib/i18n-fiche";
import { getPlusDict } from "@/lib/i18n-plus";
import { getVisitDict } from "@/lib/i18n-visit";
import { companyBases } from "@/lib/series";
import { understand } from "@/lib/understand";
import { localeHref, PATHS } from "@/lib/nav";

export function generateStaticParams() {
  return getCompanies().map((c) => ({ id: String(c.id) }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  const c = getCompany(Number(id));
  if (!c) return {};
  const d = getDict(locale);
  return sectionMeta(locale, "companies", c.nom, t(d.companiesPage.shareDescription, { nom: c.nom }), `${c.id}/`);
}

export default async function CompanyPage({ params }: { params: Promise<{ locale: SiteLocale; id: string }> }) {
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
  // chiffre d'affaires par branche (FTUSA) : seulement les exercices où la société figure, et sa seule ligne
  const branches = market.secteur?.branches;
  const branchKey = branches?.annees.flatMap((y) => y.societes).find((s) => s.company_id === company.id)?.cle;
  const ownBranches = branches && branchKey ? {
    ...branches,
    annees: branches.annees
      .map((y) => ({ ...y, societes: y.societes.filter((s) => s.cle === branchKey) }))
      .filter((y) => y.societes.length > 0),
  } : null;
  const others = company.alias.filter((a) => a !== company.nom);
  const reports = getNews().filter((n) => n.company_id === company.id && n.source_id === "cmf_rapports")
    .sort((a, b) => newsYear(b.titre) - newsYear(a.titre) || a.titre.localeCompare(b.titre, "fr"));

  const hasFeed = getChanges().evenements.some((e) => e.company_id === company.id);
  const al = getPlusDict(locale).alerts;
  const fiche = `${PATHS.companies}${company.id}/fiche/`;
  const alert = `${PATHS.updates}?vue=suivi&alerte=${company.id}#alertes`;

  const sp = getSpacesDict(locale).tabs;
  const hasYears = (ownBranches !== null && !!branchKey) || cga.length > 0;
  return (
    <>
      <Link href={`/${locale}/compagnies/`} className="mb-3 inline-flex items-center gap-1 text-sm text-accent hover:underline">
        <ArrowLeft size={14} className="rtl:rotate-180" aria-hidden />{d.companyPage.back}
      </Link>
      <div className="mb-2 flex flex-wrap items-center gap-4">
        <CompanyLogo nom={company.nom} cle={company.cle} logo={company.logo} size="lg" />
        {company.site_web && (
          <a href={company.site_web} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm hover:border-accent">
            <Globe size={14} aria-hidden />{d.ui.officialSite}
          </a>
        )}
        <Link href={localeHref(locale, fiche)} data-testid="fiche-link"
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-sm font-medium text-accent-ink hover:opacity-90">
          <FileText size={14} aria-hidden />{getFicheDict(locale).open}
        </Link>
        <Link href={localeHref(locale, `${PATHS.companies}${company.id}/dossier/`)} data-testid="dossier-link"
          className="inline-flex items-center gap-1.5 rounded-full border border-accent px-3 py-1.5 text-sm font-medium text-accent hover:bg-accent/8">
          <BriefcaseBusiness size={14} aria-hidden />{getDossierDict(locale).open}
        </Link>
        <NoteBouton locale={locale} cible={String(company.id)} />
        <PinCompanyButton locale={locale} id={company.id} />
        <Link href={localeHref(locale, `${PATHS.updates}?vue=suivi&seuil=${company.id}#seuils`)} data-testid="company-threshold-link"
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm hover:border-accent">
          <SlidersHorizontal size={14} aria-hidden />{getVisitDict(locale).companyCta}
        </Link>
        {hasFeed && (
          <Link href={localeHref(locale, alert)} data-testid="company-alert-link" title={al.companyCtaHint}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-sm hover:border-accent">
            <BellRing size={14} aria-hidden />{al.companyCta.replace("{nom}", company.nom)}
          </Link>
        )}
      </div>
      <PageTitle locale={locale} title={company.nom}>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          {company.type && <Badge>{d.companiesPage.types[company.type]}</Badge>}
          <Badge variant="outline">{d.companiesPage.listed}{colon(locale)} {company.cotee === null ? d.companiesPage.listedUnknown : company.cotee ? "✓" : "—"}</Badge>
          {act?.dernier_trimestre && <Badge variant="outline">{d.companiesPage.lastQuarter}{colon(locale)} {fmtPeriod(act.dernier_trimestre, locale)}</Badge>}
          {act?.documents && <Badge variant="outline">{t(d.companyPage.documents, { n: act.documents })}</Badge>}
          {others.length > 0 && <span className="text-ink-2">{d.companyPage.alsoKnown}{colon(locale)} {others.join(", ")}</span>}
        </div>
        {company.cotee_verifiee_le && (
          <p className="mt-2 text-xs text-ink-2" data-testid="listed-source">
            {company.cotee_url
              ? <a href={company.cotee_url} target="_blank" rel="noopener" className="hover:underline">{t(d.companiesPage.listedSource, { date: fmtDate(company.cotee_verifiee_le, locale) ?? "" })}</a>
              : t(d.companiesPage.listedSource, { date: fmtDate(company.cotee_verifiee_le, locale) ?? "" })}
          </p>
        )}
      </PageTitle>

      <PageTabs locale={locale} tabs={[{ id: "essentiel", label: sp.essentiel! }, { id: "activite", label: sp.trimestre!, params: ["indicateur"] },
        ...(hasYears ? [{ id: "branches", label: sp.annuel!, params: ["branches-annee", "branches-vue"] }] : []), { id: "rapports", label: sp.rapports! }]}>
        <PageTab id="essentiel">
          <UnderstandCompany locale={locale} nom={company.nom} data={understand(company, { market, analysis: getAnalysis(), benchmark: getBenchmark() })} />
        </PageTab>
        <PageTab id="activite">
          {data && data.bases.length > 0 ? <CompanyExplorer locale={locale} data={data} /> : (
            <p className="rounded-xl border border-line bg-surface p-4 text-sm text-ink-2" data-testid="no-quarterly">{d.companyPage.noQuarterly}</p>
          )}
        </PageTab>
        {hasYears && <PageTab id="branches">
          {ownBranches && branchKey && (
            <div className="space-y-3">
              <OwnProfile locale={locale} data={ownBranches} cle={branchKey} />
              <SectorBranchesView locale={locale} data={ownBranches} names={{ [company.id]: company.nom }} fixed={branchKey} />
            </div>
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
        </PageTab>}
        <PageTab id="rapports">
          <Card data-testid="company-reports">
            <CardHeader><CardTitle>{d.companyPage.reports}</CardTitle></CardHeader>
            {reports.length === 0 ? <p className="text-sm text-ink-2">{d.companyPage.reportsNone}</p> : (
              <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                {reports.map((n) => (
                  <li key={n.url}>
                    <a href={n.url} target="_blank" rel="noopener" lang={n.langue} className="text-sm text-accent hover:underline">{n.titre.replace(/ – .*$/, "")}</a>
                  </li>
                ))}
              </ul>
            )}
            <SourceNote locale={locale} sourceId="cmf_rapports" url="https://www.cmf.tn/?q=rapports-annuels-des-soci-t-s"
              collected={reports[0]?.date_collecte} />
          </Card>
        </PageTab>
      </PageTabs>
    </>
  );
}
