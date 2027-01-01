import "@fontsource-variable/bricolage-grotesque/wght.css";
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ArrowRight, BookA, Calculator, CalendarClock, Car, ChevronDown, Compass, Download, Layers, ListChecks, MessageCircleQuestion } from "lucide-react";
import Link from "next/link";
import { EDITION, PDF_COURS } from "@/content/cours/edition";
import { IDS, numero, planDe } from "@/content/cours/plan";
import tomes from "@/content/cours/tomes.json";
import { NB_QUESTIONS } from "@/content/cours/questions";
import { fmtDate, numberFormat, type Locale } from "@/lib/format";
import { typo } from "@/lib/cours/typo";
import { getCoursDict } from "@/lib/i18n-cours";
import { getDelaisDict } from "@/lib/i18n-delais";
import { getPrimeRcDict } from "@/lib/i18n-prime-rc";
import { getSuiviDict } from "@/lib/i18n-suivi";
import { PATHS } from "@/lib/nav";
import { QuestionDuJour } from "./jour";
import { ReprendreLecture } from "./lecture";
import { MesNotes } from "./notes";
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
    <a href={`${BASE}/${PDF_COURS}`} download data-testid="cours-pdf" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#c62828] px-4 py-2 text-[15px] font-semibold text-white hover:bg-[#a61f1f]">
      <Download size={18} aria-hidden className="shrink-0" />
      <span>{t.pdf} <span className="block text-sm font-normal text-white sm:inline">{t.pdfDetail.replace("{p}", numberFormat(locale, {}).format(pages)).replace("{m}", numberFormat(locale, { maximumFractionDigits: 0 }).format(mo))}</span></span>
    </a>
  );
}

/** Une partie par fichier, découpée dans le PDF complet par scripts/cours/tomes.mjs. */
function Tomes({ locale }: { locale: Locale }) {
  const t = getCoursDict(locale);
  const fichiers = tomes.map((x, i) => {
    const adresse = `documents/tomes/grand-livre-assurance-${String(i + 1).padStart(2, "0")}.pdf`;
    return { ...x, adresse, mo: (statSync(join(process.cwd(), "public", adresse), { throwIfNoEntry: false })?.size ?? 0) / 1e6 };
  });
  return (
    <details className="group mt-3" data-testid="cours-tomes">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[15px] font-medium text-accent [&::-webkit-details-marker]:hidden">{t.tomes}<ChevronDown size={18} aria-hidden className="transition-transform group-open:rotate-180 motion-reduce:transition-none" /></summary>
      <p className="max-w-[70ch] text-base">{t.tomesNote}</p>
      <ul className="mt-2 grid gap-x-8 sm:grid-cols-2">
        {fichiers.map((x, i) => (
          <li key={x.adresse} className="border-b border-line">
            <a href={`${BASE}/${x.adresse}`} download className="flex min-h-14 items-center gap-3 py-2 text-base hover:text-accent">
              <Download size={18} aria-hidden className="shrink-0 text-accent" />
              <span><b className="font-semibold" lang="fr" dir="ltr">{i < tomes.length - 1 ? `${i + 1}. ${x.titre}` : x.titre}</b><span className="block text-sm text-ink-2">{t.tomeDetail.replace("{d}", String(x.de)).replace("{a}", String(x.a)).replace("{m}", numberFormat(locale, { maximumFractionDigits: 1 }).format(x.mo))}</span></span>
            </a>
          </li>
        ))}
      </ul>
      <a href={`${BASE}/documents/fiches-grand-livre.pdf`} download data-testid="fiches-revision" className="mt-2 inline-flex min-h-11 items-center gap-3 text-base font-semibold hover:text-accent"><Download size={18} aria-hidden className="shrink-0 text-accent" />{t.revisions}</a>
      <a href={`${BASE}/documents/affiches-grand-livre.pdf`} download data-testid="affiches" className="mt-2 inline-flex min-h-11 items-center gap-3 text-base font-semibold hover:text-accent"><Download size={18} aria-hidden className="shrink-0 text-accent" />{t.affiches}</a>
    </details>
  );
}

