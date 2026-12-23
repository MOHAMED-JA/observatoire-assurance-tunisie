import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { sectionMeta } from "@/lib/seo";
import Link from "next/link";
import { ExternalLink, Info } from "lucide-react";
import { CompanyLogo } from "@/components/company-logo";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { fmtMDT } from "@/lib/analysis";
import { getAnalysis, getCompanies, getSources } from "@/lib/data";
import { posteLabel, quoteMode, stockItemLabel } from "@/lib/data-labels";
import { colon, fmtDate, fmtNumber, pctSign, toNumber, type SiteLocale } from "@/lib/format";
import { getDict, t } from "@/lib/i18n";
import type { StockSheet } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "stock", getDict(locale).stock.title);
}

const FIGURES = ["primes_emises", "resultat_technique", "resultat_net", "capitaux_propres", "dividende_action"];
const RATIOS = ["bpa", "per", "pbr", "rendement_dividende"];

function fmtItem(key: string, unite: string, v: string | undefined, locale: SiteLocale): string | null {
  if (v === undefined) return null;
  if (unite === "TND" && key !== "dividende_action" && key !== "bpa") return fmtMDT(v, locale);
  if (unite === "%") return `${fmtNumber(v, locale, 1)}${pctSign(locale)}`;
  if (unite === "x") return `${fmtNumber(v, locale, 1)} x`;
  return fmtNumber(v, locale, 3);
}

