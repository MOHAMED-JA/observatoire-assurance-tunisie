import Link from "next/link";
import { SourceNote } from "@/components/source-note";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SiteLocale } from "@/lib/format";
import { getDict } from "@/lib/i18n";
import { getComprendreDict, sentence, TOPICS } from "@/lib/i18n-comprendre";
import { fill } from "@/lib/i18n-plus";
import type { Understanding } from "@/lib/understand";
import { localeHref, PATHS } from "@/lib/nav";

/** Espace insécable avant %, deux-points, etc. : la ligne ne se coupe pas devant le signe. */
const glue = (s: string) => s.replace(/ (?=[%:;?»])/g, "\u00a0").replace(/« /g, "«\u00a0");

/** Cinq questions simples sur une société, une phrase chiffrée et une source pour chacune. */
export function UnderstandCompany({ locale, nom, data }: { locale: SiteLocale; nom: string; data: Understanding }) {
  const t = getComprendreDict(locale);
  const na = getDict(locale).na;
  return (
    <Card className="mb-6" data-testid="understand">
      <CardHeader><div><CardTitle>{fill(t.title, { nom })}</CardTitle><CardDescription>{t.sub}</CardDescription></div></CardHeader>
      <ol className="divide-y divide-line">
        {TOPICS.map((topic) => {
          const { text, read } = sentence(topic, data, nom, locale, na);
          const x = data[topic];
          return (
            <li key={topic} className="grid gap-x-8 py-4 first:pt-0 lg:grid-cols-[17rem_1fr]" data-testid={`understand-${topic}`}>
              <h3 className="text-sm font-semibold text-accent lg:pt-1">{glue(t.q[topic])}</h3>
              {text === null || !x ? <p className="mt-1 text-sm text-ink-2">{t.na}</p> : (
                <div>
                  <p className="mt-1 max-w-[80ch] leading-relaxed lg:mt-0">
                    {glue(text).split("**").map((s, i) => (i % 2 ? <strong key={i} className="font-semibold tabular">{s}</strong> : s))}
                  </p>
                  <p className="mt-1 max-w-[90ch] text-sm text-ink-2">{glue(read)}</p>
                  <div className="-mt-1">
                    <SourceNote locale={locale} sourceId={x.ref.sourceId} url={x.ref.url && x.ref.page ? `${x.ref.url}#page=${x.ref.page}` : x.ref.url}
                      page={x.ref.page} calculated={topic !== "size"} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="border-t border-line pt-3 text-xs text-ink-2">
        {t.method}{" "}
        <Link href={localeHref(locale, PATHS.learn)} hrefLang={locale === "en" ? "fr" : undefined} className="text-accent underline underline-offset-2">{t.learn}</Link>
      </p>
    </Card>
  );
}
