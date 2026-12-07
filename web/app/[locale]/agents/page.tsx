import type { Metadata } from "next";
import { AgentsExplorer } from "@/components/agents-explorer";
import { PageTitle } from "@/components/page-title";
import { SourceNote } from "@/components/source-note";
import { Card } from "@/components/ui/card";
import { getAgents, getCompanies } from "@/lib/data";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { shareMeta } from "@/lib/seo";
import type { Agents } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const d = getDict(locale);
  return { title: d.agents.title, ...shareMeta(locale, `${d.agents.title} · ${d.site}`, d.agents.shareDescription, "agents/", d.site) };
}

export default async function AgentsPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const data = getAgents();
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  return (
    <>
      <PageTitle title={d.agents.title} intro={d.agents.intro} />
      {data.annee === null || !data.societes?.length ? (
        <Card><p className="text-ink-2">{d.agents.noData}</p></Card>
      ) : (
        <>
          <AgentsExplorer locale={locale} data={data as Required<Agents> & { annee: number }} companies={companies} />
          <SourceNote locale={locale} sourceId="cga_agents" url={data.url_document} page={data.page} collected={data.date_collecte} />
        </>
      )}
    </>
  );
}
