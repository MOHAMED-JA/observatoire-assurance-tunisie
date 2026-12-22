import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { ExternalLink } from "lucide-react";
import { StatusPill } from "@/components/freshness";
import { PageTitle } from "@/components/page-title";
import { Card } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { getSources } from "@/lib/data";
import { sourceName } from "@/lib/data-labels";
import { colon, fmtDate, fmtDateTime, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import type { SourceStatus } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "sources", getDict(locale).sourcesPage.title);
}

const RUN_COLOR: Record<string, string> = { succes: "bg-good", rien_de_neuf: "bg-good/50", partiel: "bg-serious", echec: "bg-critical" };

/** Dernières exécutions, de la plus ancienne (à gauche) à la plus récente ; le résumé chiffré dit l'essentiel. */
function RunStrip({ runs, locale }: { runs: NonNullable<SourceStatus["historique"]>; locale: SiteLocale }) {
  const s = getDict(locale).sourcesPage;
  if (!runs.length) return <span className="text-xs text-ink-2">—</span>;
  const ok = runs.filter((r) => r[1] !== "echec").length;
  return (
    <div className="flex flex-col gap-1" data-testid="run-strip">
      <div className="flex gap-0.5" aria-hidden>
        {[...runs].reverse().map(([debut, statut, n]) => (
          <span key={debut} className={`h-3 w-1.5 rounded-[2px] ${RUN_COLOR[statut] ?? "bg-line"}`}
            title={`${fmtDateTime(debut, locale) ?? debut}${colon(locale)} ${s.run[statut] ?? statut}${n ? ` (+${n})` : ""}`} />
        ))}
      </div>
      <span className="whitespace-nowrap text-xs text-ink-2">{s.historyOk.replace("{ok}", String(ok)).replace("{n}", String(runs.length))}</span>
    </div>
  );
}

export default async function SourcesPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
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
            <TH scope="col">{s.lastCheck}</TH><TH scope="col">{s.lastSuccess}</TH><TH scope="col">{s.lastPub}</TH><TH scope="col">{s.history}</TH><TH scope="col">{s.message}</TH>
          </TR></THead>
          <TBody>
            {getSources().map((x) => (
              <TR key={x.id}>
                <TD><a href={x.url} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline" lang={sourceName(x, locale).lang}>{sourceName(x, locale).text}<ExternalLink size={12} className="shrink-0" aria-hidden /></a></TD>
                <TD><StatusPill couleur={x.couleur} locale={locale} /></TD>
                <TD>{s.freq[x.frequence] ?? x.frequence}</TD>
                <TD className="tabular whitespace-nowrap">{fmtDateTime(x.derniere_verification, locale) ?? "—"}</TD>
                <TD className="tabular whitespace-nowrap">{fmtDateTime(x.dernier_succes, locale) ?? "—"}</TD>
                <TD className="tabular whitespace-nowrap">{fmtDate(x.derniere_publication, locale) ?? "—"}</TD>
                <TD><RunStrip runs={x.historique ?? []} locale={locale} /></TD>
                <TD className="text-xs text-ink-2" lang="fr">{x.message ?? ""}</TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Card>
    </>
  );
}
