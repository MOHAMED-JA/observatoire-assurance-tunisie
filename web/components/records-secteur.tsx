import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { sourceLabel } from "@/components/source-note";
import { fmtNumber, pctSign, unitM, type SiteLocale } from "@/lib/format";
import { fill, getPlusDict } from "@/lib/i18n-plus";
import { getRecordsDict } from "@/lib/i18n-records";
import { SEUIL_BRANCHE, SEUIL_PART, type RecordId, type RecordSecteur } from "@/lib/records";

const NOMBRE: RecordId[] = ["serie", "cieSerie", "brSerie", "cieTete"], MONTANT: RecordId[] = ["primes", "cieBenefice", "autoResultat", "vieResultat"], SIGNE: RecordId[] = ["hausse", "creux", "cieHausse", "brHausse"];

/** Records du secteur, groupés : marché, compagnies, branches. */
export function RecordsSecteur({ locale, records, names }: { locale: SiteLocale; records: RecordSecteur[]; names: Record<number, string> }) {
  const t = getRecordsDict(locale), branches = getPlusDict(locale).branches.labels as Record<string, string>;
  const n = (v: number, d: number) => fmtNumber(v, locale, d) ?? "";
  const valeur = (r: RecordSecteur): [string, string] =>
    r.id === "cieTete" ? [n(r.valeur, 0), t.exercices] : NOMBRE.includes(r.id) ? [n(r.valeur, 0), t.hausses]
      : MONTANT.includes(r.id) ? [n(r.valeur, r.id === "primes" ? 0 : 1), unitM(locale)]
        : r.id === "ciePart" ? [`+${n(r.valeur, 2)}`, t.points] : r.id === "concurrence" ? [n(r.valeur, 0), ""] : r.id === "autoTues" ? [n(r.valeur, 1), ""]
          : [`${SIGNE.includes(r.id) && r.valeur > 0 ? "+" : ""}${n(r.valeur, 1)}${pctSign(locale)}`, ""];
  return (
    <Card id="records-secteur" data-testid="records">
      <CardHeader><div><CardTitle>{t.titre}</CardTitle><CardDescription>{t.intro}</CardDescription></div></CardHeader>
      <div className="grid gap-x-10 gap-y-8 lg:grid-cols-3">
        {(["marche", "compagnies", "branches"] as const).map((g) => (
          <section key={g}>
            <h3 className="border-b border-line pb-2 font-display text-base font-semibold">{t.groupes[g]}</h3>
            <ul className="divide-y divide-line">
              {records.filter((r) => r.groupe === g).map((r) => {
                const [v, u] = valeur(r), qui = r.compagnie ? (r.compagnie.id !== null ? names[r.compagnie.id] : undefined) ?? r.compagnie.libelle : r.branche ? branches[r.branche] : undefined;
                return (
                  <li key={r.id} className="py-4" data-testid={`record-${r.id}`}>
                    <h4 className="text-sm font-medium text-ink-2">{t.r[r.id].t}</h4>
                    <p className="mt-1"><bdi dir="ltr" className="font-display text-2xl font-semibold tabular">{v}</bdi>{u && <span className="ms-1.5 text-base">{u}</span>}</p>
                    <p className="text-base">{qui && <><bdi className="font-medium">{qui}</bdi>{locale === "ar" ? "، " : ", "}</>}{fill(r.de ? t.deA : t.en, { f: r.de ?? "", y: r.annee })}</p>
                    {r.dernier && <p className="mt-1 text-sm font-medium text-accent">{t.nouveau}</p>}
                    <p className="mt-1 text-sm text-ink-2">{t.r[r.id].e}{" "}
                      {r.calcule ? t.calcule : t.publie}{" "}{r.ref.url ? <a href={r.ref.page ? `${r.ref.url}#page=${r.ref.page}` : r.ref.url} className="text-accent underline underline-offset-2">{sourceLabel(r.ref.sourceId, locale)}{r.ref.page ? `${locale === "ar" ? "،" : ","} ${t.page}\u00a0${r.ref.page}` : ""}</a> : sourceLabel(r.ref.sourceId, locale)}
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
      <p className="mt-6 max-w-[90ch] text-sm text-ink-2">{fill(t.regle, { a: n(SEUIL_PART, 0), b: `${n(SEUIL_BRANCHE, 0)} ${unitM(locale)}` })}</p>
    </Card>
  );
}
