import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PratiqueCours, type LienVu } from "@/components/cours/pratique";
import { DOSSIERS, lieu } from "@/content/cours/dossiers";
import { lireChapitre } from "@/content/cours/edition";
import { FICHES } from "@/content/cours/modeles";
import { PARCOURS } from "@/content/cours/parcours";
import { numero, planDe } from "@/content/cours/plan";
import { brut } from "@/content/cours/recherche";
import { typo } from "@/lib/cours/typo";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { ogImage, shareMeta, SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ locale: Locale }> };
const chemin = `${PATHS.learn}cours/parcours/`;
const section = (x: string): LienVu => { const { c, s } = lieu(x), y = lireChapitre(c).sections.find((z) => z.id === s)!; return { n: y.n, titre: brut(y.titre), lien: `${c}/#${s}` }; };
const dossier = (id: string) => ({ id, titre: typo(DOSSIERS.find((d) => d.id === id)!.titre) });
const fiche = (id: string) => ({ id, titre: typo(FICHES.find((f) => f.id === id)!.titre) });
const intro = (locale: Locale) => getCoursDict(locale).pratiqueIntro.replace("{p}", String(PARCOURS.length)).replace("{d}", String(DOSSIERS.length));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = getCoursDict(locale), site = getDict(locale).site, titre = `${t.pratique} : ${t.titre}`;
  return { title: titre, ...shareMeta(locale, `${titre} · ${site}`, intro(locale), chemin, site, ogImage("learn", locale)), alternates: { canonical: `${SITE_URL}/fr/${chemin}` } };
}

export default async function ParcoursPage({ params }: Props) {
  const { locale } = await params;
  const t = getCoursDict(locale);
  return (
    <>
      <Link href={`/${locale}/${PATHS.learn}`} className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium text-accent no-print"><ArrowLeft size={18} aria-hidden className="rtl:rotate-180" />{t.titre}</Link>
      <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">{t.pratique}</h1>
      <p className="mb-2 mt-2 max-w-[70ch] text-base leading-relaxed">{intro(locale)}{t.francais && <> {t.francais}</>}</p>
      <PratiqueCours locale={locale}
        parcours={PARCOURS.map((p) => ({ id: p.id, titre: typo(p.titre), x: typo(p.x), etapes: p.etapes.map(([c, pourquoi]) => ({ n: String(numero(c)), titre: typo(planDe(c).titre), lien: `${c}/`, pourquoi: typo(`${pourquoi[0]!.toUpperCase()}${pourquoi.slice(1)}.`) })), dossiers: p.dossiers.map(dossier), fiches: p.fiches.map(fiche) }))}
        dossiers={DOSSIERS.map((d) => ({ ...d, titre: typo(d.titre), pieces: d.pieces.map((p) => ({ titre: typo(p.titre), lignes: p.lignes.map(([a, b]): [string, string] => [typo(a), typo(b)]) })), etapes: d.etapes.map((e) => ({ ...e, ou: section(e.ou) })) }))} />
    </>
  );
}
