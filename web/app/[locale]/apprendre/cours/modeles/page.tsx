import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ModelesCours } from "@/components/cours/modeles";
import { lireChapitre } from "@/content/cours/edition";
import { FICHES, LETTRES, THEMES_FICHES, THEMES_LETTRES, type Lieu } from "@/content/cours/modeles";
import { brut } from "@/content/cours/recherche";
import { typo } from "@/lib/cours/typo";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { ogImage, shareMeta, SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ locale: Locale }> };
const chemin = `${PATHS.learn}cours/modeles/`;
const intro = (locale: Locale) => getCoursDict(locale).modelesIntro.replace("{l}", String(LETTRES.length)).replace("{f}", String(FICHES.length));
const section = ({ c, s }: Lieu) => { const x = lireChapitre(c).sections.find((y) => y.id === s)!; return { n: x.n, titre: brut(x.titre), lien: `${c}/#${s}` }; };
/** Modèles écrits dans le texte des chapitres : on y renvoie au lieu de les répéter. */
const AILLEURS: Lieu[] = [{ c: "sinistre", s: "reclamation" }, { c: "fraude", s: "decider" }];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = getCoursDict(locale), site = getDict(locale).site, titre = `${t.modeles} : ${t.titre}`;
  return { title: titre, ...shareMeta(locale, `${titre} · ${site}`, intro(locale), chemin, site, ogImage("learn", locale)), alternates: { canonical: `${SITE_URL}/fr/${chemin}` } };
}

export default async function ModelesPage({ params }: Props) {
  const { locale } = await params;
  const t = getCoursDict(locale);
  return (
    <>
      <Link href={`/${locale}/${PATHS.learn}`} className="mb-4 inline-flex min-h-11 items-center gap-2 font-medium text-accent no-print"><ArrowLeft size={18} aria-hidden className="rtl:rotate-180" />{t.titre}</Link>
      <h1 className="font-display text-3xl font-bold leading-tight tracking-tight">{t.modeles}</h1>
      <div className="mb-6 mt-2 max-w-[70ch] space-y-2 text-base leading-relaxed">
        <p>{intro(locale)}{t.francais && <> {t.francais}</>}</p>
        <p><strong className="font-semibold">{t.modelesPrive}</strong> {t.modelesAvis}</p>
      </div>
      <ModelesCours locale={locale}
        lettres={THEMES_LETTRES.map((g) => ({ id: g.id, titre: typo(g.titre), modeles: g.modeles.map((l) => ({ ...l, titre: typo(l.titre), quand: typo(l.quand), envoi: typo(l.envoi), loi: typo(l.loi), objet: typo(l.objet), corps: l.corps.map(typo), pieces: l.pieces.map(typo), ou: l.ou.map(section) })) }))}
        fiches={THEMES_FICHES.map((g) => ({ id: g.id, titre: typo(g.titre), modeles: g.modeles.map((f) => ({ ...f, titre: typo(f.titre), quand: typo(f.quand), points: f.points.map(typo), ou: f.ou.map(section) })) }))} />
      <p className="mt-10 max-w-[70ch] text-base">{t.dejaLivre} {AILLEURS.map(section).map((x) => <a key={x.lien} lang="fr" href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/${locale}/${PATHS.learn}cours/${x.lien}`} className="me-4 inline-flex min-h-11 items-center text-accent underline underline-offset-4"><span dir="ltr">{x.n} {x.titre}</span></a>)}</p>
    </>
  );
}
