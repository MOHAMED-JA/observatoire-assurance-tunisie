import type { Metadata } from "next";
import { ExternalLink } from "lucide-react";
import { StatusPill } from "@/components/freshness";
import { PageTitle } from "@/components/page-title";
import { Card } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { getSources } from "@/lib/data";
import { fmtDate, fmtDateTime, type Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  return { title: getDict((await params).locale).sourcesPage.title };
}

export default async function SourcesPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const s = d.sourcesPage;
  return (
    <>
      <PageTitle locale={locale} title={s.title} intro={s.intro} />
      <Card>
        <Table data-testid="sources-table">
          <caption className="sr-only">{s.title}</caption>
          <THead><TR>
            <TH scope="col">{d.source}</TH><TH scope="col">{s.status}</TH><TH scope="col">{s.frequency}</TH>
            <TH scope="col">{s.lastCheck}</TH><TH scope="col">{s.lastSuccess}</TH><TH scope="col">{s.lastPub}</TH><TH scope="col">{s.message}</TH>
          </TR></THead>
          <TBody>
            {getSources().map((x) => (
              <TR key={x.id}>
                <TD><a href={x.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline" lang="fr">{x.nom}<ExternalLink size={12} aria-hidden /></a></TD>
                <TD><StatusPill couleur={x.couleur} locale={locale} /></TD>
                <TD>{s.freq[x.frequence] ?? x.frequence}</TD>
                <TD className="tabular whitespace-nowrap">{fmtDateTime(x.derniere_verification, locale) ?? "—"}</TD>
                <TD className="tabular whitespace-nowrap">{fmtDateTime(x.dernier_succes, locale) ?? "—"}</TD>
                <TD className="tabular whitespace-nowrap">{fmtDate(x.derniere_publication, locale) ?? "—"}</TD>
                <TD className="text-xs text-ink-2" lang="fr">{x.message ?? ""}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
