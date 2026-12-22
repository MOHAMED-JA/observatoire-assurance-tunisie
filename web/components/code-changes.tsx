import Link from "next/link";
import { BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { LAW_YEARS } from "@/lib/code-changes";
import type { Locale } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getLfDict } from "@/lib/i18n-lf";

/** Tableau par loi de finances : articles du code des assurances touchés, puis autres mesures sur l'assurance.
 *  `hrefs` : lien vers l'article dans le lecteur du site (« 2020-21 »), absent si le passage ne s'y trouve pas. */
export function CodeChanges({ locale, hrefs }: { locale: Locale; hrefs: Record<string, string> }) {
  const L = getLfDict(locale);
  return (
    <section id="code" aria-labelledby="lf-code" className="mb-12 scroll-mt-24 space-y-4" data-testid="lf-code">
      <div className="max-w-3xl">
        <h2 id="lf-code" className="text-lg font-semibold tracking-tight">{L.codeTitle}</h2>
        <p className="mt-1 text-sm text-ink-2">{L.codeSub}</p>
      </div>
      <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-panel">
        {LAW_YEARS.map((y) => {
          const code = y.mesures.flatMap((m) => m.code ?? []);
          return (
            <li key={y.annee} className="grid gap-x-6 gap-y-2 p-4 sm:grid-cols-[15rem_1fr]" data-testid={`lf-code-${y.annee}`}>
              <div className="flex flex-wrap items-center gap-2 sm:block sm:space-y-1.5">
                <h3 className="tabular font-semibold">{t(L.law, { y: y.annee })}</h3>
                {code.length > 0
                  ? <Badge variant="outline" className="border-warning/40 bg-warning/25 text-ink">{t(L.codeModifies, { list: code.join(", ") })}</Badge>
                  : <span className="text-sm text-ink-2">{L.codeUntouched}</span>}
              </div>
              <div className="min-w-0 space-y-3 text-sm leading-relaxed">
                {y.mesures.map((m) => {
                  const to = hrefs[`${y.annee}-${m.num}`];
                  return (
                    <div key={m.num}>
                      <p>{m.texte[locale]}</p>
                      {to && (
                        <Link href={to} className="mt-1 inline-flex items-center gap-1 text-accent underline underline-offset-2">
                          <BookOpen size={14} aria-hidden />{t(L.codeRead, { n: m.num })}
                        </Link>
                      )}
                    </div>
                  );
                })}
                {(y.autres || !y.mesures.length) && <p className="text-ink-2">{y.autres ? L.codeSeeList : L.codeNone}</p>}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="max-w-3xl text-sm text-ink-2">{L.codeLimits}</p>
    </section>
  );
}