function Sheet({ s, locale }: { s: StockSheet; locale: SiteLocale }) {
  const d = getDict(locale);
  const items = getAnalysis().bourse_items;
  const c = getCompanies().find((x) => x.id === s.company_id);
  const years = [...new Set(Object.values(s.series).flatMap((v) => Object.keys(v)))].sort();
  const name = (k: string) => stockItemLabel(k, items[k], locale) || k;
  const row = (k: string) => (
    <TR key={k}>
      <TD>{name(k)}{items[k]?.unite === "TND" && k !== "dividende_action" && k !== "bpa" ? ` (${d.unitMDT})` : ""}</TD>
      {years.map((y) => (
        <TD key={y} className="text-end tabular whitespace-nowrap">{fmtItem(k, items[k]?.unite ?? "", s.series[k]?.[y], locale) ?? d.na}</TD>
      ))}
    </TR>
  );
  const table = (title: string, keys: string[]) => (
    <div className="mt-4">
      <h3 className="mb-1 text-sm font-semibold">{title}</h3>
      {/* largeurs fixes, identiques d'un tableau à l'autre : les colonnes des années restent alignées */}
      <Table className="min-w-[30rem] table-fixed">
        <colgroup><col className="w-[40%]" />{years.map((y) => <col key={y} />)}</colgroup>
        <THead><TR><TH scope="col"><span className="sr-only">{title}</span></TH>{years.map((y) => <TH key={y} scope="col" className="text-end">{y}</TH>)}</TR></THead>
        <TBody>{keys.filter((k) => s.series[k]).map(row)}</TBody>
      </Table>
    </div>
  );
  return (
    <Card data-testid="stock-sheet">
      <CardHeader>
        <div className="flex items-center gap-3">
          {c && <CompanyLogo nom={c.nom} cle={c.cle} logo={c.logo} />}
          <CardTitle>
            {c ? <Link href={`/${locale}/compagnies/${c.id}/`} className="hover:text-accent">{c.nom}</Link> : s.mnemonique}
          </CardTitle>
        </div>
      </CardHeader>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-5">
        {([["isin", s.isin], ["mnemo", s.mnemonique], ["marche", s.marche], ["compartiment", s.compartiment], ["mode", quoteMode(s.mode_cotation, locale)]] as const)
          .map(([k, v]) => (
            <div key={k}><dt className="text-xs text-ink-2">{d.stock[k]}</dt><dd className="font-medium tabular">{v ?? d.na}</dd></div>
          ))}
      </dl>
      {table(d.stock.figures, FIGURES)}
      {table(d.stock.ratios, RATIOS)}
      {s.rapprochement.length > 0 && (
        <div className="mt-4" data-testid="stock-check">
          <h3 className="mb-1 text-sm font-semibold">{d.stock.check}</h3>
          <Table>
            <THead>
              <TR>
                <TH scope="col">{d.year}</TH><TH scope="col">{d.analysis.poste}</TH>
                <TH scope="col" className="text-end">{d.stock.bourse} ({d.unitMDT})</TH>
                <TH scope="col" className="text-end">{d.stock.ef} ({d.unitMDT})</TH>
                <TH scope="col" className="text-end">{d.stock.gap}</TH>
              </TR>
            </THead>
            <TBody>
              {s.rapprochement.map((r) => (
                <TR key={`${r.annee}-${r.poste}`}>
                  <TD>{r.annee}</TD>
                  <TD>{posteLabel(r.poste, getAnalysis().postes[r.poste], locale)}</TD>
                  <TD className="text-end tabular">{fmtMDT(r.bourse, locale)}</TD>
                  <TD className="text-end tabular">{fmtMDT(r.etats_financiers, locale)}</TD>
                  <TD className="text-end tabular">{r.ecart === null ? d.na : `${fmtNumber((toNumber(r.ecart) ?? 0) * 100, locale, 1)}${pctSign(locale)}`}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <p className="mt-2 text-xs text-ink-2">{d.stock.checkNote}</p>
        </div>
      )}
      <p className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
        <span>{d.source}{colon(locale)}</span>
        {s.url && <a href={s.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline">
          {d.stock.bourse}<ExternalLink size={12} aria-hidden /></a>}
        {s.verifie_le && <span>{t(d.stock.verified, { date: fmtDate(s.verifie_le, locale) ?? d.na })}</span>}
      </p>
    </Card>
  );
}

export default async function StockPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const companies = getCompanies();
  const sheets = [...getAnalysis().bourse].sort((a, b) =>
    (companies.find((c) => c.id === a.company_id)?.nom ?? "").localeCompare(companies.find((c) => c.id === b.company_id)?.nom ?? "", "fr"));
  const bvmt = getSources().find((s) => s.id === "bvmt");
  const listed = companies.filter((c) => c.cotee).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const listedAt = listed.find((c) => c.cotee_verifiee_le);
  return (
    <>
      <PageTitle locale={locale} title={d.stock.title} intro={d.stock.intro} />
      {!sheets.length && <Card className="mb-6"><p className="text-ink-2">{d.stock.none}</p></Card>}
      <PageTabs locale={locale} tabs={[
        ...sheets.map((s) => ({ id: `c${s.company_id}`, label: companies.find((c) => c.id === s.company_id)?.nom ?? s.mnemonique ?? "" })),
        { id: "liste", label: d.stock.listTitle }]}>
        {sheets.map((s) => <PageTab key={s.company_id} id={`c${s.company_id}`}><Sheet s={s} locale={locale} /></PageTab>)}
        <PageTab id="liste" className="space-y-6">
          <Card data-testid="stock-quotes">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 shrink-0 text-ink-2" size={20} aria-hidden />
              <div>
                <h2 className="font-semibold">{d.stock.quotesTitle}</h2>
                <p className="mt-1 text-sm text-ink-2">{d.stock.quotesText}</p>
              </div>
            </div>
            <SourceNote locale={locale} sourceId="bvmt" url={bvmt?.url} collected={bvmt?.dernier_succes} />
          </Card>
          <Card data-testid="stock-listed">
            <h2 className="text-lg font-semibold">{d.stock.listTitle}</h2>
            {listed.length ? (
              <>
                <ul className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {listed.map((c) => (
                    <li key={c.id}>
                      <Link href={`/${locale}/compagnies/${c.id}/`} className="font-medium text-accent hover:underline">{c.nom}</Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-sm text-ink-2">{t(d.stock.listNote, { date: fmtDate(listedAt?.cotee_verifiee_le, locale) ?? d.na })}</p>
              </>
            ) : <p className="mt-2 text-ink-2">{d.na}</p>}
            <SourceNote locale={locale} sourceId="cmf_ape" url={listedAt?.cotee_url ?? undefined} />
          </Card>
        </PageTab>
      </PageTabs>
    </>
  );
}
