// Une fiche Markdown par compagnie, pour les assistants IA : /ia/compagnie-<id>.md
import { aiInput, text } from "@/lib/ai-input";
import { companySheet, sheetName, withSheet } from "@/lib/ai-pages";

export const dynamic = "force-static";
export const generateStaticParams = () => withSheet(aiInput()).map((c) => ({ fichier: sheetName(c.id) }));

export async function GET(_req: Request, { params }: { params: Promise<{ fichier: string }> }) {
  const id = Number((await params).fichier.match(/^compagnie-(\d+)\.md$/)?.[1]);
  return withSheet(aiInput()).some((c) => c.id === id) ? text(companySheet(aiInput(), id), "text/markdown") : new Response("Not found", { status: 404 });
}
