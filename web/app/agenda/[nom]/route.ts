// Échéances légales des 12 prochains mois au format iCalendar (gratuit, sans compte) : /agenda/echeances-fr.ics -ar.ics et -en.ics.
import { getMeta, getPublications } from "@/lib/data";
import { LOCALES, type Locale } from "@/lib/format";
import { articleLabel, getCalendrierDict, periodLabel } from "@/lib/i18n-calendrier";
import { fill } from "@/lib/i18n-plus";
import { filings, ics, LAW, LAW_URL, periodKey, upcoming } from "@/lib/publication-calendar";

export const dynamic = "force-static";

export function generateStaticParams() {
  return LOCALES.map((l) => ({ nom: `echeances-${l}.ics` }));
}

export async function GET(_req: Request, { params }: { params: Promise<{ nom: string }> }) {
  const m = /^echeances-(fr|ar|en)\.ics$/.exec((await params).nom);
  if (!m) return new Response("Not found", { status: 404 });
  const locale = m[1] as Locale;
  const t = getCalendrierDict(locale);
  const stamp = getMeta().genere_le;
  const events = upcoming(filings(getPublications()), stamp.slice(0, 10)).map(({ period: p }) => ({
    uid: periodKey(p), date: p.deadline, summary: `${periodLabel(p, locale)} – ${t.next.scope[p.kind]}`,
    description: `${fill(t.icsDesc, { a: articleLabel(LAW[p.kind].article, locale) })}\n${LAW_URL}#page=${LAW[p.kind].page}`,
  }));
  return new Response(ics(t.title, stamp, events), { headers: { "Content-Type": "text/calendar; charset=utf-8" } });
}
