import "@fontsource-variable/bricolage-grotesque/wght.css";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ArrowRight, Download, ListChecks, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";
import { EDITION, PDF_COURS } from "@/content/cours/edition";
import { IDS } from "@/content/cours/plan";
import { NB_QUESTIONS } from "@/content/cours/questions";
import { fmtDate, numberFormat, type Locale } from "@/lib/format";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";
import { PlanCours } from "./plan";
import { RechercheCours } from "./recherche";
import "./cours.css";
import "./ecran.css";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const adresseChapitre = (locale: Locale, id: string) => `/${locale}/${PATHS.learn}cours/${id}/`;

/** Taille et nombre de pages lus dans le fichier publié : ils ne peuvent pas se tromper d'édition. */
function lirePdf() {
  const f = readFileSync(join(process.cwd(), "public", PDF_COURS));
  return { mo: f.length / 1e6, pages: (f.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length };
}

export function LienPdf({ locale }: { locale: Locale }) {
  const t = getCoursDict(locale), { mo, pages } = lirePdf();
  return (
    <a href={`${BASE}/${PDF_COURS}`} download data-testid="cours-pdf" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
      <Download size={18} aria-hidden className="shrink-0" />
      <span>{t.pdf} <span className="block text-sm font-normal text-ink-2 sm:inline">{t.pdfDetail.replace("{p}", numberFormat(locale, {}).format(pages)).replace("{m}", numberFormat(locale, { maximumFractionDigits: 0 }).format(mo))}</span></span>
    </a>
  );
}

/** Onglet « Cours » de la rubrique Apprendre : présentation, PDF et plan des chapitres. */
export function OngletCours({ locale }: { locale: Locale }) {
  const t = getCoursDict(locale);
  return (
    <section aria-labelledby="cours-titre" data-testid="cours">
      <h2 id="cours-titre" className="font-display text-xl font-semibold leading-snug tracking-tight">{t.titre}</h2>
      <p className="mt-2 max-w-[70ch] text-base leading-relaxed">{t.intro}{t.francais && <> <strong className="font-semibold">{t.francais}</strong></>}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={adresseChapitre(locale, IDS[0]!)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-[15px] font-semibold text-accent-ink">
          {t.plan} <ArrowRight size={18} aria-hidden className="rtl:rotate-180" />
        </Link>
        <Link href={adresseChapitre(locale, "questions")} data-testid="cours-questions-lien" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
          <MessageCircleQuestion size={18} aria-hidden className="shrink-0" />{t.questionsLien.replace("{n}", numberFormat(locale, {}).format(NB_QUESTIONS))}
        </Link>
        <Link href={adresseChapitre(locale, "modeles")} data-testid="cours-modeles-lien" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
          <ListChecks size={18} aria-hidden className="shrink-0" />{t.modeles}
        </Link>
        <LienPdf locale={locale} />
      </div>
      <p className="mt-3 text-sm text-ink-2">{t.edition.replace("{d}", fmtDate(EDITION, locale) ?? EDITION)}</p>
      <div className="mt-8"><RechercheCours locale={locale} memoire /></div>
      <div className="mt-10"><PlanCours lien={(id) => adresseChapitre(locale, id)} /></div>
    </section>
  );
}
