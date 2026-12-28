import { Highlight } from "@/components/report-search";
import type { Reponse } from "@/lib/cours/recherche";
import type { Locale } from "@/lib/format";
import { getCoursDict } from "@/lib/i18n-cours";
import { PATHS } from "@/lib/nav";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Une question, sa réponse courte et le lien vers la section qui l'explique. Texte français dans les trois langues du menu. */
export function ReponseCourte({ e, locale, mots = [] }: { e: Reponse; locale: Locale; mots?: string[] }) {
  return (
    <li className="py-3" dir="ltr">
      <p lang="fr" className="max-w-[70ch] text-base font-semibold leading-snug"><Highlight text={e.q} words={mots} /></p>
      <p lang="fr" className="mt-1 max-w-[70ch] text-base leading-relaxed"><Highlight text={e.r} words={mots} /></p>
      <a href={`${BASE}/${locale}/${PATHS.learn}cours/${e.lien}`} className="inline-flex min-h-11 items-center text-[15px] text-accent underline underline-offset-4">
        <span>{getCoursDict(locale).chapitre.replace("{n}", String(e.n))}, <span lang="fr">{e.sn} {e.t}</span></span>
      </a>
    </li>
  );
}
