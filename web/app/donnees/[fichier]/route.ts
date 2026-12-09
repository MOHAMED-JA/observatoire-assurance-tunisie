// Base de connaissances de l'assistant, publiée comme fichier statique (/donnees/assistant.json) :
// la page de l'assistant reste légère et le fichier est mis en cache par le navigateur.
import { buildKb } from "@/lib/assistant-kb";
import { getActivity, getAgents, getAnalysis, getCompanies, getMarket, getPublications, getRapports, getRates } from "@/lib/data";

export const dynamic = "force-static";

export function generateStaticParams() {
  return [{ fichier: "assistant.json" }];
}

export async function GET(_req: Request, { params }: { params: Promise<{ fichier: string }> }) {
  const { fichier } = await params;
  if (fichier !== "assistant.json") return new Response("Not found", { status: 404 });
  const kb = buildKb({
    companies: getCompanies(), analysis: getAnalysis(), market: getMarket(), agents: getAgents(), rates: getRates(),
    activity: getActivity(), etats: getPublications().etats_financiers, rapports: getRapports(),
  });
  return new Response(JSON.stringify(kb), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
