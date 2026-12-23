import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { PageTitle } from "@/components/page-title";
import { ProofList } from "@/components/proof-list";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { rawData } from "@/lib/data";
import { fmtDateTime, fmtNumber, type Locale } from "@/lib/format";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { SITE_URL, sectionMeta } from "@/lib/seo";

interface Manifest { genere_le: string; fichiers: { nom: string; octets: number; sha256: string }[] }

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "proofs", getPlusDict(locale).proofs.title);
}

export default async function ProofsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getPlusDict(locale).proofs;
  const m = JSON.parse(rawData("manifest.json")) as Manifest;
  const base = `${SITE_URL}/donnees/`;
  const verify = [
    `curl -sO ${base}market.json`,
    "sha256sum market.json            # Linux",
    "shasum -a 256 market.json        # macOS",
    "certutil -hashfile market.json SHA256   # Windows",
  ].join("\n");
  const sp = getSpacesDict(locale).tabs;
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <PageTabs locale={locale} tabs={[{ id: "fichiers", label: sp.fichiers! }, { id: "documents", label: sp.documents! }]}>
        <PageTab id="fichiers"><Card>
          <CardHeader><CardTitle>{t.filesTitle}</CardTitle></CardHeader>
          <p className="mb-2 text-sm">{t.filesIntro}</p>
          <p className="mb-3 text-xs text-ink-2">{fill(t.generated, { d: fmtDateTime(m.genere_le, locale) ?? m.genere_le })}</p>
          <Table data-testid="manifest-table">
            <caption className="sr-only">{t.filesTitle}</caption>
            <THead><TR><TH scope="col">{t.file}</TH><TH scope="col">{t.size}</TH><TH scope="col">{t.hash}</TH></TR></THead>
            <TBody>
              {m.fichiers.map((f) => (
                <TR key={f.nom}>
                  <TD><a href={`${base}${f.nom}`} className="font-mono text-sm text-accent hover:underline" dir="ltr">{f.nom}</a></TD>
                  <TD className="tabular whitespace-nowrap text-sm">{f.octets < 1024 ? `${fmtNumber(f.octets, locale, 0)} o` : `${fmtNumber(f.octets / 1024, locale, 0)} Ko`}</TD>
                  <TD className="font-mono text-[11px] break-all text-ink-2" dir="ltr">{f.sha256}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
          <p className="mt-4 text-xs font-medium text-ink-2">{t.verify}</p>
          <pre tabIndex={0} className="mt-1 overflow-x-auto rounded-lg bg-surface-2 p-3 text-xs" dir="ltr"><code>{verify}</code></pre>
        </Card></PageTab>
        <PageTab id="documents"><Card>
          <CardHeader><CardTitle>{t.docsTitle}</CardTitle></CardHeader>
          <p className="mb-4 text-sm">{t.docsIntro}</p>
          <ProofList locale={locale} />
        </Card></PageTab>
      </PageTabs>
    </>
  );
}
