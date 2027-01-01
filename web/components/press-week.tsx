import { ChevronDown } from "lucide-react";
import { PressWeekShare } from "./press-week-share";
import { fmtDate, type SiteLocale } from "@/lib/format";
import { fill } from "@/lib/i18n-plus";
import { RUBRIQUES, texteSemaine, total, WEEK_TXT, type Semaine } from "@/lib/press-week";
import { SITE_URL } from "@/lib/seo";

/** Haut des Actualités : les publications des sept derniers jours, repliées, et le texte à partager. */
export function PressWeek({ locale, semaine: s }: { locale: SiteLocale; semaine: Semaine }) {
  const t = WEEK_TXT[locale], n = total(s), d = (x: string) => fmtDate(x, locale) ?? x;
  const line = fill(n === 0 ? t.none : n === 1 ? t.count1 : t.count, { n, a: d(s.de), b: d(s.a) });
  if (!n) return <p className="mb-5 text-sm text-ink-2" data-testid="press-week">{line}</p>;
  const lien = `${SITE_URL}/${locale}/actualites/`;
  return (
    <details data-testid="press-week" className="group/week mb-5 rounded-2xl border border-line bg-surface shadow-panel">
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 sm:px-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1"><span className="block font-semibold">{t.title}</span><span className="block text-sm text-ink-2">{line}</span></span>
        <ChevronDown size={20} aria-hidden className="shrink-0 text-accent transition-transform group-open/week:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="grid gap-x-10 gap-y-6 border-t border-line p-4 sm:p-5 lg:grid-cols-2">
        <div className="space-y-5">
          {RUBRIQUES.filter((r) => s[r].length).map((r) => (
            <section key={r}>
              <h2 className="text-sm font-semibold text-accent">{t[r]}</h2>
              <ul className="divide-y divide-line">
                {s[r].map((l) => (
                  <li key={l.url + l.texte}>
                    <a href={l.url} target="_blank" rel="noopener" className="block min-h-11 py-2.5 text-sm leading-relaxed hover:text-accent">
                      {l.nom && <strong className="font-semibold"><bdi>{l.nom}</bdi>{locale === "fr" ? "\u00a0: " : ": "}</strong>}
                      <bdi lang={l.lang || undefined}>{l.texte}</bdi> <span className="tabular whitespace-nowrap text-ink-2">({d(l.date)})</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <PressWeekShare t={t} textes={{ linkedin: texteSemaine(s, locale, "linkedin", lien), whatsapp: texteSemaine(s, locale, "whatsapp", lien) }} />
      </div>
    </details>
  );
}
