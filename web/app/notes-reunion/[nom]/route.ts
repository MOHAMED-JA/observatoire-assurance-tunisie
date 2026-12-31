// Contenu des notes de réunion : /notes-reunion/fr-5.json (compagnie) ou /notes-reunion/fr-auto.json (branche). Le fichier Word est écrit dans le navigateur.
import { BRANCHES, type Branch } from "@/lib/branches";
import { getAnalysis, getBenchmark, getCompanies, getMarket } from "@/lib/data";
import { LOCALES, type Locale } from "@/lib/format";
import { noteBranche, noteCompagnie } from "@/lib/note-reunion";

export const dynamic = "force-static";
export const generateStaticParams = () => LOCALES.flatMap((l) => [...BRANCHES, ...getCompanies().map((c) => c.id)].map((x) => ({ nom: `${l}-${x}.json` })));

export async function GET(_req: Request, { params }: { params: Promise<{ nom: string }> }) {
  const m = /^(fr|ar|en)-(\w+)\.json$/.exec((await params).nom);
  if (!m) return new Response("Not found", { status: 404 });
  const l = m[1] as Locale, companies = getCompanies(), s = { market: getMarket(), analysis: getAnalysis(), benchmark: getBenchmark(), companies };
  const c = companies.find((x) => String(x.id) === m[2]);
  const note = c ? noteCompagnie(c, s, l) : BRANCHES.includes(m[2] as Branch) ? noteBranche(m[2] as Branch, s, l) : null;
  return note ? Response.json(note) : new Response("Not found", { status: 404 });
}
