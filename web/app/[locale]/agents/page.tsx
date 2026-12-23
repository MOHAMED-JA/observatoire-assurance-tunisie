import type { Metadata } from "next";
import { PageTab, PageTabs } from "@/components/page-tabs";
import { getSpacesDict } from "@/lib/i18n-spaces";
import { AgentsView } from "@/components/agents-view";
import { IntermediariesSection } from "@/components/intermediaries-section";
import { PageTitle } from "@/components/page-title";
import { Card } from "@/components/ui/card";
import { getAgents, getCompanies } from "@/lib/data";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { sectionMeta } from "@/lib/seo";
import type { Agents } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ locale: SiteLocale }> }): Promise<Metadata> {
  const locale = (await params).locale;
  const d = getDict(locale);
  return sectionMeta(locale, "agents", d.agents.title, d.agents.shareDescription);
}

export default async function AgentsPage({ params }: { params: Promise<{ locale: SiteLocale }> }) {
  const { locale } = await params;
  const d = getDict(locale);
  const data = getAgents();
  const companies = getCompanies().map((c) => ({ id: c.id, nom: c.nom, cle: c.cle, logo: c.logo ?? null }));
  const sp = getSpacesDict(locale).tabs;
  return (
    <>
      <PageTitle locale={locale} title={d.agents.title} intro={d.agents.intro} />
      <PageTabs locale={locale} tabs={[{ id: "carte", label: sp.agents! }, ...(data.intermediaires ? [{ id: "intermediaires", label: sp.intermediaires! }] : [])]}>
        <PageTab id="carte">
          {data.annee === null || !data.societes?.length ? (
            <Card><p className="text-ink-2">{d.agents.noData}</p></Card>
          ) : (
            <AgentsView locale={locale} data={{ exercices: [], ...data } as Required<Agents> & { annee: number }} companies={companies} />
          )}
        </PageTab>
        {data.intermediaires && <PageTab id="intermediaires"><IntermediariesSection locale={locale} data={data.intermediaires} na={d.na} /></PageTab>}
      </PageTabs>
    </>
  );
}
