import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { PageTitle } from "@/components/page-title";
import { CopyBlock } from "@/components/copy-block";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { TBody, TD, TH, THead, TR, Table } from "@/components/ui/table";
import { getMarket, getMeta, rawData } from "@/lib/data";
import { datasetLd, ldJson } from "@/lib/jsonld";
import { LINKEDIN } from "@/components/author-credit";
import { colon, fmtNumber, type SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getLab2Dict } from "@/lib/i18n-lab2";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { PATHS, localeHref } from "@/lib/nav";
import { OPEN_FILES } from "@/lib/open-data";
import { SITE_URL, sectionMeta } from "@/lib/seo";

const REPO_DATA = "https://github.com/MOHAMED-JA/observatoire-assurance-tunisie/tree/main/data/public";

const MCP = JSON.stringify({ mcpServers: { "observatoire-assurance": { command: "node", args: ["/chemin/vers/serveur-mcp.mjs"] } } }, null, 2);

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "api", getPlusDict(locale).openData.title);
}

export default async function OpenDataPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const t = getPlusDict(locale).openData;
  const ia = getLab2Dict(locale).ia;
  const base = `${SITE_URL}/donnees/`;
  const kb = (f: string) => `${fmtNumber(Math.max(1, Buffer.byteLength(rawData(f)) / 1024), locale, 0)} ${locale === "en" ? "KB" : "Ko"}`;
  const name = locale === "en" ? "market" : "marche"; // nom de variable des exemples
  const examples = [
    ["curl", `curl -s ${base}market.json -o market.json`],
    ["JavaScript", `const ${name} = await fetch("${base}market.json").then((r) => r.json());\nconsole.log(${name}.secteur.penetration.at(-1));`],
    ["Python", `import requests\n${name} = requests.get("${base}market.json", timeout=30).json()\nprint(${name}["secteur"]["penetration"][-1])`],
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(datasetLd(locale, getMeta(), getMarket(), { name: "Mohamed Aziz Jaouadi", url: LINKEDIN })) }} />
      <PageTitle locale={locale} title={t.title} intro={t.intro} />
      <div className="space-y-6">
        <Card>
          <p className="text-sm"><span className="text-ink-2">{t.base}{colon(locale)}</span>{" "}<code className="break-all rounded bg-surface-2 px-1.5 py-0.5" dir="ltr">{base}</code></p>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li><a href={`${base}openapi.json`} className="inline-flex items-center gap-1 text-accent hover:underline" data-testid="openapi-link">openapi.json<ExternalLink size={12} aria-hidden /></a> — {t.openapi}</li>
            <li><Link href={localeHref(locale, PATHS.sources)} className="text-accent hover:underline">{t.status}</Link></li>
            <li><Link href={localeHref(locale, PATHS.cite)} className="text-accent hover:underline" data-testid="cite-page-link">{getDict(locale).nav.cite}</Link></li>
            <li><Link href={localeHref(locale, PATHS.proofs)} className="text-accent hover:underline">{t.proofs}</Link></li>
            <li><a href={REPO_DATA} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-accent hover:underline">{t.history}<ExternalLink size={12} aria-hidden /></a></li>
          </ul>
          <p className="mt-3 text-xs text-ink-2">{t.terms}</p>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t.files}</CardTitle></CardHeader>
          <Table data-testid="open-data-table">
            <caption className="sr-only">{t.files}</caption>
            <THead><TR><TH scope="col">{t.file}</TH><TH scope="col">{t.content}</TH><TH scope="col">{t.keys}</TH><TH scope="col">{t.size}</TH></TR></THead>
            <TBody>
              {OPEN_FILES.map((f) => (
                <TR key={f.fichier}>
                  <TD><a href={`${base}${f.fichier}`} className="font-mono text-sm text-accent hover:underline" dir="ltr">{f.fichier}</a></TD>
                  <TD className="text-sm">{f[locale]}</TD>
                  <TD className="font-mono text-xs text-ink-2" dir="ltr">{f.cles.join(", ")}</TD>
                  <TD className="tabular whitespace-nowrap text-sm">{kb(f.fichier)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </Card>

        <Card>
          <CardHeader><CardTitle>{t.howto}</CardTitle></CardHeader>
          <div className="space-y-3">
            {examples.map(([lang, code]) => (
              <div key={lang}>
                <p className="text-xs font-medium text-ink-2">{lang}</p>
                <pre tabIndex={0} className="mt-1 overflow-x-auto rounded-lg bg-surface-2 p-3 text-xs" dir="ltr"><code>{code}</code></pre>
              </div>
            ))}
          </div>
        </Card>

        <section id="ia" className="scroll-mt-24" data-testid="ai-section">
        <Card>
          <CardHeader><CardTitle>{ia.title}</CardTitle></CardHeader>
          <p className="text-sm">{ia.intro}</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li><a href={`${SITE_URL}/llms.txt`} className="text-accent hover:underline" dir="ltr">llms.txt</a>{colon(locale)} {ia.llms}</li>
            <li><a href={`${SITE_URL}/llms-full.txt`} className="text-accent hover:underline" dir="ltr">llms-full.txt</a>{colon(locale)} {ia.full}</li>
            <li><a href={`${SITE_URL}/ia/compagnie-5.md`} lang="fr" className="text-accent hover:underline" dir="ltr">ia/compagnie-5.md</a>{colon(locale)} {ia.cards}</li>
          </ul>
          <h3 className="mt-5 font-semibold">{ia.ask}</h3>
          <div className="mt-1"><CopyBlock label={ia.askText} text={fill(ia.prompt, { u: `${SITE_URL}/llms-full.txt` })} copy={ia.copy} copied={ia.copied} lang={locale} /></div>
          <h3 className="mt-5 font-semibold">{ia.mcp}</h3>
          <p className="mt-1 text-sm">{ia.mcpText}</p>
          <p className="mt-2 text-sm"><a href={`${SITE_URL}/ia/serveur-mcp.mjs`} download className="text-accent hover:underline" data-testid="mcp-download">{ia.download}</a></p>
          <div className="mt-2"><CopyBlock label={ia.config} text={MCP} copy={ia.copy} copied={ia.copied} mono ltr /></div>
          <p className="mt-3 text-xs text-ink-2">{ia.limit}</p>
        </Card>
        </section>
      </div>
    </>
  );
}
