import type { Metadata } from "next";
import { sectionMeta } from "@/lib/seo";
import { KnowledgeGraph } from "@/components/knowledge-graph";
import { PageTitle } from "@/components/page-title";
import { getBenchmark, getChanges, getCompanies, getMarket, getNews, getReglementation } from "@/lib/data";
import { toNumber, type Locale } from "@/lib/format";
import { getGrapheDict } from "@/lib/i18n-graphe";
import { fill } from "@/lib/i18n-plus";
import { buildGraph } from "@/lib/knowledge-graph";

export async function generateMetadata({ params }: { params: Promise<{ locale: Locale }> }): Promise<Metadata> {
  const { locale } = await params;
  return sectionMeta(locale, "graph", getGrapheDict(locale).title);
}

/** Le graphe ne dépend pas de la langue : calculé une fois pour les deux pages. */
let cached: { graph: ReturnType<typeof buildGraph>; year: number | null; companies: number } | null = null;
function graph() {
  if (cached) return cached;
  const parts = [...(getMarket().secteur?.parts ?? [])].sort((a, b) => a.annee - b.annee).at(-1);
  const shares: Record<number, number> = {};
  for (const s of parts?.societes ?? []) { const v = toNumber(s.part_pct); if (s.company_id !== null && v !== null) shares[s.company_id] = v; }
  const companies = getCompanies();
  const groups = getBenchmark().entites.filter((e) => e.type === "groupe").map((e) => ({ id: e.id, nom: e.nom, membres: e.membres }));
  cached = { graph: buildGraph({ companies, groups, changes: getChanges(), news: getNews(), reg: getReglementation(), shares }), year: parts?.annee ?? null, companies: companies.length };
  return cached;
}

export default async function GraphPage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  const t = getGrapheDict(locale);
  const { graph: g, year, companies } = graph();
  return (
    <>
      <PageTitle locale={locale} title={t.title} intro={fill(t.intro, { c: companies, n: g.nodes.length, e: g.edges.length })} />
      <KnowledgeGraph locale={locale} nodes={g.nodes} edges={g.edges} year={year} />
    </>
  );
}
