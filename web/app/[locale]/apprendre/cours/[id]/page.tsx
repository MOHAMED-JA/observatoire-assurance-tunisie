import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ChapitreCours } from "@/components/cours/chapitre";
import { ChapitreLu } from "@/components/cours/lecture";
import { NotesChapitre } from "@/components/cours/notes";
import { adresseChapitre, LienPdf } from "@/components/cours/onglet";
import { RechercheCours } from "@/components/cours/recherche";
import { lireChapitre } from "@/content/cours/edition";
import { IDS, numero, planDe, voisins } from "@/content/cours/plan";
import { typo } from "@/lib/cours/typo";
import type { Locale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { ogImage, shareMeta, SITE_URL } from "@/lib/seo";

type Props = { params: Promise<{ locale: Locale; id: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => IDS.map((id) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const c = planDe(id), site = getDict(locale).site, titre = typo(`${c.titre} : Le Grand Livre de l'Assurance, chapitre ${numero(id)}`);
  const path = `${PATHS.learn}cours/${id}/`;
  // texte français dans les trois langues du menu : une seule adresse de référence
  return { title: titre, ...shareMeta(locale, `${titre} · ${site}`, typo(c.x), path, site, ogImage("learn", locale)), alternates: { canonical: `${SITE_URL}/fr/${path}` } };
}

export default async function ChapitrePage({ params }: Props) {
  const { locale, id } = await params;
  const t = getCoursDict(locale), { avant, apres } = voisins(id);
  const ch = lireChapitre(id), chapitres = IDS.map((x) => ({ id: x, n: numero(x), titre: typo(planDe(x).titre) }));
  const sections = [...ch.sections.map((s) => ({ id: s.id, titre: typo(`${s.n} ${s.titre}`) })), { id: "essentiel", titre: "L’essentiel" }];
  const carte = "flex min-h-11 flex-1 basis-60 items-center gap-3 rounded-xl border border-line bg-surface p-4 hover:bg-surface-2";
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 no-print">
        <Link href={`/${locale}/${PATHS.learn}`} className="inline-flex min-h-11 items-center gap-2 font-medium text-accent"><ArrowLeft size={18} aria-hidden className="rtl:rotate-180" />{t.tous}</Link>
        <LienPdf locale={locale} />
      </div>
      <div className="mb-5 no-print"><RechercheCours locale={locale} /></div>
      {t.francais && <p className="mb-4 max-w-[70ch] text-base" data-testid="cours-francais">{t.francais}</p>}
      <div className="-mx-4 overflow-clip border-y border-line md:mx-0 md:rounded-2xl md:border-x" dir="ltr" data-testid="chapitre"><ChapitreCours ch={ch} /></div>
      <ChapitreLu id={id} total={IDS.length} locale={locale} />
      <NotesChapitre id={id} sections={sections} chapitres={chapitres} locale={locale} />
      <nav aria-label={t.tous} className="mt-6 flex flex-wrap gap-3 no-print">
        {avant && <Link href={adresseChapitre(locale, avant.id)} rel="prev" className={carte}><ArrowLeft size={18} aria-hidden className="shrink-0 text-accent rtl:rotate-180" /><span><span className="block text-sm text-ink-2">{t.avant}</span><b className="font-semibold" lang="fr">{typo(avant.titre)}</b></span></Link>}
        {apres && <Link href={adresseChapitre(locale, apres.id)} rel="next" className={`${carte} justify-end text-end`}><span><span className="block text-sm text-ink-2">{t.apres}</span><b className="font-semibold" lang="fr">{typo(apres.titre)}</b></span><ArrowRight size={18} aria-hidden className="shrink-0 text-accent rtl:rotate-180" /></Link>}
      </nav>
    </>
  );
}
