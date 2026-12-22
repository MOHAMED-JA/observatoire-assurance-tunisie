// Flux Atom statiques (gratuits) : /flux/fr.xml, /flux/ar.xml, /flux/en.xml et un flux par société (/flux/fr-5.xml).
import { getChanges, getCompanies } from "@/lib/data";
import { atomFeed } from "@/lib/changes";
import { LOCALES, type Locale } from "@/lib/format";
import { getPlusDict } from "@/lib/i18n-plus";
import { SITE_URL } from "@/lib/seo";

export const dynamic = "force-static";

export function generateStaticParams() {
  const ids = [...new Set(getChanges().evenements.map((e) => e.company_id).filter((x): x is number => x != null))];
  return LOCALES.flatMap((l) => [{ nom: `${l}.xml` }, ...ids.map((id) => ({ nom: `${l}-${id}.xml` }))]);
}

export async function GET(_req: Request, { params }: { params: Promise<{ nom: string }> }) {
  const { nom } = await params;
  const m = /^(fr|ar|en)(?:-(\d+))?\.xml$/.exec(nom);
  if (!m) return new Response("Not found", { status: 404 });
  const locale = m[1] as Locale;
  const cid = m[2] ? Number(m[2]) : null;
  const names = new Map(getCompanies().map((c) => [c.id, c.nom]));
  const events = getChanges().evenements.filter((e) => cid === null || e.company_id === cid);
  const t = getPlusDict(locale).updates;
  const base = locale === "ar" ? "مرصد التأمين في تونس" : locale === "en" ? "Tunisia Insurance Observatory" : "Observatoire Assurance Tunisie";
  const title = cid === null ? `${base} – ${t.title}` : `${base} – ${names.get(cid) ?? cid}`;
  const body = atomFeed({ events, names, locale, siteUrl: SITE_URL, selfUrl: `${SITE_URL}/flux/${nom}`, title });
  return new Response(body, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
