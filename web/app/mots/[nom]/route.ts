// Mots expliqués au toucher : /mots/fr.json, /mots/ar.json, /mots/en.json (chargé après l'affichage de la page).
import { mots } from "@/content/cours/mots";
import { LOCALES, type Locale } from "@/lib/format";

export const dynamic = "force-static";
export const generateStaticParams = () => LOCALES.map((l) => ({ nom: `${l}.json` }));

export async function GET(_req: Request, { params }: { params: Promise<{ nom: string }> }) {
  const l = (await params).nom.replace(".json", "");
  return LOCALES.includes(l as Locale) ? Response.json(mots(l as Locale)) : new Response("Not found", { status: 404 });
}
