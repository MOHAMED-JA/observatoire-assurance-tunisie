// Fichiers statiques publiés sous /donnees/ :
// - assistant.json : base de connaissances de l'assistant (la page reste légère, le fichier est mis en cache) ;
// - les JSON publics du collecteur, tels quels (données ouvertes, sans clé) ;
// - verif.json : faits FTUSA du détecteur de faux chiffres ;
// - openapi.json : description OpenAPI 3.1 de ces fichiers ;
// - visite.json : instants de détection des nouveautés (ligne « Depuis votre visite » de l'accueil) ;
// - seuils.json : dernière valeur de chaque indicateur (« Mes seuils ») ;
// - valeurs.json : toutes les valeurs annuelles au format long (constructeur de graphiques, SQL).
import { buildKb } from "@/lib/assistant-kb";
import { getActivity, getAgents, getAnalysis, getChanges, getCompanies, getMarket, getMeta, getPress, getPublications, getRapports, getRates, rawData } from "@/lib/data";
import { sectorFacts } from "@/lib/factcheck";
import { buildLongData } from "@/lib/long-data";
import { OPEN_FILE_NAMES, openApi } from "@/lib/open-data";
import { SITE_URL } from "@/lib/seo";
import { buildThresholdData } from "@/lib/thresholds";
import { buildVisitData } from "@/lib/visit";

export const dynamic = "force-static";

export function generateStaticParams() {
  return ["assistant.json", "verif.json", "openapi.json", "valeurs.json", "visite.json", "seuils.json", ...OPEN_FILE_NAMES].map((fichier) => ({ fichier }));
}

const JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };

export async function GET(_req: Request, { params }: { params: Promise<{ fichier: string }> }) {
  const { fichier } = await params;
  if (fichier === "assistant.json") {
    const kb = buildKb({
      companies: getCompanies(), analysis: getAnalysis(), market: getMarket(), agents: getAgents(), rates: getRates(),
      activity: getActivity(), etats: getPublications().etats_financiers, rapports: getRapports(),
    });
    return new Response(JSON.stringify(kb), { headers: JSON_HEADERS });
  }
  if (fichier === "verif.json") return new Response(JSON.stringify(sectorFacts(getMarket().secteur ?? undefined, 2010)), { headers: JSON_HEADERS });
  if (fichier === "visite.json") return new Response(JSON.stringify(buildVisitData(getChanges(), getPress())), { headers: JSON_HEADERS });
  if (fichier === "seuils.json") return new Response(JSON.stringify(buildThresholdData(getCompanies(), getAnalysis(), getMarket(), getRates())), { headers: JSON_HEADERS });
  if (fichier === "valeurs.json") {
    return new Response(JSON.stringify(buildLongData(getMarket(), getAnalysis(), getActivity(), getCompanies(), getMeta().genere_le)), { headers: JSON_HEADERS });
  }
  if (fichier === "openapi.json") {
    return new Response(JSON.stringify(openApi(SITE_URL, getMeta().genere_le), null, 2), { headers: JSON_HEADERS });
  }
  if (OPEN_FILE_NAMES.includes(fichier)) return new Response(rawData(fichier), { headers: JSON_HEADERS });
  return new Response("Not found", { status: 404 });
}