/** Onglet « Cours » de la rubrique Apprendre : présentation, PDF et plan des chapitres. */
export function OngletCours({ locale }: { locale: Locale }) {
  const t = getCoursDict(locale), chapitres = IDS.map((id) => ({ id, n: numero(id), titre: typo(planDe(id).titre) }));
  return (
    <section aria-labelledby="cours-titre" data-testid="cours">
      <h2 id="cours-titre" className="font-display text-xl font-semibold leading-snug tracking-tight">{t.titre}</h2>
      <p className="mt-2 max-w-[70ch] text-base leading-relaxed">{t.intro}{t.francais && <> <strong className="font-semibold">{t.francais}</strong></>}</p>
      <ReprendreLecture locale={locale} chapitres={chapitres} />
      <QuestionDuJour locale={locale} />
      <MesNotes locale={locale} chapitres={chapitres} />
      <div className="mt-5 flex flex-wrap gap-3">
        <Link href={adresseChapitre(locale, IDS[0]!)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-accent px-4 py-2 text-[15px] font-semibold text-accent-ink">
          {t.plan} <ArrowRight size={18} aria-hidden className="rtl:rotate-180" />
        </Link>
        <Link href={adresseChapitre(locale, "parcours")} data-testid="cours-parcours-lien" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
          <Compass size={18} aria-hidden className="shrink-0" />{t.pratique}
        </Link>
        <Link href={adresseChapitre(locale, "questions")} data-testid="cours-questions-lien" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
          <MessageCircleQuestion size={18} aria-hidden className="shrink-0" />{t.questionsLien.replace("{n}", numberFormat(locale, {}).format(NB_QUESTIONS))}
        </Link>
        <Link href={`${adresseChapitre(locale, "questions")}#cartes`} data-testid="cours-cartes-lien" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
          <Layers size={18} aria-hidden className="shrink-0" />{getSuiviDict(locale).cartes}
        </Link>
        <Link href={adresseChapitre(locale, "modeles")} data-testid="cours-modeles-lien" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
          <ListChecks size={18} aria-hidden className="shrink-0" />{t.modeles}
        </Link>
        <Link href={adresseChapitre(locale, "lexique")} data-testid="cours-lexique-lien" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 py-2 text-[15px] font-semibold hover:bg-surface-2">
          <BookA size={18} aria-hidden className="shrink-0" />{t.lexique}
        </Link>
        <LienPdf locale={locale} />
      </div>
      <div className="mt-4" data-testid="cours-calculs">
        <h3 className="text-base font-semibold">{getSuiviDict(locale).calculs}</h3>
        <ul className="flex flex-wrap gap-x-6">
          {[{ to: `${PATHS.regulation}code-essentiel/#calcul`, nom: getDelaisDict(locale).titre, Icone: CalendarClock }, { to: `${PATHS.motor}#prime-rc`, nom: getPrimeRcDict(locale).titre, Icone: Car }, { to: `${PATHS.learn}cours/sinistre/#atelier-indemnite`, nom: getSuiviDict(locale).indemnite, Icone: Calculator }].map(({ to, nom, Icone }) => (
            <li key={to}><Link href={`/${locale}/${to}`} className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-accent underline underline-offset-4"><Icone size={18} aria-hidden className="shrink-0" />{nom}</Link></li>
          ))}
        </ul>
      </div>
      <Tomes locale={locale} />
      <p className="mt-3 text-sm text-ink-2">{t.edition.replace("{d}", fmtDate(EDITION, locale) ?? EDITION)}</p>
      <div className="mt-8"><RechercheCours locale={locale} memoire /></div>
      <div className="mt-10"><PlanCours lien={(id) => adresseChapitre(locale, id)} /></div>
    </section>
  );
}
