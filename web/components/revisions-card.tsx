import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { SiteLocale } from "@/lib/format";
import { fieldSource, type FtusaBranch, type Num } from "@/lib/ftusa-branch";
import { getDict } from "@/lib/i18n";
import { pageUrl } from "@/lib/intermediaries";

/** Chiffres révisés d'une édition à l'autre des rapports de la FTUSA : première publication et valeur retenue, avec leurs pages. */
export function RevisionsCard<F extends string>({ locale, data, t, fields, format, testId }: {
  locale: SiteLocale; data: FtusaBranch<F>; t: { title: string; sub: string; field: string; first: string; kept: string };
  fields: Record<F, string>; format: (f: F, v: Num) => string; testId: string;
}) {
  const rows = data.annees.flatMap((a) => a.revisions.map((r) => ({ ...r, annee: a.annee, kept: a.valeurs[r.champ], source: fieldSource(data, a.annee, r.champ) })));
  if (!rows.length) return null;
  const link = "inline-block text-xs text-accent underline underline-offset-2";
  return (
    <Card data-testid={testId}>
      <CardHeader><div><CardTitle>{t.title}</CardTitle><CardDescription>{t.sub}</CardDescription></div></CardHeader>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t.title}>
        <table className="w-full min-w-[34rem] text-sm">
          <thead><tr className="border-b border-line text-start text-ink-2">
            {[getDict(locale).year, t.field, t.first, t.kept].map((h) => <th key={h} scope="col" className="py-2 pe-4 text-start font-medium">{h}</th>)}
          </tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.annee}-${r.champ}`} className="border-b border-line/60">
                <td className="tabular py-2 pe-4">{r.annee}</td><td className="py-2 pe-4">{fields[r.champ]}</td>
                <td className="tabular py-2 pe-4"><bdi dir="ltr">{format(r.champ, r.valeur)}</bdi>{" "}
                  <a dir="ltr" className={link} href={pageUrl(data.rapports[String(r.rapport)] ?? "", r.page)} target="_blank" rel="noopener">{r.rapport}, p. {r.page}</a></td>
                <td className="tabular py-2 pe-4"><bdi dir="ltr">{format(r.champ, r.kept)}</bdi>{" "}
                  {r.source.url && <a dir="ltr" className={link} href={r.source.url} target="_blank" rel="noopener">{r.source.rapport}, p. {r.source.page}</a>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
